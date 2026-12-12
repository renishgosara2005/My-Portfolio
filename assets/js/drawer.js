/* Case-study drawer (<dialog>), deep links (#/p/<slug>), Web Share / Copy, and project filters */
(function () {
  "use strict";
  var dialog, partEl, titleEl, bodyEl, lastTrigger = null;

  function findProject(slug) {
    return ((window.PORTFOLIO && window.PORTFOLIO.projects) || []).find(function (p) { return p.slug === slug; }) || null;
  }

  function vText(raw, fb) {
    return !raw || String(raw).indexOf("TODO(owner)") !== -1 ? fb : raw;
  }

  function open(slug, trigger) {
    var p = findProject(slug);
    if (!p || !dialog) return;
    lastTrigger = trigger || document.activeElement;
    var el = window.PORTFOLIO_APP.el;

    partEl.textContent = p.partNo + " // " + p.year;
    titleEl.textContent = p.title;
    bodyEl.textContent = "";

    var coverSlot = el("div", { className: "project-cover" });
    var existing = document.querySelector('.project-cover[data-cover-slug="' + p.slug + '"] svg');
    if (existing) coverSlot.appendChild(existing.cloneNode(true));
    bodyEl.appendChild(coverSlot);

    [
      ["Type", p.typeBadge || vText(p.type, "Pending confirmation")],
      ["Role", vText(p.role, p.roleDisplay || "Pending confirmation")],
      ["Problem", vText(p.problem, "Brief pending confirmation.")],
      ["What Was Done", p.whatIDid],
      ["Outcome", vText(p.outcome, "Outcome pending confirmation.")]
    ].forEach(function (pair) {
      bodyEl.appendChild(el("div", null, [el("span", { className: "part-no", text: pair[0] }), el("p", { text: pair[1] })]));
    });

    bodyEl.appendChild(el("div", { className: "chip-row" }, p.stack.map(function (t) { return el("span", { className: "chip", text: t }); })));

    if (p.repoNote || p.liveNote) {
      bodyEl.appendChild(el("p", { className: "callout callout-warn", text: [p.repoNote, p.liveNote].filter(Boolean).join(" · ") }));
    }

    var shareNote = el("p", { className: "muted-note", "aria-live": "polite" });
    var shareBtn = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "Share / Copy Link" });
    shareBtn.addEventListener("click", function () {
      var url = location.href.split("#")[0] + "#/p/" + p.slug;
      if (navigator.share) navigator.share({ title: p.title + " — Gosara Renish", url: url }).catch(function () {});
      else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { shareNote.textContent = "Deep link copied."; }, function () { shareNote.textContent = url; });
      } else shareNote.textContent = url;
    });

    bodyEl.appendChild(el("div", { className: "card-actions" }, [
      el("a", { href: p.repo, target: "_blank", rel: "noopener noreferrer", className: "btn btn-primary btn-sm", text: "GitHub Repository" }),
      el("a", { href: p.live, target: "_blank", rel: "noopener noreferrer", className: "btn btn-ghost btn-sm", text: "Live Link" }),
      shareBtn
    ]));
    bodyEl.appendChild(shareNote);

    if (location.hash !== "#/p/" + p.slug) history.replaceState(null, "", "#/p/" + p.slug);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function close() {
    if (!dialog) return;
    if (dialog.open) dialog.close();
    if (/^#\/p\//.test(location.hash)) history.replaceState(null, "", "#projects");
    if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
  }

  document.addEventListener("DOMContentLoaded", function () {
    dialog = document.getElementById("project-drawer");
    partEl = document.getElementById("drawer-part");
    titleEl = document.getElementById("drawer-title");
    bodyEl = document.getElementById("drawer-body");

    var cb = document.getElementById("drawer-close");
    if (cb) cb.addEventListener("click", close);
    if (dialog) {
      dialog.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
      dialog.addEventListener("click", function (e) { if (e.target === dialog) close(); });
    }
    document.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-open-project]") : null;
      if (btn) open(btn.getAttribute("data-open-project"), btn);
    });

    var fBtns = document.querySelectorAll("[data-filter]");
    var cards = document.querySelectorAll(".project-card");
    fBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.getAttribute("data-filter");
        fBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        cards.forEach(function (c) {
          var p = findProject(c.getAttribute("data-slug"));
          if (!p) return;
          var s = p.stack.join(",").toLowerCase();
          var typ = (p.typeBadge || p.type || "").toLowerCase();
          c.hidden = !(f === "all" || (f === "featured" && p.featured) || (f === "javascript" && s.indexOf("javascript") !== -1) || (f === "template" && typ.indexOf("template") !== -1));
        });
      });
    });

    function onHash() {
      var m = location.hash.match(/^#\/p\/([a-z0-9-]+)$/);
      if (m) open(m[1]);
    }
    window.addEventListener("hashchange", onHash);
    onHash();
  });

  window.PORTFOLIO_DRAWER = { open: open, close: close };
})();
