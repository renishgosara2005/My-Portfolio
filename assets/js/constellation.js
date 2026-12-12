/* Skill Constellation: spring-physics graph linking skills to projects (lazy-loaded) */
(function () {
  "use strict";

  var initialized = false;
  var running = false;
  var rafId = 0;

  function init() {
    var canvas = document.getElementById("constellation-canvas");
    var data = window.PORTFOLIO;
    if (!canvas || !canvas.getContext || !data) return;

    var ctx = canvas.getContext("2d");
    var W = canvas.width;
    var H = canvas.height;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (initialized) return;
    initialized = true;

    var nodes = [];
    var edges = [];
    var nodeMap = {};

    data.skills.forEach(function (sk, i) {
      var angle = (i / data.skills.length) * Math.PI * 2;
      var n = {
        id: "s-" + sk.id,
        label: sk.name,
        kind: "skill",
        x: W * 0.5 + Math.cos(angle) * 140,
        y: H * 0.5 + Math.sin(angle) * 95,
        vx: 0,
        vy: 0
      };
      nodes.push(n);
      nodeMap[n.id] = n;
    });

    data.projects.forEach(function (p, i) {
      var angle = (i / data.projects.length) * Math.PI * 2 + 0.3;
      var n = {
        id: "p-" + p.slug,
        slug: p.slug,
        label: p.partNo + " " + p.title,
        kind: "project",
        x: W * 0.5 + Math.cos(angle) * 260,
        y: H * 0.5 + Math.sin(angle) * 155,
        vx: 0,
        vy: 0
      };
      nodes.push(n);
      nodeMap[n.id] = n;

      p.stack.forEach(function (tech) {
        var sk = data.skills.find(function (s) { return s.name.toLowerCase() === tech.toLowerCase(); });
        if (sk) {
          edges.push({ a: nodeMap["s-" + sk.id], b: n });
        }
      });
    });

    var hovered = null;

    function stepPhysics() {
      var i, j, a, b, dx, dy, dist, force;
      // Repulsion
      for (i = 0; i < nodes.length; i++) {
        for (j = i + 1; j < nodes.length; j++) {
          a = nodes[i];
          b = nodes[j];
          dx = b.x - a.x;
          dy = b.y - a.y;
          dist = Math.sqrt(dx * dx + dy * dy) || 1;
          force = 1900 / (dist * dist);
          a.vx -= (dx / dist) * force;
          a.vy -= (dy / dist) * force;
          b.vx += (dx / dist) * force;
          b.vy += (dy / dist) * force;
        }
      }
      // Spring attraction along edges
      for (i = 0; i < edges.length; i++) {
        a = edges[i].a;
        b = edges[i].b;
        dx = b.x - a.x;
        dy = b.y - a.y;
        dist = Math.sqrt(dx * dx + dy * dy) || 1;
        force = (dist - 115) * 0.018;
        a.vx += (dx / dist) * force;
        a.vy += (dy / dist) * force;
        b.vx -= (dx / dist) * force;
        b.vy -= (dy / dist) * force;
      }
      // Center gravity + damping + bounds
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        a.vx += (W * 0.5 - a.x) * 0.004;
        a.vy += (H * 0.5 - a.y) * 0.004;
        a.vx *= 0.84;
        a.vy *= 0.84;
        a.x = Math.max(70, Math.min(W - 70, a.x + a.vx));
        a.y = Math.max(32, Math.min(H - 32, a.y + a.vy));
      }
    }

    function draw() {
      var cs = getComputedStyle(document.documentElement);
      var accent = cs.getPropertyValue("--accent").trim() || "#00EEFF";
      var ann = cs.getPropertyValue("--annotation").trim() || "#FFB547";
      var ink = cs.getPropertyValue("--ink").trim() || "#E6F4FF";
      var bg = cs.getPropertyValue("--bg").trim() || "#0A1F33";

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      edges.forEach(function (e) {
        var hot = hovered && (e.a === hovered || e.b === hovered);
        ctx.strokeStyle = hot ? ann : accent;
        ctx.globalAlpha = hot ? 0.9 : hovered ? 0.14 : 0.35;
        ctx.lineWidth = hot ? 1.75 : 1;
        ctx.beginPath();
        ctx.moveTo(e.a.x, e.a.y);
        ctx.lineTo(e.b.x, e.b.y);
        ctx.stroke();
      });

      ctx.globalAlpha = 1;
      ctx.font = "12px monospace";
      ctx.textBaseline = "middle";

      nodes.forEach(function (n) {
        var isHover = n === hovered;
        ctx.fillStyle = n.kind === "skill" ? accent : ann;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.kind === "skill" ? 7 : 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isHover ? accent : ink;
        ctx.fillText(n.label, n.x + 11, n.y);
      });
    }

    function tick() {
      rafId = 0;
      if (!running || document.hidden || canvas.offsetParent === null) return;
      stepPhysics();
      draw();
      rafId = requestAnimationFrame(tick);
    }

    function hitTest(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var x = ((clientX - rect.left) / rect.width) * W;
      var y = ((clientY - rect.top) / rect.height) * H;
      for (var i = 0; i < nodes.length; i++) {
        var dx = nodes[i].x - x;
        var dy = nodes[i].y - y;
        if (dx * dx + dy * dy <= 320) return nodes[i];
      }
      return null;
    }

    canvas.addEventListener("pointermove", function (e) {
      hovered = hitTest(e.clientX, e.clientY);
      canvas.style.cursor = hovered && hovered.slug ? "pointer" : "default";
      if (reduced) draw();
    });

    canvas.addEventListener("click", function (e) {
      var hit = hitTest(e.clientX, e.clientY);
      if (hit && hit.slug && window.PORTFOLIO_DRAWER) {
        window.PORTFOLIO_DRAWER.open(hit.slug);
      }
    });

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !reduced && running && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    });

    // Warm up deterministic positions
    for (var k = 0; k < 65; k++) stepPhysics();
    draw();

    if (!reduced) {
      running = true;
      rafId = requestAnimationFrame(tick);
    }
  }

  window.PORTFOLIO_CONSTELLATION = { init: init };
})();
