/* Deterministic mulberry32 SVG cover generator */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function seed(s) { var h = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(a) { return function () { var t = (a += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function mk(tag, attrs) { var n = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, String(attrs[k])); }); return n; }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".project-cover[data-cover-slug]").forEach(function (box) {
      var slug = box.getAttribute("data-cover-slug") || "project", part = box.getAttribute("data-cover-part") || "PRJ", rand = rng(seed(slug));
      var svg = mk("svg", { viewBox: "0 0 320 180", role: "img", "aria-label": part + " schematic cover" });
      for (var x = 40; x < 320; x += 40) svg.appendChild(mk("line", { x1: x, y1: 0, x2: x, y2: 180, stroke: "currentColor", "stroke-opacity": "0.12" }));
      for (var y = 40; y < 180; y += 40) svg.appendChild(mk("line", { x1: 0, y1: y, x2: 320, y2: y, stroke: "currentColor", "stroke-opacity": "0.12" }));
      for (var i = 0, n = 3 + ((rand() * 3) | 0); i < n; i++) {
        svg.appendChild(mk("rect", { x: 24 + ((rand() * 190) | 0), y: 20 + ((rand() * 95) | 0), width: 44 + ((rand() * 76) | 0), height: 26 + ((rand() * 48) | 0), fill: "none", stroke: "var(--accent)", "stroke-width": "1.25", "stroke-opacity": "0.7" }));
      }
      var cx = 60 + ((rand() * 200) | 0), cy = 40 + ((rand() * 100) | 0), r = 18 + ((rand() * 30) | 0);
      svg.appendChild(mk("circle", { cx: cx, cy: cy, r: r, fill: "none", stroke: "var(--annotation)", "stroke-width": "1.5", "stroke-dasharray": "4 3" }));
      svg.appendChild(mk("line", { x1: cx - r - 12, y1: cy, x2: cx + r + 12, y2: cy, stroke: "var(--annotation)", "stroke-opacity": "0.65" }));
      var lbl = mk("text", { x: 14, y: 166, fill: "var(--accent)", "font-family": "monospace", "font-size": "12", "letter-spacing": "2" });
      lbl.textContent = part + " // " + slug.toUpperCase();
      svg.appendChild(lbl);
      box.textContent = ""; box.appendChild(svg);
    });
  });
})();
