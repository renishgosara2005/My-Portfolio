/* Live Site Telemetry Overlay (? key): LCP, CLS, interaction timing via PerformanceObserver */
(function () {
  "use strict";

  var metrics = {
    lcp: null,
    cls: 0,
    maxEvent: null,
    dcl: null,
    load: null
  };
  var built = false;
  var dialog, bodyEl;

  if ("PerformanceObserver" in window) {
    try {
      new PerformanceObserver(function (list) {
        var entries = list.getEntries();
        if (entries.length) metrics.lcp = Math.round(entries[entries.length - 1].startTime);
      }).observe({ type: "largest-contentful-paint", buffered: true });
    } catch (e) {}

    try {
      new PerformanceObserver(function (list) {
        list.getEntries().forEach(function (entry) {
          if (!entry.hadRecentInput) metrics.cls += entry.value;
        });
      }).observe({ type: "layout-shift", buffered: true });
    } catch (e) {}

    try {
      new PerformanceObserver(function (list) {
        list.getEntries().forEach(function (entry) {
          if (metrics.maxEvent === null || entry.duration > metrics.maxEvent) {
            metrics.maxEvent = Math.round(entry.duration);
          }
        });
      }).observe({ type: "event", buffered: true, durationThreshold: 16 });
    } catch (e) {}
  }

  function readNavTiming() {
    if (!performance || !performance.getEntriesByType) return;
    var nav = performance.getEntriesByType("navigation")[0];
    if (nav) {
      metrics.dcl = Math.round(nav.domContentLoadedEventEnd);
      metrics.load = Math.round(nav.loadEventEnd);
    }
  }

  function buildDialog() {
    if (built) return;
    dialog = document.getElementById("vitals-dialog");
    if (!dialog || !window.PORTFOLIO_APP) return;
    var el = window.PORTFOLIO_APP.el;

    var closeBtn = el("button", { type: "button", className: "icon-btn", "aria-label": "Close telemetry", text: "×" });
    closeBtn.addEventListener("click", close);

    bodyEl = el("div", { id: "vitals-body", className: "dialog-body" });
    dialog.textContent = "";
    dialog.appendChild(el("div", { className: "dialog-head" }, [el("h2", { id: "vitals-title", text: "Live Site Telemetry" }), closeBtn]));
    dialog.appendChild(bodyEl);

    dialog.addEventListener("click", function (e) { if (e.target === dialog) close(); });
    dialog.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    built = true;
  }

  function render() {
    if (!bodyEl || !window.PORTFOLIO_APP) return;
    readNavTiming();
    var el = window.PORTFOLIO_APP.el;
    bodyEl.textContent = "";

    var rows = [
      ["Largest Contentful Paint (LCP)", metrics.lcp !== null ? metrics.lcp + " ms" : "Awaiting paint / unsupported"],
      ["Cumulative Layout Shift (CLS)", metrics.cls.toFixed(4)],
      ["Peak Interaction Latency", metrics.maxEvent !== null ? metrics.maxEvent + " ms" : "No slow interactions recorded"],
      ["DOMContentLoaded", metrics.dcl ? metrics.dcl + " ms" : "N/A"],
      ["Theme / Reduced Motion", (document.documentElement.getAttribute("data-theme") || "blueprint") + " / " + (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "reduced" : "normal")],
      ["Protocol Mode", location.protocol]
    ];

    var dl = el("dl", { className: "contact-list" });
    rows.forEach(function (r) {
      dl.appendChild(el("dt", { text: r[0] }));
      dl.appendChild(el("dd", { text: r[1] }));
    });
    bodyEl.appendChild(dl);
    bodyEl.appendChild(el("p", { className: "muted-note", text: "Measured locally via browser PerformanceObserver; nothing is sent over the network." }));
  }

  function open() {
    buildDialog();
    if (!dialog) return;
    render();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function close() {
    if (dialog && dialog.open) dialog.close();
  }

  window.PORTFOLIO_VITALS = { open: open, close: close };
})();
