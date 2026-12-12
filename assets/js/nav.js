/* Title-block progress, active sheet observer, mobile bottom-sheet */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var bar = document.getElementById("scroll-progress");
    var ind = document.getElementById("sheet-indicator");
    var links = document.querySelectorAll(".tb-nav a[data-sheet]");
    var sheets = document.querySelectorAll("section.sheet[data-sheet-id]");
    var raf = false;

    function prog() {
      raf = false;
      if (!bar) return;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0).toFixed(1) + "%";
    }
    window.addEventListener("scroll", function () { if (!raf) { raf = true; requestAnimationFrame(prog); } }, { passive: true });
    prog();

    if ("IntersectionObserver" in window && sheets.length) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var id = e.target.getAttribute("data-sheet-id");
          if (ind) ind.textContent = "SHEET " + id + " / 0" + sheets.length;
          links.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("data-sheet") === id); });
        });
      }, { rootMargin: "-35% 0px -55% 0px", threshold: 0.01 });
      sheets.forEach(function (s) { obs.observe(s); });
    }

    var ms = document.getElementById("mobile-sheet"), ob = document.getElementById("btn-mobile-nav"), cb = document.getElementById("mobile-sheet-close");
    if (ms && ob) {
      ob.addEventListener("click", function () { if (ms.showModal) ms.showModal(); else ms.setAttribute("open", ""); });
      if (cb) cb.addEventListener("click", function () { ms.close(); });
      ms.addEventListener("click", function (e) { if (e.target === ms) ms.close(); });
      ms.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { ms.close(); }); });
    }
  });
})();
