import type { ImageMetadata, MarkdownInstance } from 'astro';

/**
 * Reviews live in src/reviews/<url>/ (the folder name becomes /reviews/<url>):
 *
 *   src/reviews/<url>/
 *     review.md        the review text (any single .md file works)
 *     date.txt         the date posted, as YYYY-MM-DD
 *     rating.txt       optional. Line 1: rating from 0 to 10 (halves allowed, e.g. 8.5),
 *                      shown as hearts. Line 2: price in CAD, e.g. 29.99 (any size),
 *                      shown beside the hearts. Both appear in the grid and on the review page.
 *     category.txt     optional. One line, e.g. "Keyboards". Used for the filter chips
 *                      on /reviews. Reviews without one land in "Other".
 *     verdict.txt      optional. Line 1: a one-sentence verdict. Following lines that
 *                      start with "+" are pros, lines that start with "-" are cons.
 *                      Shown in the summary box at the top of the review page.
 *     thumbnail/       exactly one image (png, jpg, webp, avif, gif or svg)
 *                      or video (mp4, webm, mov, m4v or ogv)
 *     pictures/        optional extra images/videos, shown under the thumbnail on the
 *                      review page (not in the grid), sorted by file name
 *
 * The review title is the first "# Heading" in the markdown file.
 * If there isn't one, the folder name is used instead.
 */
const REVIEWS_DIR = 'src/reviews';

const markdownFiles = import.meta.glob<MarkdownInstance<Record<string, unknown>>>('/src/reviews/*/*.md', {
	eager: true,
});
const dateFiles = import.meta.glob<string>('/src/reviews/*/date.txt', {
	eager: true,
	query: '?raw',
	import: 'default',
});
const ratingFiles = import.meta.glob<string>('/src/reviews/*/rating.txt', {
	eager: true,
	query: '?raw',
	import: 'default',
});
const categoryFiles = import.meta.glob<string>('/src/reviews/*/category.txt', {
	eager: true,
	query: '?raw',
	import: 'default',
});
const verdictFiles = import.meta.glob<string>('/src/reviews/*/verdict.txt', {
	eager: true,
	query: '?raw',
	import: 'default',
});
// Glob patterns must be plain string literals for Vite, so the extension lists are repeated.
const thumbnailImages = import.meta.glob<ImageMetadata>('/src/reviews/*/thumbnail/*.{png,jpg,jpeg,webp,avif,gif,svg,PNG,JPG,JPEG,WEBP,AVIF,GIF,SVG}', {
	eager: true,
	import: 'default',
});
const thumbnailVideos = import.meta.glob<string>('/src/reviews/*/thumbnail/*.{mp4,webm,mov,m4v,ogv,MP4,WEBM,MOV,M4V,OGV}', {
	eager: true,
	query: '?url',
	import: 'default',
});
const pictureImages = import.meta.glob<ImageMetadata>('/src/reviews/*/pictures/*.{png,jpg,jpeg,webp,avif,gif,svg,PNG,JPG,JPEG,WEBP,AVIF,GIF,SVG}', {
	eager: true,
	import: 'default',
});
const pictureVideos = import.meta.glob<string>('/src/reviews/*/pictures/*.{mp4,webm,mov,m4v,ogv,MP4,WEBM,MOV,M4V,OGV}', {
	eager: true,
	query: '?url',
	import: 'default',
});

/** An image (optimized by Astro) or a video (played muted, looping, without controls). */
export type ReviewMedia = { type: 'image'; image: ImageMetadata } | { type: 'video'; src: string };

export interface Review {
	/** Folder name, used as the URL: /reviews/<slug>/ */
	slug: string;
	title: string;
	/** YYYY-MM-DD, exactly as written in date.txt. */
	date: string;
	/** Human readable date, e.g. "October 24, 2026". */
	dateLabel: string;
	/** 0-10 in steps of 0.5 (rounded from line 1 of rating.txt), or null when there isn't one. */
	rating: number | null;
	/** Price from line 2 of rating.txt, formatted like "1,299.99 CAD", or null when there isn't one. */
	price: string | null;
	thumbnail: ReviewMedia;
	/** Extra images/videos from the pictures/ folder, in alphabetical order by file name. May be empty. */
	pictures: ReviewMedia[];
	/** The rendered markdown. */
	Content: MarkdownInstance<Record<string, unknown>>['Content'];
	/** True when the markdown starts its own "# Title", so pages shouldn't add a second one. */
	hasTitleHeading: boolean;
	/** Plain-text summary for <meta name="description"> and the review cards. */
	description: string;
	/** First paragraph for the review cards, or null when the review doesn't open with one. */
	excerpt: string | null;
	/** From category.txt, or "Other". */
	category: string;
	/** Estimated minutes to read, at least 1. */
	readingMinutes: number;
	/** From verdict.txt, or null when there isn't one. */
	verdict: Verdict | null;
}

