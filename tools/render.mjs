#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function esc(val) {
  return String(val == null ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function loadData() {
  const code = fs.readFileSync(path.join(ROOT, "assets", "js", "data.js"), "utf8");
  const sandbox = { window: {}, globalThis: {} };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox, { filename: "data.js" });
  return sandbox.PORTFOLIO;
}

function loadSpriteSymbols(htmlText) {
  const raw = fs.readFileSync(path.join(ROOT, "assets", "icons", "sprite.svg"), "utf8");
  const symbols = (raw.match(/<symbol[\s\S]*?<\/symbol>/g) || [])
    .filter((s) => {
      const m = s.match(/id="([^"]+)"/);
      return m && htmlText.includes(`#${m[1]}`);
    })
    .map((s) => s.replace(/\s+/g, " ").replace(/>\s+</g, "><"));
  return `<svg xmlns="http://www.w3.org/2000/svg" class="sr-sprite" aria-hidden="true" hidden>${symbols.join("")}</svg>`;
}

function icon(id, cls = "ico") {
  return `<svg class="${cls}" width="18" height="18" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`;
}

function computeSkillEvidence(data) {
  return data.skills.map((skill) => {
    const matched = data.projects.filter((p) =>
      p.stack.some((s) => s.toLowerCase() === skill.name.toLowerCase() || s.toLowerCase() === skill.id.toLowerCase())
    );
    const count = matched.length;
    const level = count >= 3 ? "Strong" : count >= 1 ? "Working" : "Learning";
    return { ...skill, count, level, projects: matched };
  });
}

function visitorText(raw, fallback) {
  if (!raw || String(raw).includes("TODO(owner)")) return fallback;
  return raw;
}

const CSP_META =
  `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' mailto: https://wa.me;">`;

const FAVICON_LINK =
  `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%230A1F33'/%3E%3Crect x='2' y='2' width='28' height='28' fill='none' stroke='%2300EEFF' stroke-width='2'/%3E%3Ctext x='16' y='21' text-anchor='middle' font-family='monospace' font-size='13' font-weight='bold' fill='%2300EEFF'%3EGR%3C/text%3E%3C/svg%3E">`;

