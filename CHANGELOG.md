# Changelog

## Phase 1 — Foundation & Data
- Created directory layout (`assets/css`, `assets/js`, `assets/img`, `assets/icons`, `tools`).
- Added `assets/css/tokens.css` (system type stack, fluid `clamp()` scale, spacing, 44px touch targets) and `assets/css/themes.css` (Blueprint dark, Drafting Paper light, High Contrast, plus 4 accent presets).
- Hand-authored `assets/icons/sprite.svg` with clean 24x24 drafting stroke icons.
- Created `assets/js/data.js` preserving verified facts from the legacy site and flagging unverified links/claims as `TODO(owner)` without copying any exposed secrets.
- Created `OWNER-TODO.md`, `tools/serve.mjs`, and `tools/verify.mjs`.
- Gate result: Passed `node tools/verify.mjs --phase=1` (4 passed, 0 failed).

## Phase 2 — Static Site & Generator
- Built `tools/render.mjs` generating `index.html`, `cv.html`, `about.html` (redirect to `./#about`), `404.html`, `robots.txt`, and `sitemap.xml` directly from `assets/js/data.js`.
- Embedded JSON-LD `Person` metadata, Open Graph tags, CSP meta policy (`default-src 'self'`), and inline SVG sprite symbols for `file://` compatibility.
- Gate result: Passed `node tools/verify.mjs --phase=2` (5 passed, 0 failed).

## Phase 3 — Tier 1 Features
- Implemented `base.css`, `layout.css`, `components.css`, `print.css`, and runtime modules (`core.js`, `theme.js`, `nav.js`, `hero.js`, `skills.js`, `covers.js`, `drawer.js`, `contact.js`).
- Verified budgets (`index.html` 34.73 KB / 35 KB, CSS 23.56 KB / 50 KB, first-view JS 39.88 KB / 40 KB, `portrait-440.jpg` 30.52 KB / 80 KB), reduced-motion rules, and 12 WCAG theme/accent combinations.
- Gate result: Passed `node tools/verify.mjs --phase=3` (10 passed, 0 failed).

## Phase 4 — Tier 2 Features
- Added `palette.js` (Ctrl/Cmd+K & `/`, fuzzy scorer over shared command registry), `ask.js` (offline TF-IDF + coverage guard returning `"That is not in my data"` on uncovered queries), and `terminal.js` (backtick terminal sharing the command registry).
- Added Audience Lens switching (`Recruiter`, `Engineer`, `Client`), `cv.html` print layout, and Blob `.vcf` contact card download.
- Gate result: Passed `node tools/verify.mjs --phase=4` (11 passed, 0 failed, including 10/10 Ask engine tests).

## Phase 5 — Tier 3 & Performance
- Added lazy-loaded `constellation.js` (spring-physics skill-to-project graph on canvas with reduced-motion static fallback), `vitals.js` (live `PerformanceObserver` LCP/CLS/latency overlay on `?`), and `sw.js` (versioned offline cache + update toast).
- Cropped and compressed `assets/img/portrait-440.jpg` to 30.52 KB (from 2.53 MB legacy PNG).
- Gate result: Passed `node tools/verify.mjs --phase=5` (11 passed, 0 failed).

## Phase 6 — Release Check & Adversarial Audit
- Conducted accessibility & hiring-manager audit:
  - Added `aria-expanded` & `aria-controls` tracking on `#btn-theme-cycle` for `#theme-popover`.
  - Enriched skill evidence buttons (`PRJ-001`–`PRJ-008`) with full project `aria-label` and `title` at runtime in `skills.js`.
  - Wired `Enter`-key submit handling on `#contact-form` to trigger validated `mailto:` flow cleanly.
  - Documented `README.md` with edit/render/verify/serve/deploy workflows and CSP `connect-src` guidance for optional `contactEndpoint`.
- Gate result: Passed `node tools/verify.mjs --phase=6` (11/11 checks passing, all size budgets and subfolder HTTP checks verified).
