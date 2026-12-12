/* Command Palette (Ctrl/Cmd+K or /): hand-written fuzzy scorer using shared command registry */
(function () {
  "use strict";

  var built = false;
  var dialog, inputEl, listEl, activeIndex = 0, filtered = [];

  function fuzzyScore(query, target) {
    if (!query) return 1;
    var q = query.toLowerCase();
    var t = target.toLowerCase();
    var sub = t.indexOf(q);
    if (sub !== -1) return 100 - sub * 0.5;
    var qi = 0, score = 0, streak = 0;
    for (var ti = 0; ti < t.length && qi < q.length; ti++) {
      if (t[ti] === q[qi]) {
        qi++;
        streak++;
        score += 4 + streak * 2;
      } else {
        streak = 0;
      }
    }
    return qi === q.length ? score : 0;
  }

  function buildDialog() {
    if (built) return;
    dialog = document.getElementById("palette-dialog");
    if (!dialog || !window.PORTFOLIO_APP) return;
    var el = window.PORTFOLIO_APP.el;

    var closeBtn = el("button", { type: "button", className: "icon-btn", "aria-label": "Close command palette", text: "×" });
    closeBtn.addEventListener("click", close);

    var head = el("div", { className: "dialog-head" }, [
      el("h2", { id: "palette-title", text: "Command Palette" }),
      closeBtn
    ]);

    inputEl = el("input", {
      type: "search",
      id: "palette-input",
      className: "palette-input",
      placeholder: "Type a section, project, theme, or action...",
      autocomplete: "off",
      "aria-label": "Filter commands"
    });
    listEl = el("ul", { id: "palette-results", className: "palette-results", role: "listbox", "aria-label": "Commands" });

    var body = el("div", { className: "dialog-body" }, [inputEl, listEl]);
    dialog.textContent = "";
    dialog.appendChild(head);
    dialog.appendChild(body);

    inputEl.addEventListener("input", renderList);
    inputEl.addEventListener("keydown", onKey);
    dialog.addEventListener("click", function (e) { if (e.target === dialog) close(); });
    dialog.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    built = true;
  }

  function renderList() {
    if (!listEl || !window.PORTFOLIO_APP) return;
    var el = window.PORTFOLIO_APP.el;
    var q = inputEl.value.trim();
    var all = window.PORTFOLIO_APP.getCommands();

    filtered = all
      .map(function (c) { return { cmd: c, score: fuzzyScore(q, c.label + " " + c.group) }; })
      .filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; });

    activeIndex = 0;
    listEl.textContent = "";

    if (!filtered.length) {
      listEl.appendChild(el("li", { className: "muted-note", text: "No matching commands." }));
      return;
    }

    filtered.forEach(function (item, idx) {
      var btn = el("button", {
        type: "button",
        className: "btn btn-ghost palette-item" + (idx === activeIndex ? " is-active" : ""),
        role: "option",
        "aria-selected": idx === activeIndex ? "true" : "false"
      }, [
        el("span", { text: item.cmd.label }),
        el("span", { className: "part-no", text: item.cmd.group })
      ]);
      btn.addEventListener("click", function () {
        close();
        item.cmd.run();
      });
      listEl.appendChild(el("li", null, [btn]));
    });
  }

  function updateActive() {
    var btns = listEl.querySelectorAll("button.palette-item");
    btns.forEach(function (b, idx) {
      var on = idx === activeIndex;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
      if (on && b.scrollIntoView) b.scrollIntoView({ block: "nearest" });
    });
  }

  function onKey(e) {
    if (!filtered.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % filtered.length;
      updateActive();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
      updateActive();
    } else if (e.key === "Enter") {
      e.preventDefault();
      var chosen = filtered[activeIndex];
      if (chosen) {
        close();
        chosen.cmd.run();
      }
    }
  }

  function open() {
    buildDialog();
    if (!dialog) return;
    inputEl.value = "";
    renderList();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    inputEl.focus();
  }

  function close() {
    if (dialog && dialog.open) dialog.close();
  }

  window.PORTFOLIO_PALETTE = { open: open, close: close, fuzzyScore: fuzzyScore };
})();
