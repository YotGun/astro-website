/**
 * The site's Worker. Static pages are served straight from ./dist by Cloudflare; this script only
 * runs for /api/* and /videos/* (see "run_worker_first" in wrangler.json), so other pages never use it.
 *
 * Videos go through it because Cloudflare's static files ignore Range requests, and browsers can't
 * seek without them (the video jumps back to the start instead).
 *
 * It also backs the /admin page: a new review's files are committed to GitHub, and the usual build
 * then publishes them. Files pass through unchanged (no resizing or re-encoding here, to stay
 * well inside the free plan's CPU limit). Videos are shrunk afterwards by the
 * "Compress videos" GitHub Action, and images by the Astro build.
 *
 * Security: put /admin* and /api/admin* behind a Cloudflare Access application. Access adds a
 * signed token to every request it lets through; this Worker checks that token too, so the API
 * stays closed even if the Access rule is ever changed by mistake.
 *
 * Settings (wrangler.json "vars"): GITHUB_REPO, GITHUB_BRANCH, ACCESS_TEAM_DOMAIN, ACCESS_AUD.
 * Secret (`npx wrangler secret put GITHUB_TOKEN`): a fine-grained GitHub token with
 * "Contents: read and write" on this repository only.
 */

interface Env {
	ASSETS: { fetch(request: Request): Promise<Response> };
	GITHUB_TOKEN: string;
	GITHUB_REPO: string;
	GITHUB_BRANCH: string;
	ACCESS_TEAM_DOMAIN: string;
	ACCESS_AUD: string;
}

const REVIEWS_DIR = 'src/reviews';
const MAX_UPLOAD_BYTES = 95 * 1024 * 1024; // Workers accept up to 100 MB per request.
const TEXT_FILES = new Set(['review.md', 'date.txt', 'rating.txt', 'category.txt', 'verdict.txt']);
const MEDIA_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(png|jpe?g|webp|avif|gif|svg|mp4|webm|mov|m4v|ogv)$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHA = /^[0-9a-f]{40}$/;

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname.startsWith('/videos/')) return serveVideo(request, env);
		if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
		if (!url.pathname.startsWith('/api/admin/')) return json({ error: 'Not found' }, 404);

		const email = await verifyAccess(request, env);
		if (!email) return json({ error: 'Not signed in through Cloudflare Access' }, 401);

		try {
			if (url.pathname === '/api/admin/me' && request.method === 'GET') {
				return json({ email });
			}
			if (url.pathname === '/api/admin/blob' && request.method === 'POST') {
				return await uploadBlob(request, env);
			}
			if (url.pathname === '/api/admin/reviews' && request.method === 'POST') {
				return await createReview(request, env, email);
			}
			return json({ error: 'Not found' }, 404);
		} catch (error) {
			const message = error instanceof HttpError ? error.message : 'Something went wrong';
			const status = error instanceof HttpError ? error.status : 500;
			if (!(error instanceof HttpError)) console.error(error);
			return json({ error: message }, status);
		}
	},
};

/* ---------- Videos ---------- */

/** Serves a static file, answering single "Range: bytes=..." requests with just that part. */
async function serveVideo(request: Request, env: Env): Promise<Response> {
	const response = await env.ASSETS.fetch(request);
	if (response.status !== 200) return response;

	const headers = new Headers(response.headers);
	headers.set('accept-ranges', 'bytes');

	const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '') ?? [];
	const ifRange = request.headers.get('if-range');
	const valid = from ? !to || Number(to) >= Number(from) : Boolean(to);
	if (request.method !== 'GET' || !valid || (ifRange && ifRange !== headers.get('etag'))) {
		return new Response(response.body, { headers });
	}

	// Read in full because the static file response doesn't say how big it is (25 MB at most).
	const file = await response.arrayBuffer();
	const size = file.byteLength;
	// "bytes=-500" means the last 500 bytes.
	const start = from ? Number(from) : Math.max(0, size - Number(to));
	const end = from && to ? Math.min(Number(to) + 1, size) : size;
	if (start >= size) {
		headers.set('content-range', `bytes */${size}`);
		return new Response(null, { status: 416, headers });
	}

	headers.set('content-range', `bytes ${start}-${end - 1}/${size}`);
	return new Response(new Uint8Array(file, start, end - start), { status: 206, headers });
}

/* ---------- Routes ---------- */

