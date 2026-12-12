/* Hero wireframe draw-in, role typer, cursor grid canvas (pauses off-screen / hidden / reduced-motion) */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var data = window.PORTFOLIO, roleEl = document.getElementById("typed-role"), hero = document.getElementById("home");
    var wf = document.querySelector(".hero-wireframe"), canvas = document.getElementById("grid-canvas");
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var vis = true, tabVis = !document.hidden;

    if (wf && !reduced) wf.classList.add("wf-animate");
    if (roleEl && data && data.owner.headlineRoles.length) {
      var roles = data.owner.headlineRoles;
      if (reduced) roleEl.textContent = roles.join(" · ");
      else {
        var r = 0, c = roles[0].length, del = true, wait = 14;
        setInterval(function () {
          if (!vis || !tabVis) return;
          if (wait > 0) { wait--; return; }
          var w = roles[r];
          if (del) {
            roleEl.textContent = w.slice(0, Math.max(0, --c));
            if (c <= 0) { del = false; r = (r + 1) % roles.length; wait = 3; }
          } else {
            roleEl.textContent = w.slice(0, ++c);
            if (c >= w.length) { del = true; wait = 18; }
          }
        }, 75);
      }
    }

    if (canvas && canvas.getContext && hero && !reduced) {
      var ctx = canvas.getContext("2d"), ptr = { x: -999, y: -999, on: false }, raf = 0;
      var resize = function () { var b = hero.getBoundingClientRect(); canvas.width = Math.max(1, b.width | 0); canvas.height = Math.max(1, b.height | 0); };
      var draw = function () {
        raf = 0; ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (!ptr.on || !vis || !tabVis) return;
        ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#00EEFF";
        ctx.globalAlpha = 0.25; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ptr.x, 0); ctx.lineTo(ptr.x, canvas.height); ctx.moveTo(0, ptr.y); ctx.lineTo(canvas.width, ptr.y); ctx.stroke();
        ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(ptr.x, ptr.y, 18, 0, Math.PI * 2); ctx.stroke();
      };
      hero.addEventListener("pointermove", function (e) { var b = hero.getBoundingClientRect(); ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; ptr.on = true; if (!raf) raf = requestAnimationFrame(draw); }, { passive: true });
      hero.addEventListener("pointerleave", function () { ptr.on = false; if (!raf) raf = requestAnimationFrame(draw); });
      window.addEventListener("resize", resize, { passive: true }); resize();
    }

    if ("IntersectionObserver" in window && hero) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(hero);
    document.addEventListener("visibilitychange", function () { tabVis = !document.hidden; });
  });
})();
