/* Core utilities, lazy loader, command registry, audience lens, and vCard download */
(function () {
  "use strict";
  var data = window.PORTFOLIO;
  if (!data) return;
  var loaded = {}, cmds = [];

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "className") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    if (kids) kids.forEach(function (c) {
      if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }

  function lazyLoad(src, cb) {
    if (loaded[src] === true) { if (cb) cb(); return; }
    if (Array.isArray(loaded[src])) { if (cb) loaded[src].push(cb); return; }
    loaded[src] = cb ? [cb] : [];
    var s = document.createElement("script");
    s.src = src; s.defer = true;
    s.onload = function () { var q = loaded[src]; loaded[src] = true; if (Array.isArray(q)) q.forEach(function (fn) { fn(); }); };
    document.head.appendChild(s);
  }

  function registerCommand(cmd) {
    if (!cmds.some(function (c) { return c.id === cmd.id; })) cmds.push(cmd);
  }

  function setLens(key, skipHash) {
    var lenses = data.owner.lenses;
    if (!lenses[key]) key = "recruiter";
    try { localStorage.setItem("gr_lens", key); } catch (e) {}
    var tag = document.getElementById("lens-tagline"), cta = document.getElementById("lens-cta");
    if (tag) tag.textContent = lenses[key].tagline;
    if (cta) cta.textContent = lenses[key].ctaText;
    document.querySelectorAll("[data-lens]").forEach(function (b) {
      var on = b.getAttribute("data-lens") === key;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var grid = document.getElementById("projects-grid");
    if (grid) {
      var cards = Array.prototype.slice.call(grid.children);
      cards.sort(function (a, b) {
        var pa = data.projects.find(function (p) { return p.slug === a.getAttribute("data-slug"); });
        var pb = data.projects.find(function (p) { return p.slug === b.getAttribute("data-slug"); });
        return ((pa && pa.lensPriority[key]) || 99) - ((pb && pb.lensPriority[key]) || 99);
      });
      cards.forEach(function (c) { grid.appendChild(c); });
    }
    if (!skipHash && !/^#\/p\//.test(location.hash)) history.replaceState(null, "", "#/lens/" + key);
  }

  function downloadVcf() {
    var v = ["BEGIN:VCARD","VERSION:3.0","FN:"+data.owner.name,"N:Gosara;Renish;;;","TITLE:"+data.owner.headlineRoles[0],"EMAIL;TYPE=INTERNET:"+data.contact.email,"TEL;TYPE=CELL:"+data.contact.phone.replace(/\s+/g,""),"URL:"+data.contact.profiles[0].url,"END:VCARD"].join("\r\n");
    var url = URL.createObjectURL(new Blob([v], { type: "text/vcard;charset=utf-8" }));
    var a = el("a", { href: url, download: "gosara-renish.vcf" });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function openLazy(src, ns) { lazyLoad(src, function () { if (window[ns]) window[ns].open(); }); }

  document.addEventListener("DOMContentLoaded", function () {
    [["home","01 Home"],["about","02 Spec"],["skills","03 Skills"],["services","04 Scope"],["projects","05 Projects"],["ask","06 Ask"],["contact","07 Contact"]]
      .forEach(function (s) { registerCommand({ id: "goto-"+s[0], label: "Jump to "+s[1], group: "Nav", run: function () { var t = document.getElementById(s[0]); if (t) t.scrollIntoView({ behavior: "smooth" }); } }); });
    data.projects.forEach(function (p) { registerCommand({ id: "open-"+p.slug, label: "Open "+p.partNo+" "+p.title, group: "Projects", run: function () { if (window.PORTFOLIO_DRAWER) window.PORTFOLIO_DRAWER.open(p.slug); } }); });
    ["blueprint", "paper", "contrast"].forEach(function (t) { registerCommand({ id: "theme-"+t, label: "Theme: "+t, group: "Theme", run: function () { if (window.PORTFOLIO_THEME) window.PORTFOLIO_THEME.setTheme(t); } }); });
    registerCommand({ id: "open-cv", label: "Open One-Page CV", group: "Actions", run: function () { location.href = "cv.html"; } });
    registerCommand({ id: "download-vcf", label: "Download vCard (.vcf)", group: "Actions", run: downloadVcf });

    document.querySelectorAll("[data-lens]").forEach(function (b) { b.addEventListener("click", function () { setLens(b.getAttribute("data-lens")); }); });
    var hm = location.hash.match(/^#\/lens\/([a-z]+)$/), saved = null;
    try { saved = localStorage.getItem("gr_lens"); } catch (e) {}
    if (hm) setLens(hm[1], true); else if (saved) setLens(saved, true);

    var vcf = document.getElementById("btn-download-vcf"), prt = document.getElementById("btn-cv-print");
    if (vcf) vcf.addEventListener("click", downloadVcf);
    if (prt) prt.addEventListener("click", function () { window.print(); });

    [["btn-palette","assets/js/palette.js","PORTFOLIO_PALETTE"],["btn-terminal","assets/js/terminal.js","PORTFOLIO_TERMINAL"],["btn-vitals","assets/js/vitals.js","PORTFOLIO_VITALS"]]
      .forEach(function (x) { var b = document.getElementById(x[0]); if (b) b.addEventListener("click", function () { openLazy(x[1], x[2]); }); });

    var askIn = document.getElementById("ask-input"), askForm = document.getElementById("ask-form");
    if (askIn) askIn.addEventListener("focus", function () { lazyLoad("assets/js/ask.js"); }, { once: true });
    if (askForm) askForm.addEventListener("submit", function (e) {
      if (!window.PORTFOLIO_ASK) { e.preventDefault(); lazyLoad("assets/js/ask.js", function () { if (window.PORTFOLIO_ASK) window.PORTFOLIO_ASK.submitFromDom(); }); }
    });
    document.querySelectorAll("[data-ask-sample]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (askIn) askIn.value = b.getAttribute("data-ask-sample");
        lazyLoad("assets/js/ask.js", function () { if (window.PORTFOLIO_ASK) window.PORTFOLIO_ASK.submitFromDom(); });
      });
    });

    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "", typing = tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openLazy("assets/js/palette.js", "PORTFOLIO_PALETTE"); }
      else if (!typing && e.key === "/") { e.preventDefault(); openLazy("assets/js/palette.js", "PORTFOLIO_PALETTE"); }
      else if (!typing && e.key === "`") { e.preventDefault(); openLazy("assets/js/terminal.js", "PORTFOLIO_TERMINAL"); }
      else if (!typing && e.key === "?") { e.preventDefault(); openLazy("assets/js/vitals.js", "PORTFOLIO_VITALS"); }
    });

    if ("serviceWorker" in navigator && (location.protocol === "http:" || location.protocol === "https:")) {
      navigator.serviceWorker.register("./sw.js").then(function (reg) {
        reg.addEventListener("updatefound", function () {
          var w = reg.installing;
          if (w) w.addEventListener("statechange", function () {
            if (w.state === "installed" && navigator.serviceWorker.controller) {
              var toast = document.getElementById("sw-toast"), rel = document.getElementById("sw-reload");
              if (toast) toast.hidden = false;
              if (rel) rel.addEventListener("click", function () { location.reload(); });
            }
          });
        });
      }).catch(function () {});
    }

    if ("requestIdleCallback" in window) requestIdleCallback(function () { lazyLoad("assets/js/vitals.js"); }, { timeout: 2500 });
  });

  window.PORTFOLIO_APP = { el: el, lazyLoad: lazyLoad, registerCommand: registerCommand, getCommands: function () { return cmds.slice(); }, setLens: setLens, downloadVcf: downloadVcf };
})();