export interface Verdict {
	summary: string;
	pros: string[];
	cons: string[];
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
	year: 'numeric',
	month: 'long',
	day: 'numeric',
	// Dates are plain YYYY-MM-DD, so format in UTC to avoid off-by-one-day shifts.
	timeZone: 'UTC',
});

interface Found<T> {
	file: string;
	value: T;
}

function pushToMap<K, V>(map: Map<K, V[]>, key: K, item: V): void {
	const list = map.get(key);
	if (list) list.push(item);
	else map.set(key, [item]);
}

/** Files belonging to one review folder, keyed by the folder name. */
function bySlug<T>(files: Record<string, T>): Map<string, Found<T>[]> {
	const grouped = new Map<string, Found<T>[]>();
	for (const path of Object.keys(files).sort()) {
		const [, , , slug, ...rest] = path.split('/');
		pushToMap(grouped, slug, { file: rest.join('/'), value: files[path] });
	}
	return grouped;
}

/** Images and videos from the same kind of folder, merged and grouped by review folder. */
function mediaBySlug(
	images: Record<string, ImageMetadata>,
	videos: Record<string, string>,
): Map<string, Found<ReviewMedia>[]> {
	const merged = new Map<string, Found<ReviewMedia>[]>();

	for (const [slug, items] of bySlug(images)) {
		for (const { file, value } of items) {
			pushToMap(merged, slug, { file, value: { type: 'image', image: value } });
		}
	}
	for (const [slug, items] of bySlug(videos)) {
		for (const { file, value } of items) {
			pushToMap(merged, slug, { file, value: { type: 'video', src: value } });
		}
	}

	return merged;
}

/** Exactly one of something per folder, with a helpful error otherwise. */
function expectOne<T>(
	items: Found<T>[] | undefined,
	slug: string,
	label: { missing: string; many: string; expected: string },
): T {
	if (!items || items.length === 0) {
		throw new Error(`[reviews] "${slug}" is missing ${label.missing}. Expected ${label.expected} in ${REVIEWS_DIR}/${slug}/.`);
	}
	if (items.length > 1) {
		const names = items.map((item) => item.file).join(', ');
		throw new Error(`[reviews] "${slug}" has ${items.length} ${label.many} (${names}), but only one is allowed.`);
	}
	return items[0].value;
}

function humanize(slug: string): string {
	return slug
		.replace(/[-_]+/g, ' ')
		.trim()
		.replace(/\b\w/g, (char) => char.toUpperCase());
}

