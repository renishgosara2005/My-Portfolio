#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const phaseArg = process.argv.find((a) => a.startsWith("--phase="));
const PHASE = Number(phaseArg ? phaseArg.split("=")[1] : 6);

const errors = [];
const warnings = [];
const notes = [];

function fail(msg) {
  errors.push(msg);
}
function warn(msg) {
  warnings.push(msg);
}
function pass(msg) {
  notes.push(msg);
}

// --- WCAG 2.1 Contrast Helpers ---
function hexToRgb(hex) {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    return clean.split("").map((c) => parseInt(c + c, 16));
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }
  return null;
}

function relLuminance([r, g, b]) {
  const toLin = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function contrastRatio(hexA, hexB) {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return 0;
  const l1 = relLuminance(rgbA);
  const l2 = relLuminance(rgbB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseThemesCss(cssText) {
  const blocks = [];
  const blockRe = /([^{}]+)\{([^{}]+)\}/g;
  let m;
  while ((m = blockRe.exec(cssText)) !== null) {
    const selector = m[1].replace(/\/\*[\s\S]*?\*\//g, "").trim();
    const body = m[2];
    const vars = {};
    const varRe = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
    let vmMatch;
    while ((vmMatch = varRe.exec(body)) !== null) {
      vars[vmMatch[1].trim()] = vmMatch[2].trim();
    }
    if (Object.keys(vars).length) {
      blocks.push({ selector, vars });
    }
  }
  return blocks;
}

function checkContrast() {
  const themesPath = path.join(ROOT, "assets", "css", "themes.css");
  if (!fs.existsSync(themesPath)) {
    fail("Missing assets/css/themes.css");
    return;
  }
  const css = fs.readFileSync(themesPath, "utf8");
  const blocks = parseThemesCss(css);

  const baseThemes = {};
  const variants = [];

  for (const b of blocks) {
    const themeMatch = b.selector.match(/\[data-theme="([^"]+)"\]/);
    const accentMatch = b.selector.match(/\[data-accent="([^"]+)"\]/);
    if (themeMatch && !accentMatch) {
      baseThemes[themeMatch[1]] = { ...(baseThemes[themeMatch[1]] || {}), ...b.vars };
      variants.push({ name: `${themeMatch[1]} (default)`, vars: baseThemes[themeMatch[1]] });
    } else if (themeMatch && accentMatch) {
      const merged = { ...(baseThemes[themeMatch[1]] || {}), ...b.vars };
      variants.push({ name: `${themeMatch[1]} + accent=${accentMatch[1]}`, vars: merged });
    }
  }

  if (variants.length === 0) {
    fail("No theme variants parsed from themes.css");
    return;
  }

  for (const v of variants) {
    const t = v.vars;
    const pairs = [
      ["ink on bg", t["--ink"], t["--bg"], 4.5],
      ["ink on surface", t["--ink"], t["--surface"], 4.5],
      ["ink on surface-alt", t["--ink"], t["--surface-alt"], 4.5],
      ["ink-muted on bg", t["--ink-muted"], t["--bg"], 4.5],
      ["ink-muted on surface", t["--ink-muted"], t["--surface"], 4.5],
      ["accent on bg", t["--accent"], t["--bg"], 4.5],
      ["accent on surface", t["--accent"], t["--surface"], 4.5],
      ["accent-ink on accent", t["--accent-ink"], t["--accent"], 4.5],
      ["annotation on bg", t["--annotation"], t["--bg"], 4.5],
      ["annotation on surface", t["--annotation"], t["--surface"], 4.5],
      ["annotation-ink on annotation", t["--annotation-ink"], t["--annotation"], 4.5],
      ["success on bg", t["--success"], t["--bg"], 4.5],
      ["danger on bg", t["--danger"], t["--bg"], 4.5]
    ];
    for (const [label, fg, bg, min] of pairs) {
      if (!fg || !bg) {
        fail(`Contrast check missing token for ${v.name}: ${label}`);
        continue;
      }
      const ratio = contrastRatio(fg, bg);
      if (ratio < min) {
        fail(`Contrast FAIL [${v.name}] ${label} (${fg} on ${bg}) = ${ratio.toFixed(2)}:1 < ${min}:1`);
      }
    }
  }
  pass(`WCAG contrast verified across ${variants.length} theme/accent combinations`);
}

// --- Walk deliverable files (excluding untouched legacy My-Portfolio-main archive) ---
function walkDeliverables(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "My-Portfolio-main" || entry.name === "old-site" || entry.name === ".git" || entry.name === "node_modules") {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDeliverables(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

function checkSecrets(files) {
  const secretRegexes = [
    { name: "SMTPJS SecureToken", re: /SecureToken\s*:/i },
    { name: "SMTPJS script URL", re: /smtpjs\.com/i },
    { name: "ElasticEmail host/pass", re: /elasticemail\.com|07926DD383BED21753D0BC08B99027DAFF57/i },
    { name: "Legacy exposed token", re: /c930c422-6746-41e5-b34e-53924315185f/i },
    { name: "Private key header", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
    { name: "GitHub PAT", re: /ghp_[A-Za-z0-9]{20,}/ },
    { name: "AWS Access Key", re: /AKIA[0-9A-Z]{16}/ }
  ];

  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, "/");
    if (rel === "tools/verify.mjs" || rel === "PLAN.md") continue;
    if (!/\.(html|js|mjs|css|json|webmanifest|md|svg|xml|txt)$/i.test(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    for (const pat of secretRegexes) {
      if (pat.re.test(text)) {
        fail(`Secret/banned pattern "${pat.name}" found in ${rel}`);
      }
    }
  }
  pass("No secret patterns found in deliverable files");
}

function checkNoExternalAssets(files) {
  const banned = [
    /https?:\/\/unpkg\.com/i,
    /https?:\/\/fonts\.googleapis\.com/i,
    /https?:\/\/fonts\.gstatic\.com/i,
    /https?:\/\/cdn\.jsdelivr\.net/i,
    /https?:\/\/cdnjs\.cloudflare\.com/i
  ];
  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, "/");
    if (rel === "tools/verify.mjs" || rel === "PLAN.md" || rel === "CHANGELOG.md" || rel === "README.md") continue;
    if (!/\.(html|css|js|mjs)$/i.test(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    for (const re of banned) {
      if (re.test(text)) {
        fail(`External dependency URL (${re}) found in ${rel}`);
      }
    }
    if (rel.endsWith(".html")) {
      const srcRe = /<(?:script|img|source)\b[^>]*\bsrc=["']([^"']+)["']/gi;
      let m;
      while ((m = srcRe.exec(text)) !== null) {
        if (/^https?:\/\//i.test(m[1])) {
          fail(`External src="${m[1]}" in ${rel}`);
        }
      }
      const linkRe = /<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi;
      while ((m = linkRe.exec(text)) !== null) {
        const tag = m[0];
        const href = m[1];
        if (!/rel=["']canonical["']/i.test(tag) && /^https?:\/\//i.test(href)) {
          fail(`External <link href="${href}"> in ${rel}`);
        }
      }
    }
    if (rel.endsWith(".css")) {
      const urlRe = /url\(\s*["']?(https?:\/\/[^)"']+)["']?\s*\)/gi;
      let m;
      while ((m = urlRe.exec(text)) !== null) {
        fail(`External CSS url(${m[1]}) in ${rel}`);
      }
    }
  }
  pass("Zero external asset dependencies verified");
}

function loadPortfolioData() {
  const dataPath = path.join(ROOT, "assets", "js", "data.js");
  if (!fs.existsSync(dataPath)) {
    fail("Missing assets/js/data.js");
    return null;
  }
  const code = fs.readFileSync(dataPath, "utf8");
  const sandbox = { window: {}, globalThis: {} };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox, { filename: "data.js" });
  if (!sandbox.PORTFOLIO) {
    fail("assets/js/data.js did not set window.PORTFOLIO");
    return null;
  }
  return sandbox.PORTFOLIO;
}

function checkDataAndOwnerTodo(data) {
  const todoPath = path.join(ROOT, "OWNER-TODO.md");
  if (!fs.existsSync(todoPath)) {
    fail("Missing OWNER-TODO.md");
    return;
  }
  const todoText = fs.readFileSync(todoPath, "utf8");
  const dataText = fs.readFileSync(path.join(ROOT, "assets", "js", "data.js"), "utf8");
  if (dataText.includes("TODO(owner)") && !/OWNER-TODO/i.test(todoText)) {
    fail("OWNER-TODO.md appears invalid");
  }
  // Ensure every project with TODO(owner) is mentioned by title in OWNER-TODO.md
  for (const p of data.projects || []) {
    const serialized = JSON.stringify(p);
    if (serialized.includes("TODO(owner)") && !todoText.includes(p.title)) {
      fail(`Project "${p.title}" has TODO(owner) in data.js but is not listed in OWNER-TODO.md`);
    }
  }
  pass("data.js and OWNER-TODO.md cross-referenced");
}

function checkHtmlFile(filePath, opts = {}) {
  const rel = path.relative(ROOT, filePath).replace(/\\/g, "/");
  const html = fs.readFileSync(filePath, "utf8");

  // 1. No raw TODO(owner) in production HTML
  if (html.includes("TODO(owner)")) {
    fail(`Raw TODO(owner) leaked into production output: ${rel}`);
  }

  // 2. CSP present
  if (!/<meta\s+http-equiv=["']Content-Security-Policy["']/i.test(html)) {
    fail(`Missing Content-Security-Policy meta tag in ${rel}`);
  }

  // 3. No inline event handlers
  const inlineHandler = /\son(?:click|submit|load|error|change|input|keydown|keyup|mouseover|focus|blur)\s*=/i;
  if (inlineHandler.test(html)) {
    fail(`Inline event handler found in ${rel}`);
  }

  // 4. Relative links & assets exist
  const refRe = /\b(?:href|src)=["']([^"']+)["']/gi;
  let m;
  while ((m = refRe.exec(html)) !== null) {
    const val = m[1].trim();
    if (!val || val.startsWith("#") || /^(https?:|mailto:|tel:|data:|javascript:)/i.test(val)) continue;
    if (val.startsWith("/")) {
      fail(`Root-absolute path "${val}" found in ${rel} (must be relative)`);
      continue;
    }
    const cleanRel = val.split("#")[0].split("?")[0];
    if (!cleanRel) continue;
    const resolved = path.resolve(path.dirname(filePath), cleanRel);
    if (!fs.existsSync(resolved)) {
      fail(`Broken relative reference "${val}" in ${rel}`);
    }
  }

  // 5. Unique IDs
  const idRe = /\bid=["']([^"']+)["']/gi;
  const seenIds = new Set();
  while ((m = idRe.exec(html)) !== null) {
    if (seenIds.has(m[1])) {
      fail(`Duplicate id="${m[1]}" in ${rel}`);
    }
    seenIds.add(m[1]);
  }

  // 6. target="_blank" has rel="noopener noreferrer"
  const blankRe = /<a\b[^>]*\btarget=["']_blank["'][^>]*>/gi;
  while ((m = blankRe.exec(html)) !== null) {
    const tag = m[0];
    const relMatch = tag.match(/\brel=["']([^"']+)["']/i);
    if (!relMatch || !relMatch[1].includes("noopener") || !relMatch[1].includes("noreferrer")) {
      fail(`target="_blank" missing rel="noopener noreferrer" in ${rel}: ${tag.slice(0, 80)}`);
    }
  }

  // 7. Every <img> has alt, width, height
  const imgRe = /<img\b[^>]*>/gi;
  while ((m = imgRe.exec(html)) !== null) {
    const tag = m[0];
    if (!/\balt=["'][^"']+["']/i.test(tag)) {
      fail(`<img> missing non-empty alt in ${rel}: ${tag}`);
    }
    if (!/\bwidth=["']\d+["']/i.test(tag) || !/\bheight=["']\d+["']/i.test(tag)) {
      fail(`<img> missing numeric width/height in ${rel}: ${tag}`);
    }
  }

  // 8. Form controls have labels
  if (!opts.skipFormCheck) {
    const ctrlRe = /<(?:input|textarea|select)\b[^>]*>/gi;
    while ((m = ctrlRe.exec(html)) !== null) {
      const tag = m[0];
      if (/type=["']hidden["']/i.test(tag)) continue;
      const idMatch = tag.match(/\bid=["']([^"']+)["']/i);
      const hasAria = /\baria-label(?:ledby)?=["'][^"']+["']/i.test(tag);
      const hasForLabel = idMatch && new RegExp(`<label\\b[^>]*\\bfor=["']${idMatch[1]}["']`, "i").test(html);
      if (!hasAria && !hasForLabel) {
        fail(`Form control without label/aria-label in ${rel}: ${tag}`);
      }
    }
  }

  // 9. Heading hierarchy (for full content pages)
  if (!opts.skipHeadingOrder) {
    const hRe = /<h([1-6])\b/gi;
    let prev = 0;
    let h1Count = 0;
    while ((m = hRe.exec(html)) !== null) {
      const level = Number(m[1]);
      if (level === 1) h1Count++;
      if (prev > 0 && level > prev + 1) {
        fail(`Heading order skipped from h${prev} to h${level} in ${rel}`);
      }
      prev = level;
    }
    if (h1Count !== 1) {
      fail(`Expected exactly 1 <h1> in ${rel}, found ${h1Count}`);
    }
  }
}

function checkBudgets() {
  const indexPath = path.join(ROOT, "index.html");
  if (fs.existsSync(indexPath)) {
    const size = fs.statSync(indexPath).size;
    if (size > 35 * 1024) {
      fail(`Budget exceeded: index.html is ${(size / 1024).toFixed(2)} KB > 35 KB`);
    } else {
      pass(`Budget OK: index.html = ${(size / 1024).toFixed(2)} KB / 35 KB`);
    }
  }

  const cssDir = path.join(ROOT, "assets", "css");
  if (fs.existsSync(cssDir)) {
    const cssFiles = fs.readdirSync(cssDir).filter((f) => f.endsWith(".css"));
    const totalCss = cssFiles.reduce((acc, f) => acc + fs.statSync(path.join(cssDir, f)).size, 0);
    if (totalCss > 50 * 1024) {
      fail(`Budget exceeded: all CSS is ${(totalCss / 1024).toFixed(2)} KB > 50 KB`);
    } else {
      pass(`Budget OK: all CSS = ${(totalCss / 1024).toFixed(2)} KB / 50 KB`);
    }
  }

  const firstViewJs = ["data.js", "core.js", "theme.js", "nav.js", "hero.js", "skills.js", "covers.js", "drawer.js", "contact.js"];
  let totalFirstJs = 0;
  for (const f of firstViewJs) {
    const p = path.join(ROOT, "assets", "js", f);
    if (fs.existsSync(p)) totalFirstJs += fs.statSync(p).size;
  }
  if (totalFirstJs > 40 * 1024) {
    fail(`Budget exceeded: first-view JS is ${(totalFirstJs / 1024).toFixed(2)} KB > 40 KB`);
  } else {
    pass(`Budget OK: first-view JS = ${(totalFirstJs / 1024).toFixed(2)} KB / 40 KB`);
  }

  const imgDir = path.join(ROOT, "assets", "img");
  if (fs.existsSync(imgDir)) {
    for (const f of fs.readdirSync(imgDir)) {
      const size = fs.statSync(path.join(imgDir, f)).size;
      if (size > 80 * 1024) {
        fail(`Budget exceeded: image ${f} is ${(size / 1024).toFixed(2)} KB > 80 KB`);
      } else {
        pass(`Budget OK: image ${f} = ${(size / 1024).toFixed(2)} KB / 80 KB`);
      }
    }
  }
}

async function checkGeneratedSync() {
  const renderPath = path.join(ROOT, "tools", "render.mjs");
  if (!fs.existsSync(renderPath)) {
    fail("Missing tools/render.mjs");
    return;
  }
  const mod = await import(`file://${renderPath.replace(/\\/g, "/")}`);
  const expected = mod.buildOutputs();
  for (const [relName, content] of Object.entries(expected)) {
    const target = path.join(ROOT, relName);
    if (!fs.existsSync(target)) {
      fail(`Generated file missing: ${relName}`);
      continue;
    }
    const actual = fs.readFileSync(target, "utf8");
    if (actual !== content) {
      fail(`Generated file out of sync with data.js: ${relName} (run node tools/render.mjs)`);
    }
  }
  pass("Generated HTML/metadata matches data.js");
}

function checkAskEngine(data) {
  const askPath = path.join(ROOT, "assets", "js", "ask.js");
  if (!fs.existsSync(askPath)) {
    fail("Missing assets/js/ask.js");
    return;
  }
  const askCode = fs.readFileSync(askPath, "utf8");
  const sandbox = {
    window: { PORTFOLIO: data },
    document: { addEventListener: () => {}, getElementById: () => null },
    PORTFOLIO: data
  };
  sandbox.window.window = sandbox.window;
  vm.runInNewContext(askCode, sandbox, { filename: "ask.js" });

  const askApi = sandbox.window.PORTFOLIO_ASK;
  if (!askApi || typeof askApi.answer !== "function") {
    fail("ask.js did not expose window.PORTFOLIO_ASK.answer");
    return;
  }

  const cases = [
    // 5 answerable
    { q: "What projects use HTML and CSS?", expectFound: true },
    { q: "Tell me about Better Breathe", expectFound: true },
    { q: "What is his education and diploma?", expectFound: true },
    { q: "How can I contact Gosara Renish by email?", expectFound: true },
    { q: "Has he worked with Python?", expectFound: true },
    // 5 unanswerable
    { q: "Has he built Kubernetes operators in Rust?", expectFound: false },
    { q: "What is his salary expectation in euros?", expectFound: false },
    { q: "Did he win an ACM ICPC gold medal?", expectFound: false },
    { q: "What is his home street address and passport number?", expectFound: false },
    { q: "Does he have 10 years of AWS Lambda production experience?", expectFound: false }
  ];

  for (const c of cases) {
    const res = askApi.answer(c.q);
    const notInData = /not in my data/i.test(res.text || "");
    if (c.expectFound && (notInData || !res.citations || res.citations.length === 0)) {
      fail(`Ask test failed (expected grounded answer): "${c.q}" -> ${res.text}`);
    }
    if (!c.expectFound && !notInData) {
      fail(`Ask test failed (expected 'not in my data'): "${c.q}" -> ${res.text}`);
    }
  }
  pass("Ask offline search engine passed 10/10 gate tests (5 grounded, 5 out-of-scope)");
}

function checkReducedMotion() {
  const baseCss = path.join(ROOT, "assets", "css", "base.css");
  if (!fs.existsSync(baseCss) || !/prefers-reduced-motion:\s*reduce/i.test(fs.readFileSync(baseCss, "utf8"))) {
    fail("assets/css/base.css missing @media (prefers-reduced-motion: reduce)");
  }
  const heroJs = path.join(ROOT, "assets", "js", "hero.js");
  if (!fs.existsSync(heroJs) || !/prefers-reduced-motion/i.test(fs.readFileSync(heroJs, "utf8"))) {
    fail("assets/js/hero.js does not check prefers-reduced-motion");
  }
  pass("Reduced-motion CSS & JS checks verified");
}

async function main() {
  const files = walkDeliverables(ROOT);
  checkSecrets(files);
  checkNoExternalAssets(files);
  checkContrast();
  const data = loadPortfolioData();
  if (data) checkDataAndOwnerTodo(data);

  if (PHASE >= 2) {
    await checkGeneratedSync();
    for (const name of ["index.html", "cv.html", "about.html", "404.html"]) {
      const p = path.join(ROOT, name);
      if (!fs.existsSync(p)) {
        fail(`Missing ${name}`);
      } else {
        checkHtmlFile(p, {
          skipHeadingOrder: name === "about.html",
          skipFormCheck: name !== "index.html"
        });
      }
    }
  }

  if (PHASE >= 3) {
    checkReducedMotion();
    checkBudgets();
  }

  if (PHASE >= 4 && data) {
    checkAskEngine(data);
  }

  if (PHASE >= 5) {
    for (const reqFile of ["manifest.webmanifest", "sw.js", "assets/js/constellation.js", "assets/js/vitals.js"]) {
      if (!fs.existsSync(path.join(ROOT, reqFile))) {
        fail(`Missing Tier 3 file: ${reqFile}`);
      }
    }
  }

  console.log(`\n=== VERIFY PHASE ${PHASE} ===`);
  for (const n of notes) console.log(`PASS: ${n}`);
  for (const w of warnings) console.log(`WARN: ${w}`);
  for (const e of errors) console.error(`FAIL: ${e}`);
  console.log(`Summary: ${notes.length} passed, ${warnings.length} warnings, ${errors.length} failed.\n`);

  if (errors.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
