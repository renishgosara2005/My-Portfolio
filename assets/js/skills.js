/* Evidence-based skills & lazy-loaded Skill Constellation toggle */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var projects = (window.PORTFOLIO && window.PORTFOLIO.projects) || [];
    document.querySelectorAll("#skills-cards-view [data-open-project]").forEach(function (b) {
      var p = projects.find(function (x) { return x.slug === b.getAttribute("data-open-project"); });
      if (p) {
        b.setAttribute("title", p.title);
        b.setAttribute("aria-label", "Inspect " + p.partNo + " " + p.title);
      }
    });

    var bc = document.getElementById("btn-skill-cards"), bg = document.getElementById("btn-skill-graph");
    var cv = document.getElementById("skills-cards-view"), gv = document.getElementById("skills-graph-view");
    if (!bc || !bg || !cv || !gv) return;

    bc.addEventListener("click", function () {
      cv.hidden = false; gv.hidden = true;
      bc.classList.add("is-active"); bc.setAttribute("aria-pressed", "true");
      bg.classList.remove("is-active"); bg.setAttribute("aria-pressed", "false");
    });
    bg.addEventListener("click", function () {
      cv.hidden = true; gv.hidden = false;
      bg.classList.add("is-active"); bg.setAttribute("aria-pressed", "true");
      bc.classList.remove("is-active"); bc.setAttribute("aria-pressed", "false");
      if (window.PORTFOLIO_APP) {
        window.PORTFOLIO_APP.lazyLoad("assets/js/constellation.js", function () {
          if (window.PORTFOLIO_CONSTELLATION) window.PORTFOLIO_CONSTELLATION.init();
        });
      }
    });
  });
})();