/** First real paragraph of the markdown, stripped of formatting, for meta descriptions. */
function summarize(markdown: string, fallback: string, maxLength?: number): string;
function summarize(markdown: string, fallback: null, maxLength?: number): string | null;
function summarize(markdown: string, fallback: string | null, maxLength = 160): string | null {
	const paragraph = markdown
		.replace(/```[\s\S]*?```/g, '')
		.split(/\r?\n\s*\r?\n/)
		// Drop heading lines, so a "# Title" written directly above the first
		// paragraph doesn't hide that paragraph.
		.map((block) =>
			block
				.split(/\r?\n/)
				.filter((line) => !/^#{1,6}\s/.test(line.trim()))
				.join(' ')
				.trim(),
		)
		.find((block) => block && !/^(#|>|[-*+]\s|\d+\.\s|!\[|\||<)/.test(block));

	if (!paragraph) return fallback;

	const text = paragraph
		.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/[*_`~]/g, '')
		.replace(/\s+/g, ' ')
		.trim();

	if (text.length <= maxLength) return text;
	return `${text.slice(0, maxLength).replace(/\s+\S*$/, '')}…`;
}

const priceFormat = new Intl.NumberFormat('en-CA', {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

/**
 * Parses rating.txt. Line 1 is the rating ("8", "8.5" or "8.5/10"), line 2 is the
 * price in CAD ("29.99", "1,299.99", "$29.99" or "29.99 CAD"). Either line may be
 * blank or missing.
 */
function parseRatingFile(raw: string | undefined, slug: string): { rating: number | null; price: string | null } {
	const [ratingLine = '', priceLine = ''] = (raw ?? '').split(/\r?\n/).map((line) => line.trim());

	let rating: number | null = null;
	if (ratingLine) {
		const match = ratingLine.match(/^(\d+(?:\.\d+)?)(?:\s*\/\s*10)?$/);
		const value = match ? Number(match[1]) : NaN;
		if (!(value >= 0 && value <= 10)) {
			throw new Error(
				`[reviews] "${slug}" has an invalid rating "${ratingLine}" on line 1 of rating.txt. Use a number from 0 to 10, e.g. 8.5.`,
			);
		}
		// Hearts come in halves, so snap to the nearest 0.5.
		rating = Math.round(value * 2) / 2;
	}

	let price: string | null = null;
	if (priceLine) {
		const match = priceLine.match(/^\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(?:CAD)?$/i);
		const value = match ? Number(`${match[1].replace(/,/g, '')}${match[2] ?? ''}`) : NaN;
		if (!Number.isFinite(value)) {
			throw new Error(
				`[reviews] "${slug}" has an invalid price "${priceLine}" on line 2 of rating.txt. Use a plain number in CAD, e.g. 29.99 or 1,299.99.`,
			);
		}
		price = `${priceFormat.format(value)} CAD`;
	}

	return { rating, price };
}

function parseVerdict(raw: string | undefined): Verdict | null {
	if (!raw?.trim()) return null;
	const lines = raw
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter(Boolean);
	const verdict: Verdict = { summary: '', pros: [], cons: [] };
	for (const line of lines) {
		if (line.startsWith('+')) verdict.pros.push(line.slice(1).trim());
		else if (line.startsWith('-')) verdict.cons.push(line.slice(1).trim());
		else if (!verdict.summary) verdict.summary = line;
	}
	return verdict;
}

function readingMinutes(markdown: string): number {
	const words = markdown.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.round(words / 220));
}

/** Every review, newest first. */
export function getReviews(): Review[] {
	const markdown = bySlug(markdownFiles);
	const dates = bySlug(dateFiles);
	const thumbnails = mediaBySlug(thumbnailImages, thumbnailVideos);
	const pictures = mediaBySlug(pictureImages, pictureVideos);
	// A folder counts as a review as soon as it has any one of the three pieces,
	// so a half-finished folder gets a clear error instead of silently vanishing.
	const slugs = new Set([...markdown.keys(), ...dates.keys(), ...thumbnails.keys()]);

	const reviews = [...slugs].map((slug): Review => {
		const post = expectOne(markdown.get(slug), slug, {
			missing: 'a markdown file',
			many: 'markdown files',
			expected: 'one .md file',
		});
		const rawDate = expectOne(dates.get(slug), slug, {
			missing: 'date.txt',
			many: 'date files',
			expected: 'a date.txt file',
		}).trim();
		const thumbnail = expectOne(thumbnails.get(slug), slug, {
			missing: 'a thumbnail image or video',
			many: 'thumbnail files',
			expected: 'one image (png/jpg/webp/avif/gif/svg) or video (mp4/webm/mov) inside a thumbnail folder',
		});

		const parsedDate = new Date(rawDate);
		if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || Number.isNaN(parsedDate.getTime())) {
			throw new Error(`[reviews] "${slug}" has an invalid date "${rawDate}" in date.txt. Use YYYY-MM-DD, e.g. 2026-10-24.`);
		}

		const titleHeading = post.getHeadings().find((heading) => heading.depth === 1)?.text.trim();
		const title = titleHeading || humanize(slug);

		return {
			slug,
			title,
			date: rawDate,
			dateLabel: dateFormat.format(parsedDate),
			...parseRatingFile(ratingFiles[`/${REVIEWS_DIR}/${slug}/rating.txt`], slug),
			thumbnail,
			pictures: (pictures.get(slug) ?? [])
				// Skip macOS "._" metadata files that can ride along on external drives.
				.filter((picture) => !picture.file.split('/').pop()!.startsWith('._'))
				.sort((a, b) => a.file.localeCompare(b.file, 'en', { numeric: true, sensitivity: 'base' }))
				.map((picture) => picture.value),
			Content: post.Content,
			hasTitleHeading: Boolean(titleHeading),
			description: summarize(post.rawContent(), `A review of ${title}.`),
			excerpt: summarize(post.rawContent(), null),
			category: categoryFiles[`/${REVIEWS_DIR}/${slug}/category.txt`]?.trim() || 'Other',
			readingMinutes: readingMinutes(post.rawContent()),
			verdict: parseVerdict(verdictFiles[`/${REVIEWS_DIR}/${slug}/verdict.txt`]),
		};
	});

	// Newest first. Ties fall back to the folder name so the order is stable.
	return reviews.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}
