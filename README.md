# Personal Website

My personal website and portfolio, built with Astro and deployed on Cloudflare Workers.

The website contains information about me, my projects, interests, and experience as a Computing Science student at the University of Alberta.

## Getting Started

### Prerequisites

Make sure you have Node.js and npm installed.

### Installation

Clone the repository:

```bash
git clone https://github.com/YotGun/astro-website.git
cd astro-website
```

Install the dependencies:

```bash
npm install
```

### Development

Start the local development server:

```bash
npm run dev
```

Or if you'd like to expose the server:
```bash
npm run dev -- --host
```

The website will be available at:

```text
http://localhost:4321
```

### Build

Create a production build:

```bash
npm run build
```

### Preview

Preview the production build locally:

```bash
npm run preview
```

### Deploy

The project is configured for deployment to Cloudflare Workers.

```bash
npm run build
npm run deploy
```

## License

This project is primarily intended as a personal website. The source code is available for reference, but please do not reuse my personal content, images, or other identifying materials as your own.

## Writing reviews from /admin

`/admin` is a form that commits a new review folder to GitHub through the Worker in `worker/index.ts`.
The Worker only runs for `/api/*` and `/videos/*` (so videos can be seeked); everything else is served as static files.

One-time setup:

1. **GitHub token:** create a fine-grained token with *Contents: read and write* on this repository only, then run `npx wrangler secret put GITHUB_TOKEN`.
2. **Cloudflare Access:** in Zero Trust, add a self-hosted application covering `regan.ng/admin*` and `regan.ng/api/admin*`, with a policy that allows only your email.
3. **Worker settings:** in `wrangler.json`, set `ACCESS_TEAM_DOMAIN` (e.g. `yourteam.cloudflareaccess.com`) and `ACCESS_AUD` (the application's *Application Audience (AUD) tag*). Until both are set, the API refuses every request.

Videos are shrunk afterwards by `.github/workflows/compress-videos.yml`, which runs on pushes to `main` that add or change a video. Run it from the Actions tab to compress every video already in the repo.