function renderIndex(data) {
  const skillEvidence = computeSkillEvidence(data);
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: data.owner.name,
    jobTitle: data.owner.headlineRoles,
    email: `mailto:${data.contact.email}`,
    url: data.meta.siteUrl,
    sameAs: data.contact.profiles.map((p) => p.url)
  });

  const navItems = [
    { href: "#home", label: "01 Home", sheet: "01" },
    { href: "#about", label: "02 Spec", sheet: "02" },
    { href: "#skills", label: "03 Skills", sheet: "03" },
    { href: "#services", label: "04 Scope", sheet: "04" },
    { href: "#projects", label: "05 Parts", sheet: "05" },
    { href: "#ask", label: "06 Ask", sheet: "06" },
    { href: "#contact", label: "07 Contact", sheet: "07" }
  ];

  const projectsHtml = data.projects
    .map((p, idx) => {
      const roleShown = visitorText(p.role, p.roleDisplay || "Role pending confirmation");
      const typeShown = p.typeBadge || visitorText(p.type, "Project");
      const stackChips = p.stack.map((s) => `<span class="chip">${esc(s)}</span>`).join("");
      const mismatchNote = p.repoNote && p.repoNote.startsWith("Warning:")
        ? `<p class="callout callout-warn">Repo link flagged for owner check</p>`
        : "";
      return `<article class="card project-card" data-slug="${esc(p.slug)}">
        <div class="card-meta">
          <span class="part-no">${esc(p.partNo)}</span>
          <span class="badge">${esc(typeShown)}</span>
        </div>
        <div class="project-cover" data-cover-slug="${esc(p.slug)}" data-cover-part="${esc(p.partNo)}">
          <span class="cover-fallback">${esc(p.partNo)} // ${esc(p.year)}</span>
        </div>
        <h3 class="card-title">${esc(p.title)}</h3>
        <p class="card-role">${esc(roleShown)}</p>
        <p class="card-desc">${esc(p.summary)}</p>
        ${mismatchNote}
        <div class="chip-row">${stackChips}</div>
        <div class="card-actions">
          <button type="button" class="btn btn-primary btn-sm" data-open-project="${esc(p.slug)}">Inspect Dossier</button>
          <a href="${esc(p.repo)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">GitHub ↗</a>
          <a href="${esc(p.live)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">Live ↗</a>
        </div>
      </article>`;
    })
    .join("\n");

  const skillsHtml = skillEvidence
    .map((sk) => {
      const levelSlug = sk.level.toLowerCase();
  const projBtns = sk.projects.length
        ? sk.projects
            .map(
              (p) =>
                `<button type="button" data-open-project="${esc(p.slug)}">${esc(p.partNo)}</button>`
            )
            .join("")
        : `<span class="muted-note">No linked projects yet</span>`;
      return `<article class="card skill-card" data-skill="${esc(sk.id)}">
        <div class="card-meta">
          <span class="part-no">${esc(sk.category)}</span>
          <span class="level-badge level-${levelSlug}">${esc(sk.level)} (${sk.count})</span>
        </div>
        <h3 class="card-title">${esc(sk.name)}</h3>
        <p class="card-desc">${esc(sk.note)}</p>
        <div class="evidence-row" aria-label="Evidence projects">${projBtns}</div>
      </article>`;
    })
    .join("\n");

  const servicesHtml = data.services
    .map(
      (srv) => `<article class="card service-card">
        <div class="card-meta"><span class="part-no">${esc(srv.partNo)}</span></div>
        <h3 class="card-title">${esc(srv.title)}</h3>
        <p class="card-desc">${esc(srv.summary)}</p>
        <p class="service-deliv">${esc(srv.deliverable)}</p>
      </article>`
    )
    .join("\n");

  const eduHtml = data.education
    .map(
      (ed) => `<li class="timeline-item">
        <span class="part-no">${esc(ed.period)}</span>
        <strong>${esc(ed.title)}</strong> — ${esc(ed.institution)}
        <p class="muted-note">${esc(visitorText(ed.notes, "Additional branch/degree details pending owner confirmation."))}</p>
      </li>`
    )
    .join("\n");

  const expHtml = data.experience
    .map(
      (ex) => `<li class="timeline-item">
        <span class="part-no">${esc(ex.period)}</span>
        <strong>${esc(ex.role)}</strong>
        <p class="muted-note">${esc(ex.details)}</p>
      </li>`
    )
    .join("\n");

  const revHtml = data.revisions
    .map((r) => `<tr><td><code>REV ${esc(r.rev)}</code></td><td>${esc(r.date)}</td><td>${esc(r.note)}</td></tr>`)
    .join("\n");

  const profileLinks = data.contact.profiles
    .map(
      (p) =>
        `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">${esc(p.label)} ↗</a>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en" data-theme="blueprint" data-accent="cyan">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${CSP_META}
  <title>${esc(data.meta.title)}</title>
  <meta name="description" content="${esc(data.meta.description)}">
  <meta property="og:title" content="${esc(data.meta.title)}">
  <meta property="og:description" content="${esc(data.meta.description)}">
  <meta property="og:type" content="website">
  <meta property="og:image" content="${esc(data.owner.portrait.src)}">
  <meta name="theme-color" content="#0A1F33">
  ${FAVICON_LINK}
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="stylesheet" href="assets/css/tokens.css">
  <link rel="stylesheet" href="assets/css/themes.css">
  <link rel="stylesheet" href="assets/css/base.css">
  <link rel="stylesheet" href="assets/css/layout.css">
  <link rel="stylesheet" href="assets/css/components.css">
  <link rel="stylesheet" href="assets/css/print.css" media="print">
  <script type="application/ld+json">${jsonLd}</script>
</head>
<body>
  __SPRITE__
  <a href="#main" class="skip-link">Skip to drawing sheet</a>

  <header class="title-block" role="banner">
    <div class="tb-inner">
      <a href="#home" class="tb-brand">
        <span class="tb-dwg">${esc(data.meta.drawingId)}</span>
        <span class="tb-name">${esc(data.owner.name)}</span>
      </a>
      <div class="tb-readout" aria-live="polite">
        <span id="sheet-indicator">SHEET 01 / 07</span>
        <span class="tb-sep" aria-hidden="true">|</span>
        <span>${esc(data.meta.revision)}</span>
      </div>
      <nav class="tb-nav" aria-label="Primary sections">
        ${navItems.map((n) => `<a href="${n.href}" data-sheet="${n.sheet}">${n.label}</a>`).join("")}
      </nav>
      <div class="tb-tools">
        <button type="button" class="icon-btn" id="btn-palette" aria-label="Open command palette (Ctrl+K)" title="Command Palette (Ctrl+K)">${icon("ico-search")}</button>
        <button type="button" class="icon-btn" id="btn-terminal" aria-label="Open terminal mode (backtick)" title="Terminal Mode (\`)">${icon("ico-terminal")}</button>
        <button type="button" class="icon-btn" id="btn-theme-cycle" aria-label="Theme and accent controls" aria-expanded="false" aria-controls="theme-popover" title="Theme &amp; Accent">${icon("ico-palette")}</button>
        <button type="button" class="icon-btn tb-menu-btn" id="btn-mobile-nav" aria-label="Open sheet navigation" aria-controls="mobile-sheet">${icon("ico-menu")}</button>
      </div>
    </div>
    <div class="tb-progress" aria-hidden="true"><span id="scroll-progress"></span></div>
  </header>

  <div class="theme-popover" id="theme-popover" hidden role="region" aria-label="Theme and accent settings">
    <div class="tp-group">
      <span class="tp-label">Sheet Theme</span>
      <div class="tp-row">
        <button type="button" class="chip" data-set-theme="blueprint">Blueprint</button>
        <button type="button" class="chip" data-set-theme="paper">Drafting Paper</button>
        <button type="button" class="chip" data-set-theme="contrast">High Contrast</button>
      </div>
    </div>
    <div class="tp-group">
      <span class="tp-label">Line Accent</span>
      <div class="tp-row">
        <button type="button" class="chip" data-set-accent="cyan">Cyan</button>
        <button type="button" class="chip" data-set-accent="amber">Amber</button>
        <button type="button" class="chip" data-set-accent="emerald">Emerald</button>
        <button type="button" class="chip" data-set-accent="cobalt">Cobalt</button>
      </div>
    </div>
  </div>

  <main id="main">
    <section id="home" class="sheet hero-sheet" data-sheet-id="01" aria-labelledby="hero-heading">
      <canvas id="grid-canvas" class="grid-canvas" aria-hidden="true"></canvas>
      <div class="container hero-grid">
        <div class="hero-copy">
          <div class="sheet-tag">SHEET 01 // ELEVATION &amp; IDENTITY</div>
          <div class="lens-bar" role="group" aria-label="Audience lens">
            <span class="lens-label">View as:</span>
            <button type="button" class="chip is-active" data-lens="recruiter" aria-pressed="true">Recruiter</button>
            <button type="button" class="chip" data-lens="engineer" aria-pressed="false">Engineer</button>
            <button type="button" class="chip" data-lens="client" aria-pressed="false">Client</button>
          </div>
          <h1 id="hero-heading">${esc(data.owner.name)}</h1>
          <p class="hero-role">Role: <span id="typed-role">${esc(data.owner.headlineRoles[0])}</span></p>
          <p class="hero-lead" id="lens-tagline">${esc(data.owner.lenses.recruiter.tagline)}</p>
          <div class="hero-actions">
            <a href="#projects" class="btn btn-primary" id="lens-cta">Inspect Projects</a>
            <a href="cv.html" class="btn btn-secondary">${icon("ico-doc")} One-Page CV</a>
            <a href="#contact" class="btn btn-ghost">${icon("ico-mail")} Contact</a>
          </div>
          <div class="profile-strip" aria-label="External profiles">${profileLinks}</div>
        </div>
        <div class="hero-visual">
          <svg class="hero-wireframe" viewBox="0 0 360 360" width="360" height="360" aria-hidden="true">
            <rect class="wf-line" x="12" y="12" width="336" height="336"/>
            <circle class="wf-line" cx="180" cy="180" r="144"/>
            <line class="wf-line" x1="12" y1="180" x2="348" y2="180"/>
            <line class="wf-line" x1="180" y1="12" x2="180" y2="348"/>
          </svg>
          <figure class="portrait-frame">
            <img src="${esc(data.owner.portrait.src)}" width="${data.owner.portrait.width}" height="${data.owner.portrait.height}" alt="${esc(data.owner.portrait.alt)}" loading="eager" decoding="async">
            <figcaption class="dim-caption">FIG 01 · ${esc(data.owner.shortName)} · ${esc(data.owner.locationDisplay)}</figcaption>
          </figure>
        </div>
      </div>
    </section>

    <section id="about" class="sheet" data-sheet-id="02" aria-labelledby="about-heading">
      <div class="container">
        <div class="sheet-header">
          <span class="sheet-tag">SHEET 02 // SPECIFICATION &amp; BACKGROUND</span>
          <h2 id="about-heading">About &amp; Credentials</h2>
        </div>
        <div class="spec-grid">
          <div class="panel">
            <h3>Developer Notes</h3>
            ${data.owner.bio.map((p) => `<p>${esc(p)}</p>`).join("\n")}
            <p class="callout">${esc(data.owner.experienceClaim)}</p>
          </div>
          <div class="panel">
            <h3>Experience &amp; Education</h3>
            <ul class="timeline">${expHtml}${eduHtml}</ul>
          </div>
        </div>
        <div class="panel rev-panel">
          <h3>Drawing Revision History</h3>
          <div class="table-wrap">
            <table class="rev-table">
              <thead><tr><th scope="col">Rev</th><th scope="col">Date</th><th scope="col">Notes</th></tr></thead>
              <tbody>${revHtml}</tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <section id="skills" class="sheet" data-sheet-id="03" aria-labelledby="skills-heading">
      <div class="container">
        <div class="sheet-header">
          <span class="sheet-tag">SHEET 03 // EVIDENCE-BASED CAPABILITIES</span>
          <h2 id="skills-heading">Skills &amp; Project Proof</h2>
          <p class="sheet-sub">Levels are calculated directly from linked projects in <code>data.js</code>: <strong>Strong</strong> (3+ projects), <strong>Working</strong> (1–2), <strong>Learning</strong> (0 linked yet).</p>
        </div>
        <div class="view-toggle" role="group" aria-label="Skill view mode">
          <button type="button" class="chip is-active" id="btn-skill-cards" aria-pressed="true">Specification Cards</button>
          <button type="button" class="chip" id="btn-skill-graph" aria-pressed="false">Skill Constellation</button>
        </div>
        <div id="skills-cards-view" class="card-grid">${skillsHtml}</div>
        <div id="skills-graph-view" class="constellation-wrap" hidden>
          <canvas id="constellation-canvas" width="900" height="440" aria-label="Interactive skill and project relationship graph"></canvas>
          <p class="muted-note">Accessible list view remains available via Specification Cards above.</p>
        </div>
        <p class="muted-note">${esc(data.professionalSkillsNote)}</p>
      </div>
    </section>

    <section id="services" class="sheet" data-sheet-id="04" aria-labelledby="services-heading">
      <div class="container">
        <div class="sheet-header">
          <span class="sheet-tag">SHEET 04 // WORK PACKAGES</span>
          <h2 id="services-heading">Services</h2>
        </div>
        <div class="card-grid card-grid-3">${servicesHtml}</div>
      </div>
    </section>

    <section id="projects" class="sheet" data-sheet-id="05" aria-labelledby="projects-heading">
      <div class="container">
        <div class="sheet-header">
          <span class="sheet-tag">SHEET 05 // PART SCHEDULE &amp; CASE STUDIES</span>
          <h2 id="projects-heading">Projects (${data.projects.length})</h2>
          <p class="sheet-sub">Each part carries its repository, live URL, and verification status honestly. Click <strong>Inspect Dossier</strong> for the full sheet.</p>
        </div>
        <div class="filter-bar" role="group" aria-label="Filter projects">
          <button type="button" class="chip is-active" data-filter="all">All (${data.projects.length})</button>
          <button type="button" class="chip" data-filter="featured">Featured</button>
          <button type="button" class="chip" data-filter="javascript">JavaScript</button>
          <button type="button" class="chip" data-filter="template">Templates</button>
        </div>
        <div id="projects-grid" class="card-grid">${projectsHtml}</div>
      </div>
    </section>

    <section id="ask" class="sheet" data-sheet-id="06" aria-labelledby="ask-heading">
      <div class="container">
        <div class="sheet-header">
          <span class="sheet-tag">SHEET 06 // OFFLINE SPECIFICATION QUERY</span>
          <h2 id="ask-heading">Ask the Portfolio</h2>
          <p class="sheet-sub">Offline keyword &amp; TF-IDF search over <code>data.js</code> (no AI model, no network calls). Uncovered questions honestly report <em>"That is not in my data"</em>.</p>
        </div>
        <div class="panel ask-panel">
          <form id="ask-form" class="ask-form">
            <label for="ask-input" class="sr-only">Ask a question about Gosara Renish's projects, skills, or background</label>
            <input type="search" id="ask-input" name="q" placeholder="Ask e.g. 'Has he used Python?' or 'Tell me about Better Breathe'" autocomplete="off">
            <button type="submit" class="btn btn-primary">Search Data</button>
          </form>
          <div class="ask-samples" aria-label="Sample questions">
            <button type="button" class="chip" data-ask-sample="What projects use HTML and CSS?">HTML/CSS projects?</button>
            <button type="button" class="chip" data-ask-sample="Has he used Python?">Used Python?</button>
            <button type="button" class="chip" data-ask-sample="What is his education?">Education?</button>
            <button type="button" class="chip" data-ask-sample="Does he have AWS Kubernetes experience?">AWS Kubernetes?</button>
          </div>
          <div id="ask-output" class="ask-output" aria-live="polite"></div>
        </div>
      </div>
    </section>

    <section id="contact" class="sheet" data-sheet-id="07" aria-labelledby="contact-heading">
      <div class="container">
        <div class="sheet-header">
          <span class="sheet-tag">SHEET 07 // TRANSMITTAL &amp; CONTACT</span>
          <h2 id="contact-heading">Contact Composer</h2>
          <p class="sheet-sub">Static site with zero exposed mail secrets. Compose your brief below and send via your email app, WhatsApp, or clipboard.</p>
        </div>
        <div class="spec-grid">
          <div class="panel">
            <h3>Direct Channels</h3>
            <dl class="contact-list">
              <dt>Email</dt>
              <dd><a href="mailto:${esc(data.contact.email)}">${esc(data.contact.email)}</a></dd>
              <dt>Phone / WhatsApp</dt>
              <dd><a href="tel:${esc(data.contact.phone.replace(/\s+/g, ""))}">${esc(data.contact.phone)}</a> · <a href="${esc(data.contact.waLink)}" target="_blank" rel="noopener noreferrer">WhatsApp QR ${icon("ico-arrow-up-right")}</a></dd>
            </dl>
            <div class="contact-utils">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-download-vcf">${icon("ico-download")} Save Contact (.vcf)</button>
              <a href="cv.html" class="btn btn-ghost btn-sm">${icon("ico-doc")} Printable CV</a>
            </div>
          </div>

          <form id="contact-form" class="panel contact-form" novalidate>
            <div class="intent-row" role="group" aria-label="Message intent">
              <span class="tp-label">Intent:</span>
              <button type="button" class="chip is-active" data-intent="Hire me" aria-pressed="true">Hire me</button>
              <button type="button" class="chip" data-intent="Project" aria-pressed="false">Project</button>
              <button type="button" class="chip" data-intent="Collaborate" aria-pressed="false">Collaborate</button>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="c-name">Your Name</label>
                <input id="c-name" name="name" type="text" required autocomplete="name" placeholder="Jane Doe">
              </div>
              <div class="field">
                <label for="c-email">Your Email</label>
                <input id="c-email" name="email" type="email" required autocomplete="email" placeholder="jane@example.com">
              </div>
            </div>
            <div class="field">
              <label for="c-message">Message Brief</label>
              <textarea id="c-message" name="message" rows="4" required placeholder="Share role details, project scope, or timeline..."></textarea>
            </div>
            <p id="contact-status" class="form-status" role="alert" aria-live="polite"></p>
            <div class="composer-actions">
              <button type="button" class="btn btn-primary" id="btn-send-mailto">${icon("ico-mail")} Send Email Directly</button>
              <button type="button" class="btn btn-secondary" id="btn-send-wa">${icon("ico-phone")} Send via WhatsApp</button>
              <button type="button" class="btn btn-ghost" id="btn-copy-msg">${icon("ico-copy")} Copy Brief</button>
            </div>
          </form>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>${esc(data.meta.drawingId)} · ${esc(data.owner.name)} · ${esc(data.meta.revision)}</span>
      <span class="footer-hints">Shortcuts: <kbd>Ctrl+K</kbd> Palette · <kbd>\`</kbd> Terminal · <kbd>?</kbd> Telemetry</span>
      <button type="button" class="btn btn-ghost btn-sm" id="btn-vitals">${icon("ico-info")} Telemetry (?)</button>
    </div>
  </footer>

  <!-- Native Dialogs -->
  <dialog id="project-drawer" class="sheet-dialog" aria-labelledby="drawer-title">
    <div class="dialog-head">
      <div>
        <span class="part-no" id="drawer-part">PRJ-000</span>
        <h2 id="drawer-title">Project Dossier</h2>
      </div>
      <button type="button" class="icon-btn" id="drawer-close" aria-label="Close case study">${icon("ico-close")}</button>
    </div>
    <div id="drawer-body" class="dialog-body"></div>
  </dialog>

  <dialog id="mobile-sheet" class="bottom-sheet" aria-label="Mobile navigation">
    <div class="dialog-head">
      <span class="part-no">SHEET INDEX</span>
      <button type="button" class="icon-btn" id="mobile-sheet-close" aria-label="Close navigation">${icon("ico-close")}</button>
    </div>
    <nav class="mobile-nav-list" aria-label="Mobile sections">
      ${navItems.map((n) => `<a href="${n.href}" class="mobile-nav-link">${n.label}</a>`).join("")}
      <a href="cv.html" class="mobile-nav-link">One-Page CV</a>
    </nav>
  </dialog>

  <dialog id="palette-dialog" class="sheet-dialog" aria-label="Command Palette"></dialog>
  <dialog id="terminal-dialog" class="sheet-dialog terminal-dialog" aria-label="Portfolio Terminal"></dialog>
  <dialog id="vitals-dialog" class="sheet-dialog" aria-label="Live Site Telemetry"></dialog>

  <div id="sw-toast" class="sw-toast" hidden role="status" aria-live="polite">
    <span>Drawing revision updated offline cache.</span>
    <button type="button" class="btn btn-primary btn-sm" id="sw-reload">Reload</button>
  </div>

  <!-- First-view classic deferred scripts (file:// compatible, <= 40 KB total) -->
  <script defer src="assets/js/data.js"></script>
  <script defer src="assets/js/core.js"></script>
  <script defer src="assets/js/theme.js"></script>
  <script defer src="assets/js/nav.js"></script>
  <script defer src="assets/js/hero.js"></script>
  <script defer src="assets/js/skills.js"></script>
  <script defer src="assets/js/covers.js"></script>
  <script defer src="assets/js/drawer.js"></script>
  <script defer src="assets/js/contact.js"></script>
</body>
</html>
`;
  return html.replace("__SPRITE__", loadSpriteSymbols(html));
}

