## Floorball stats

SvelteKit / TypeScript frontend drawing charts from data fetched from https://www.floorballbelgium.be/

Client-side only (static single page application), hosted with Cloudflare Pages.

### Commands

    npm install
    npm run dev           # development server
    npm run check         # type checking
    npm run build         # Belgian site, output in build/
    npm run build:france  # French site
    npm run dev:local     # uses a caching API on http://127.0.0.1:5000

### Cloudflare Pages settings

- Build command: `npm run build`
- Build output directory: `build`
- Node version: 22 (see `.node-version`)

### Layout

- `src/routes`: one folder per page (`/`, `/players`, `/compare`)
- `src/lib/model`: data fetching and statistics
- `src/lib/components`: reusable interface pieces
- `src/lib/state`: state kept while navigating between pages
- `src/lib/i18n`: English, French and Dutch texts

### Libraries

Svelte / SvelteKit, Chart.js, chartjs-plugin-datalabels, Bootstrap 5 (CSS only)
