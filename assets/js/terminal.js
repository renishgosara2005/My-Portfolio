/* Terminal Mode (backtick key): shares command registry with Command Palette */
(function () {
  "use strict";

  var built = false;
  var dialog, logEl, inputEl;

  function println(text) {
    if (!logEl) return;
    logEl.textContent += (logEl.textContent ? "\n" : "") + text;
    logEl.scrollTop = logEl.scrollHeight;
  }

  function runLine(raw) {
    var line = raw.trim();
    if (!line) return;
    println("gr@dwg:~$ " + line);

    var data = window.PORTFOLIO;
    var parts = line.split(/\s+/);
    var cmd = parts[0].toLowerCase();
    var arg = parts.slice(1).join(" ").trim();

    if (cmd === "help") {
      println("Commands: help | ls projects | open <slug> | skills | contact | theme <blueprint|paper|contrast> | cv | clear");
      return;
    }
    if (cmd === "clear") {
      logEl.textContent = "";
      return;
    }
    if (cmd === "ls" && arg.toLowerCase() === "projects" || cmd === "projects") {
      data.projects.forEach(function (p) { println("  " + p.partNo + "  " + p.slug.padEnd(20, " ") + p.title); });
      return;
    }
    if (cmd === "open") {
      var found = data.projects.find(function (p) { return p.slug === arg || p.partNo.toLowerCase() === arg.toLowerCase(); });
      if (!found) { println("Unknown project slug. Try 'ls projects'."); return; }
      close();
      if (window.PORTFOLIO_DRAWER) window.PORTFOLIO_DRAWER.open(found.slug);
      return;
    }
    if (cmd === "skills") {
      data.skills.forEach(function (s) {
        var cnt = data.projects.filter(function (p) {
          return p.stack.some(function (st) { return st.toLowerCase() === s.name.toLowerCase(); });
        }).length;
        var lvl = cnt >= 3 ? "Strong" : cnt >= 1 ? "Working" : "Learning";
        println("  " + s.name + " -> " + lvl + " (" + cnt + " projects)");
      });
      return;
    }
    if (cmd === "contact") {
      println("  Email:  " + data.contact.email);
      println("  Phone:  " + data.contact.phone);
      println("  GitHub: " + data.contact.profiles[0].url);
      return;
    }
    if (cmd === "theme") {
      if (!/^(blueprint|paper|contrast)$/.test(arg)) {
        println("Usage: theme <blueprint|paper|contrast>");
        return;
      }
      if (window.PORTFOLIO_THEME) window.PORTFOLIO_THEME.setTheme(arg);
      println("Theme switched to " + arg);
      return;
    }
    if (cmd === "cv") {
      location.href = "cv.html";
      return;
    }

    // Fallback to shared command registry
    var reg = window.PORTFOLIO_APP ? window.PORTFOLIO_APP.getCommands() : [];
    var match = reg.find(function (c) { return c.id === line || c.label.toLowerCase().indexOf(line.toLowerCase()) !== -1; });
    if (match) {
      close();
      match.run();
      return;
    }
    println("Unknown command '" + line + "'. Type 'help'.");
  }

  function buildDialog() {
    if (built) return;
    dialog = document.getElementById("terminal-dialog");
    if (!dialog || !window.PORTFOLIO_APP) return;
    var el = window.PORTFOLIO_APP.el;

    var closeBtn = el("button", { type: "button", className: "icon-btn", "aria-label": "Close terminal", text: "×" });
    closeBtn.addEventListener("click", close);

    logEl = el("div", { id: "terminal-log", className: "terminal-log", "aria-live": "polite" });
    inputEl = el("input", {
      type: "text", id: "terminal-input", autocomplete: "off", spellcheck: "false",
      placeholder: "Type 'help' and press Enter", "aria-label": "Terminal command input"
    });
    var form = el("form", { id: "terminal-form", className: "terminal-form" }, [
      el("span", { className: "term-prompt", "aria-hidden": "true", text: "gr@dwg:~$" }),
      inputEl
    ]);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = inputEl.value;
      inputEl.value = "";
      runLine(v);
    });

    dialog.textContent = "";
    dialog.appendChild(el("div", { className: "dialog-head" }, [el("h2", { id: "terminal-title", text: "Portfolio Terminal" }), closeBtn]));
    dialog.appendChild(el("div", { className: "dialog-body" }, [logEl, form]));

    dialog.addEventListener("click", function (e) { if (e.target === dialog) close(); });
    dialog.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    println("DWG-GR-2026 Terminal ready. Type 'help' for commands.");
    built = true;
  }

  function open() {
    buildDialog();
    if (!dialog) return;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    inputEl.focus();
  }

  function close() {
    if (dialog && dialog.open) dialog.close();
  }

  window.PORTFOLIO_TERMINAL = { open: open, close: close };
})();