function renderCv(data) {
  const skills = computeSkillEvidence(data);
  const skillsText = skills
    .map((s) => `<li><strong>${esc(s.name)}</strong> — ${esc(s.level)} (${s.count} linked project${s.count === 1 ? "" : "s"})</li>`)
    .join("");
  const expText = data.experience
    .map((e) => `<li><strong>${esc(e.role)}</strong> (${esc(e.period)}) — ${esc(e.details)}</li>`)
    .join("");
  const eduText = data.education
    .map((e) => `<li><strong>${esc(e.title)}</strong>, ${esc(e.institution)} (${esc(e.period)})</li>`)
    .join("");
  const projText = data.projects
    .map((p) => `<li><strong>${esc(p.partNo)} ${esc(p.title)}</strong> — ${esc(p.summary)} (<em>${esc(p.stack.join(", "))}</em>)</li>`)
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en" data-theme="paper" data-accent="cyan">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${CSP_META}
  <title>CV — ${esc(data.owner.name)}</title>
  <meta name="description" content="Printable one-page engineering CV for ${esc(data.owner.name)}.">
  ${FAVICON_LINK}
  <link rel="stylesheet" href="assets/css/tokens.css">
  <link rel="stylesheet" href="assets/css/themes.css">
  <link rel="stylesheet" href="assets/css/base.css">
  <link rel="stylesheet" href="assets/css/layout.css">
  <link rel="stylesheet" href="assets/css/components.css">
  <link rel="stylesheet" href="assets/css/print.css">
</head>
<body class="cv-page">
  __SPRITE__
  <div class="cv-toolbar no-print">
    <a href="index.html" class="btn btn-ghost btn-sm">Back to Portfolio</a>
    <button type="button" class="btn btn-primary btn-sm" id="btn-cv-print">${icon("ico-doc")} Print / Save PDF</button>
    <button type="button" class="btn btn-secondary btn-sm" id="btn-download-vcf">${icon("ico-download")} Download vCard (.vcf)</button>
  </div>
  <main class="cv-sheet">
    <header class="cv-head">
      <div>
        <span class="part-no">${esc(data.meta.drawingId)} // CURRICULUM VITAE</span>
        <h1>${esc(data.owner.name)}</h1>
        <p>${esc(data.owner.headlineRoles.join(" · "))}</p>
      </div>
      <div class="cv-contact">
        <p>${esc(data.contact.email)}</p>
        <p>${esc(data.contact.phone)}</p>
        <p>github.com/renishgosara2005</p>
      </div>
    </header>
    <section>
      <h2>Summary</h2>
      <p>${esc(data.owner.bio.join(" "))}</p>
    </section>
    <section>
      <h2>Experience</h2>
      <ul>${expText}</ul>
    </section>
    <section>
      <h2>Education</h2>
      <ul>${eduText}</ul>
    </section>
    <section>
      <h2>Evidence-Based Technical Skills</h2>
      <ul class="cv-cols">${skillsText}</ul>
    </section>
    <section>
      <h2>Selected Projects Schedule</h2>
      <ul>${projText}</ul>
    </section>
  </main>
  <script defer src="assets/js/data.js"></script>
  <script defer src="assets/js/core.js"></script>
</body>
</html>
`;
  return html.replace("__SPRITE__", loadSpriteSymbols(html));
}

function renderAboutRedirect() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${CSP_META}
  <title>Redirecting to About — Gosara Renish</title>
  <meta http-equiv="refresh" content="0; url=./#about">
  <link rel="stylesheet" href="assets/css/tokens.css">
  <link rel="stylesheet" href="assets/css/themes.css">
  <link rel="stylesheet" href="assets/css/base.css">
</head>
<body>
  <main class="container narrow-sheet">
    <h1>Redirecting to About Section</h1>
    <p>This page moved into the unified drawing sheet. <a href="./#about">Continue to About &amp; Projects</a>.</p>
  </main>
</body>
</html>
`;
}

