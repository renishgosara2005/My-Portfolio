# Gosara Renish — Engineering Drawing Portfolio (`DWG-GR-2026`)

Zero-dependency personal portfolio structured as an engineering drawing set: grid sheet, drawing title block, part-numbered project dossiers (`PRJ-001`–`PRJ-008`), evidence-based skill levels, offline search, command palette, terminal mode, and printable one-page CV.

## Key Architecture
- **Single Source of Truth**: [`assets/js/data.js`](assets/js/data.js) holds `window.PORTFOLIO`.
- **Static HTML Generator**: [`tools/render.mjs`](tools/render.mjs) reads `data.js` and generates `index.html`, `cv.html`, `about.html` (redirect to `./#about`), `404.html`, `robots.txt`, and `sitemap.xml` so all content works with JavaScript disabled and from `file://`.
- **Zero Runtime Dependencies**: Vanilla HTML5, CSS custom properties, and classic deferred ES2020 scripts. No npm packages, no frameworks, no web fonts, no CDN calls.
- **Relative Paths Everywhere**: Deployable at a domain root, inside a GitHub Pages sub-folder (e.g. `/My-Portfolio/`), or opened directly via `file://`.

## Editing Data & Rebuilding
1. Edit [`assets/js/data.js`](assets/js/data.js) (see [`OWNER-TODO.md`](OWNER-TODO.md) for pending facts, repository confirmations, and photo actions).
2. Regenerate static HTML and metadata:
   ```sh
   node tools/render.mjs
   ```
3. Run the verification gate (secrets check, external URL check, relative links, WCAG contrast across all 12 theme/accent combinations, size budgets, sync check, and Ask engine 10-question test):
   ```sh
   node tools/verify.mjs
   ```
4. Preview locally (supports optional sub-folder prefix testing):
   ```sh
   node tools/serve.mjs --port=4173
   # or test sub-folder hosting:
   node tools/serve.mjs --port=4173 --prefix=/My-Portfolio
   ```

## Security & Contact Notes
- No mail tokens, passwords, or API keys exist anywhere in this build. (If you have not already rotated the legacy credentials exposed in the older `script.js`, revoke/rotate them immediately.)
- The Contact Composer validates input locally and opens the visitor's own mail client (`mailto:`) or WhatsApp (`wa.me`), or copies the brief to clipboard.
- To enable silent form POSTing later, set `meta.contactEndpoint` in `assets/js/data.js` and add that origin to `connect-src` inside `CSP_META` in `tools/render.mjs`, then re-run `node tools/render.mjs`.

## Deploying to Any Static Host
Publish the root directory (`index.html`, `cv.html`, `about.html`, `404.html`, `manifest.webmanifest`, `sw.js`, `robots.txt`, `sitemap.xml`, `assets/`) to GitHub Pages, Netlify, Vercel, or Cloudflare Pages. Do **not** publish the legacy `My-Portfolio-main/` archive folder.
