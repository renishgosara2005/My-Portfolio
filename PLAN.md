# Portfolio Rebuild Plan — Engineering Drawing Set

## 1. Audit of Existing Site (`./My-Portfolio-main/`)
Read-through of `index.html`, `about.html`, `assects/js/script.js`, `assects/style/style.css`, `assects/style/responsive.css`, and `.hintrc` revealed:
1. **Urgent Security Leak**: `assects/js/script.js` exposes an SMTPJS `SecureToken` and commented-out ElasticEmail credentials (`Host`, `Username`, `Password`). These will **never** be copied into the rebuild; the owner must rotate them immediately.
2. **Broken Mobile Navigation**: `responsive.css` sets `.navbar { display: none; }` below `992px` with no mobile toggle/menu.
3. **Host Path Fragility**: Root-absolute paths (`/assects/...`, `/about.html`, `/index.html`) fail on `file://` and GitHub Pages project sub-paths (`/repo-name/`).
4. **Third-Party Runtime Dependencies**: Loads `boxicons` and `typed.js` from `unpkg.com` and `smtp.js` from `smtpjs.com`.
5. **Credibility & Accuracy Gaps**:
   - Hardcoded skill percentages (`96%` HTML, `94%` Python, `90%` circular meters) alongside "over 1 years" of experience.
   - Project cards lack problem, role, stack, and outcome; 4 GitHub links appear mismatched (`Calculator-JS`, `Drum-kit-`, `StonePaperScissors`, `TicTacToe`), Raptor/Wexim live links point to template-vendor demos, and `about.html` Wexim "GitHub" points to a theme preview.
   - `about.html` duplicates and diverges from `index.html`.
   - Service cards have empty `<p>` bodies and link to Wikipedia.
   - Education repeats "D2D Qualification" with identical B & B Institute dates (Aug 2021 – Jun 2024), claims "degree in Python Develping from Gujarat Technical Univercity" in About prose while listing a Diploma, and links `"Watch a result"` to `#`.
   - Facebook icon in Contact links to `facebook.com/` with a `bxl-github` icon class.
   - Contact form labels phone & message as `"Email:"`, resets before send resolves, and always alerts `"Message sent succesfully.."`.
   - `.hintrc` disables accessibility checks (`link-name`, `button-name`, `label`, `button-type`, `image-alt`).
   - Spelling & naming errors (`Fronted`, `Develping`, `Univercity`, `contect`, `succesfully`, `Whitestrok`, `assects`).
   - Oversized unoptimised PNGs (`About-460.png` ~2.5 MB, `home-512.png` ~611 KB) and watermarked `images.jpeg` favicon.

## 2. Goals & Architecture
- **Concept**: Engineering Drawing Set — drafting grid, title block (`SHEET X OF N`, scale, revision, drawn by), part numbers (`PRJ-001`..`PRJ-008`), dimension callouts, and revision history.
- **Single Source of Truth**: `assets/js/data.js` (`window.PORTFOLIO`) drives both build-time static HTML generation (`tools/render.mjs` -> `index.html`, `cv.html`, `about.html`, `404.html`, `sitemap.xml`) and runtime interactive tools (case-study drawer, Ask TF-IDF search, command palette, terminal, lens switcher, CV/vCard).
- **Zero Dependencies**: Vanilla HTML, CSS, ES2020 classic deferred scripts (no ES modules, no `fetch()` of local JSON so `file://` works cleanly). Node built-ins allowed only in `tools/`.
- **Relative Paths Everywhere**: Works at domain root, sub-folder (`/portfolio/`), and `file://`.
- **Budgets**:
  - `index.html` <= 35 KB
  - Total CSS <= 50 KB
  - First-view JS (`core`, `nav`, `hero`, `theme`, `skills`, `covers`, `drawer`, `contact`, `data`) <= 40 KB (lazy-load `palette`, `ask`, `terminal`, `constellation`, `vitals`)
  - Hero / About portrait <= 80 KB

## 3. Key Technical Decisions
- **SVG Sprite Compatibility on `file://`**: Maintain hand-authored `assets/icons/sprite.svg` and have `tools/render.mjs` embed its `<symbol>` block hidden inside generated HTML so `<use href="#ico-...">` works over `file://` without CORS failure.
- **Contrast Verification**: Programmatic WCAG 2.1 contrast check inside `tools/verify.mjs` verifying >= 4.5:1 for body text and >= 3:1 for large/UI accents across Blueprint (dark), Drafting Paper (light), and High Contrast themes.
- **Contact Handling without Secrets**: Smart composer builds validated `mailto:` and `https://wa.me/` links or copies formatted message to clipboard; optional `CONTACT_ENDPOINT` stays empty by default.
- **Old Site Preservation**: Keep `./My-Portfolio-main/` untouched as reference while building the clean, secret-free rebuild at the workspace root (`./`). `verify.mjs` scans all deliverable files for secret patterns and excludes only the untouched legacy archive folder.

## 4. Six-Phase Execution Plan
1. **Phase 1 — Foundation & Data**: Create directory structure, `tokens.css`, `themes.css`, `assets/icons/sprite.svg`, `assets/js/data.js`, `OWNER-TODO.md`, `tools/serve.mjs`, `tools/verify.mjs`, `CHANGELOG.md`. Gate: no secrets, no external asset URLs, contrast passes all themes.
2. **Phase 2 — Static Site & Generator**: Write `tools/render.mjs` and generate `index.html`, `cv.html`, `about.html` (redirect to `./#about`), `404.html`, `robots.txt`, `sitemap.xml`. Gate: readable with JS off, valid heading hierarchy, sync check passes, img alt/dimensions present.
3. **Phase 3 — Tier 1 Features**: Blueprint SVG/canvas hero + typing role line, title-block nav + phone bottom-sheet, evidence-based skills, native `<dialog>` case-study drawer (`#/p/<slug>`), deterministic `mulberry32` SVG covers, smart contact composer, theme + accent engine. Gate: keyboard navigation, 320–2560px responsiveness, contrast & budget checks.
4. **Phase 4 — Tier 2 Features**: Shared command registry, `Ctrl/Cmd+K` & `/` fuzzy command palette, offline TF-IDF + intent-rule Ask Portfolio search (10-question gate: 5 answerable, 5 "not in my data"), backtick Terminal mode, Audience Lens (Recruiter / Engineer / Client), one-page CV print styles + Blob `.vcf` vCard download.
5. **Phase 5 — Tier 3 & Performance**: Lazy-loaded canvas spring-physics Skill Constellation + accessible list view, `?` live `PerformanceObserver` telemetry overlay (LCP/CLS/INP), `sw.js` offline cache + update toast, `manifest.webmanifest`, image optimisation (<= 80 KB). Gate: all budgets & reduced-motion checks pass.
6. **Phase 6 — Release Check**: Adversarial accessibility + hiring-manager audit, fix findings, finalise `OWNER-TODO.md`, `README.md`, `CHANGELOG.md`, and run final verification + browser screenshot inspection if available.