/**
 * Stores one file in the repository as a Git blob (not yet part of any commit) and returns its id.
 * The browser sends {"content": "<base64>", "encoding": "base64"}, exactly what GitHub expects,
 * so the body is streamed through without being read or parsed here.
 */
async function uploadBlob(request: Request, env: Env): Promise<Response> {
	const length = Number(request.headers.get('content-length') ?? 'NaN');
	if (!Number.isFinite(length)) throw new HttpError(411, 'Missing Content-Length');
	if (length > MAX_UPLOAD_BYTES) throw new HttpError(413, 'File is too large (limit is about 70 MB)');

	const response = await github(env, `/git/blobs`, {
		method: 'POST',
		body: request.body,
		headers: { 'content-type': 'application/json', 'content-length': String(length) },
	});
	const { sha } = (await response.json()) as { sha: string };
	return json({ sha });
}

interface ReviewFile {
	/** Path inside the review folder, e.g. "review.md" or "pictures/desk.jpg". */
	path: string;
	/** Text files: the file's contents. */
	content?: string;
	/** Media files: the blob id returned by /api/admin/blob. */
	sha?: string;
}

/** Commits a new review folder in one commit. Refuses to overwrite an existing review. */
async function createReview(request: Request, env: Env, email: string): Promise<Response> {
	const body = (await request.json().catch(() => null)) as { slug?: unknown; files?: unknown } | null;
	const slug = typeof body?.slug === 'string' ? body.slug : '';
	if (!SLUG.test(slug) || slug.length > 80) throw new HttpError(400, 'The URL can only use a-z, 0-9 and dashes');
	if (!Array.isArray(body?.files)) throw new HttpError(400, 'No files');

	const files = body.files as ReviewFile[];
	validateFiles(files);

	const folder = `${REVIEWS_DIR}/${slug}`;
	const existing = await github(env, `/contents/${folder}?ref=${encodeURIComponent(env.GITHUB_BRANCH)}`, {}, [404]);
	if (existing.status !== 404) throw new HttpError(409, `A review at /reviews/${slug} already exists`);

	const tree = files.map((file) => ({
		path: `${folder}/${file.path}`,
		mode: '100644',
		type: 'blob',
		...(file.sha ? { sha: file.sha } : { content: file.content }),
	}));

	// Two tries, in case something else was pushed between reading the branch and updating it.
	for (let attempt = 0; ; attempt++) {
		const ref = await (await github(env, `/git/ref/heads/${env.GITHUB_BRANCH}`)).json() as { object: { sha: string } };
		const parent = ref.object.sha;
		const parentCommit = await (await github(env, `/git/commits/${parent}`)).json() as { tree: { sha: string } };

		const newTree = await (await github(env, `/git/trees`, {
			method: 'POST',
			body: JSON.stringify({ base_tree: parentCommit.tree.sha, tree }),
		})).json() as { sha: string };

		const commit = await (await github(env, `/git/commits`, {
			method: 'POST',
			body: JSON.stringify({
				message: `Add review: ${slug}\n\nPosted from /admin by ${email}`,
				tree: newTree.sha,
				parents: [parent],
			}),
		})).json() as { sha: string; html_url: string };

		const update = await github(env, `/git/refs/heads/${env.GITHUB_BRANCH}`, {
			method: 'PATCH',
			body: JSON.stringify({ sha: commit.sha, force: false }),
		}, [409, 422]);

		if (update.ok) return json({ commit: commit.sha, url: commit.html_url, path: `/reviews/${slug}/` }, 201);
		if (attempt >= 1) throw new HttpError(409, 'The branch changed while saving. Try again.');
	}
}

function validateFiles(files: ReviewFile[]): void {
	if (files.length === 0 || files.length > 60) throw new HttpError(400, 'Between 1 and 60 files, please');

	const seen = new Set<string>();
	let thumbnails = 0;
	let markdown = 0;

	for (const file of files) {
		if (typeof file?.path !== 'string' || seen.has(file.path)) throw new HttpError(400, 'Bad or repeated file path');
		seen.add(file.path);

		const [first, second, ...rest] = file.path.split('/');
		if (rest.length > 0) throw new HttpError(400, `Bad file path: ${file.path}`);

		if (second === undefined) {
			if (!TEXT_FILES.has(first) || typeof file.content !== 'string' || file.sha !== undefined) {
				throw new HttpError(400, `Bad file: ${file.path}`);
			}
			if (file.content.length > 200_000) throw new HttpError(400, `${file.path} is too long`);
			if (first === 'review.md') markdown++;
		} else {
			if ((first !== 'thumbnail' && first !== 'pictures') || !MEDIA_NAME.test(second)) {
				throw new HttpError(400, `Bad file name: ${file.path}`);
			}
			if (typeof file.sha !== 'string' || !SHA.test(file.sha) || file.content !== undefined) {
				throw new HttpError(400, `Bad file: ${file.path}`);
			}
			if (first === 'thumbnail') thumbnails++;
		}
	}

	if (markdown !== 1) throw new HttpError(400, 'review.md is missing');
	if (!seen.has('date.txt')) throw new HttpError(400, 'date.txt is missing');
	if (thumbnails !== 1) throw new HttpError(400, 'Exactly one thumbnail, please');
}