function render404(data) {
  return `<!DOCTYPE html>
<html lang="en" data-theme="blueprint" data-accent="cyan">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${CSP_META}
  <title>Sheet Not Found (404) — ${esc(data.owner.name)}</title>
  ${FAVICON_LINK}
  <link rel="stylesheet" href="assets/css/tokens.css">
  <link rel="stylesheet" href="assets/css/themes.css">
  <link rel="stylesheet" href="assets/css/base.css">
  <link rel="stylesheet" href="assets/css/components.css">
</head>
<body>
  <main class="container narrow-sheet">
    <span class="part-no">ERR-404 // SHEET NOT FOUND</span>
    <h1>Drawing Sheet Missing</h1>
    <p>The requested path does not exist in ${esc(data.meta.drawingId)} (${esc(data.meta.revision)}).</p>
    <p><a href="./" class="btn btn-primary">Return to Sheet 01</a></p>
  </main>
</body>
</html>
`;
}

function renderRobots(data) {
  return `User-agent: *\nAllow: /\nSitemap: ${data.meta.siteUrl}sitemap.xml\n`;
}

function renderSitemap(data) {
  const base = data.meta.siteUrl.replace(/\/+$/, "");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${esc(base)}/</loc><lastmod>${esc(data.meta.updated)}</lastmod></url>
  <url><loc>${esc(base)}/cv.html</loc><lastmod>${esc(data.meta.updated)}</lastmod></url>
</urlset>
`;
}

export function buildOutputs() {
  const data = loadData();
  const compact = (html) => html.replace(/<!--[\s\S]*?-->/g, "").replace(/\n\s+/g, "").replace(/>\s+</g, "><");
  return {
    "index.html": compact(renderIndex(data)),
    "cv.html": compact(renderCv(data)),
    "about.html": compact(renderAboutRedirect()),
    "404.html": compact(render404(data)),
    "robots.txt": renderRobots(data),
    "sitemap.xml": renderSitemap(data)
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outputs = buildOutputs();
  for (const [rel, content] of Object.entries(outputs)) {
    fs.writeFileSync(path.join(ROOT, rel), content, "utf8");
    console.log(`Generated ${rel} (${Buffer.byteLength(content, "utf8")} bytes)`);
  }
}
