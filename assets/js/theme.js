/* Theme & Accent engine */
(function () {
  "use strict";
  var root = document.documentElement;
  var TM = { blueprint: "#0A1F33", paper: "#F4EFE4", contrast: "#000000" };

  function sync(t, a) {
    document.querySelectorAll("[data-set-theme]").forEach(function (b) {
      var on = b.getAttribute("data-set-theme") === t;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("[data-set-accent]").forEach(function (b) {
      var on = b.getAttribute("data-set-accent") === a;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var m = document.querySelector('meta[name="theme-color"]');
    if (m && TM[t]) m.setAttribute("content", TM[t]);
  }

  function setTheme(t) {
    if (!TM[t]) t = "blueprint";
    root.setAttribute("data-theme", t);
    try { localStorage.setItem("gr_theme", t); } catch (e) {}
    sync(t, root.getAttribute("data-accent") || "cyan");
  }

  function setAccent(a) {
    if (!/^(cyan|amber|emerald|cobalt)$/.test(a)) a = "cyan";
    root.setAttribute("data-accent", a);
    try { localStorage.setItem("gr_accent", a); } catch (e) {}
    sync(root.getAttribute("data-theme") || "blueprint", a);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var t = null, a = null;
    try { t = localStorage.getItem("gr_theme"); a = localStorage.getItem("gr_accent"); } catch (e) {}
    if (!t || !TM[t]) t = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "paper" : "blueprint";
    if (!a || !/^(cyan|amber|emerald|cobalt)$/.test(a)) a = "cyan";
    root.setAttribute("data-theme", t);
    root.setAttribute("data-accent", a);
    sync(t, a);

    var btn = document.getElementById("btn-theme-cycle"), pop = document.getElementById("theme-popover");
    function setOpen(v) { if (pop && btn) { pop.hidden = !v; btn.setAttribute("aria-expanded", v ? "true" : "false"); } }
    if (btn && pop) {
      btn.addEventListener("click", function () { setOpen(pop.hidden); });
      document.addEventListener("click", function (e) { if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) setOpen(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pop.hidden) { setOpen(false); btn.focus(); } });
    }
    document.querySelectorAll("[data-set-theme]").forEach(function (b) { b.addEventListener("click", function () { setTheme(b.getAttribute("data-set-theme")); }); });
    document.querySelectorAll("[data-set-accent]").forEach(function (b) { b.addEventListener("click", function () { setAccent(b.getAttribute("data-set-accent")); }); });
  });

  window.PORTFOLIO_THEME = { setTheme: setTheme, setAccent: setAccent };
})();