/* ---------- GitHub ---------- */

async function github(env: Env, path: string, init: RequestInit = {}, allowStatuses: number[] = []): Promise<Response> {
	const response = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}${path}`, {
		...init,
		headers: {
			accept: 'application/vnd.github+json',
			authorization: `Bearer ${env.GITHUB_TOKEN}`,
			'user-agent': 'site-admin-worker',
			'x-github-api-version': '2022-11-28',
			...(init.body && !(init.headers as Record<string, string> | undefined)?.['content-type']
				? { 'content-type': 'application/json' }
				: {}),
			...(init.headers as Record<string, string> | undefined),
		},
	});
	if (!response.ok && !allowStatuses.includes(response.status)) {
		console.error(`GitHub ${init.method ?? 'GET'} ${path} -> ${response.status}: ${await response.text()}`);
		throw new HttpError(502, `GitHub refused the request (${response.status})`);
	}
	return response;
}

/* ---------- Cloudflare Access ---------- */

interface Jwk extends JsonWebKey {
	kid: string;
}

let cachedKeys: { keys: Jwk[]; fetchedAt: number } | null = null;

async function accessKeys(env: Env, forceRefresh = false): Promise<Jwk[]> {
	if (!forceRefresh && cachedKeys && Date.now() - cachedKeys.fetchedAt < 60 * 60 * 1000) return cachedKeys.keys;
	const response = await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
	if (!response.ok) throw new Error(`Could not load Access keys (${response.status})`);
	const { keys } = (await response.json()) as { keys: Jwk[] };
	cachedKeys = { keys, fetchedAt: Date.now() };
	return keys;
}

/** Returns the signed-in email if the request carries a valid Access token for this app, else null. */
async function verifyAccess(request: Request, env: Env): Promise<string | null> {
	if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null; // Not set up: keep the API closed.

	const token = request.headers.get('cf-access-jwt-assertion');
	if (!token) return null;

	const parts = token.split('.');
	if (parts.length !== 3) return null;

	try {
		const header = JSON.parse(textFromBase64Url(parts[0])) as { alg?: string; kid?: string };
		const payload = JSON.parse(textFromBase64Url(parts[1])) as {
			aud?: string | string[];
			exp?: number;
			nbf?: number;
			iss?: string;
			email?: string;
		};
		if (header.alg !== 'RS256' || !header.kid) return null;

		let jwk = (await accessKeys(env)).find((key) => key.kid === header.kid);
		if (!jwk) jwk = (await accessKeys(env, true)).find((key) => key.kid === header.kid); // Keys were rotated.
		if (!jwk) return null;

		const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, [
			'verify',
		]);
		const valid = await crypto.subtle.verify(
			'RSASSA-PKCS1-v1_5',
			key,
			bytesFromBase64Url(parts[2]),
			new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
		);
		if (!valid) return null;

		const now = Math.floor(Date.now() / 1000);
		const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
		if (!audiences.includes(env.ACCESS_AUD)) return null;
		if (payload.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return null;
		if (typeof payload.exp !== 'number' || payload.exp < now) return null;
		if (typeof payload.nbf === 'number' && payload.nbf > now + 60) return null;

		return payload.email ?? 'unknown';
	} catch (error) {
		console.error('Access token check failed', error);
		return null;
	}
}

/* ---------- Helpers ---------- */

class HttpError extends Error {
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
	}
}

function json(data: unknown, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
	});
}

function bytesFromBase64Url(value: string): Uint8Array<ArrayBuffer> {
	const base64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
	return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

function textFromBase64Url(value: string): string {
	return new TextDecoder().decode(bytesFromBase64Url(value));
}
