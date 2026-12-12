/* Smart Contact Composer: Intent chips, validation, localStorage draft, mailto / WhatsApp / copy */
(function () {
  "use strict";
  var KEY = "gr_contact_draft";
  document.addEventListener("DOMContentLoaded", function () {
    var data = window.PORTFOLIO, form = document.getElementById("contact-form");
    if (!form || !data) return;
    var nameEl = document.getElementById("c-name"), emailEl = document.getElementById("c-email"), msgEl = document.getElementById("c-message");
    var statusEl = document.getElementById("contact-status"), intentBtns = document.querySelectorAll("[data-intent]"), intent = "Hire me";

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify({ intent: intent, name: nameEl.value, email: emailEl.value, message: msgEl.value })); } catch (e) {}
    }
    function setIntent(v) {
      intent = v;
      intentBtns.forEach(function (b) { var on = b.getAttribute("data-intent") === v; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
      save();
    }
    function setStatus(txt, ok) { statusEl.textContent = txt; statusEl.classList.toggle("is-ok", Boolean(ok)); }
    function validate() {
      var n = nameEl.value.trim(), em = emailEl.value.trim(), m = msgEl.value.trim();
      if (n.length < 2) { setStatus("Enter your name (2+ characters).", false); nameEl.focus(); return null; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { setStatus("Enter a valid email address.", false); emailEl.focus(); return null; }
      if (m.length < 10) { setStatus("Enter a brief message (10+ characters).", false); msgEl.focus(); return null; }
      return { intent: intent, name: n, email: em, message: m };
    }
    function bodyText(p) { return "Intent: " + p.intent + "\nFrom: " + p.name + " (" + p.email + ")\n\n" + p.message; }

    intentBtns.forEach(function (b) { b.addEventListener("click", function () { setIntent(b.getAttribute("data-intent")); }); });
    [nameEl, emailEl, msgEl].forEach(function (i) { i.addEventListener("input", save); });

    var mailBtn = document.getElementById("btn-send-mailto");
    mailBtn.addEventListener("click", function () {
      var p = validate(); if (!p) return;
      var openMail = function () {
        setStatus("Opening email to " + data.contact.email + "...", true);
        location.href = "mailto:" + encodeURIComponent(data.contact.email) + "?subject=" + encodeURIComponent("[" + p.intent + "] Inquiry from " + p.name) + "&body=" + encodeURIComponent(bodyText(p));
      };
      if (data.meta && data.meta.contactEndpoint) {
        setStatus("Sending directly...", true);
        fetch(data.meta.contactEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(p) })
          .then(function (r) { if (r.ok) { setStatus("Message sent directly!", true); form.reset(); } else openMail(); })
          .catch(openMail);
      } else openMail();
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); mailBtn.click(); });

    document.getElementById("btn-send-wa").addEventListener("click", function () {
      var p = validate(); if (!p) return;
      var win = window.open("https://wa.me/" + data.contact.waNumber + "?text=" + encodeURIComponent(bodyText(p)), "_blank", "noopener,noreferrer");
      setStatus(win ? "Opened WhatsApp compose tab." : "Pop-up blocked; copy the brief instead.", Boolean(win));
    });

    document.getElementById("btn-copy-msg").addEventListener("click", function () {
      var p = validate(); if (!p) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText("To: " + data.contact.email + "\n" + bodyText(p)).then(
          function () { setStatus("Brief copied to clipboard.", true); },
          function () { setStatus("Clipboard denied; copy manually.", false); }
        );
      } else setStatus("Clipboard API unavailable.", false);
    });

    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d.name) nameEl.value = d.name;
        if (d.email) emailEl.value = d.email;
        if (d.message) msgEl.value = d.message;
        if (d.intent) setIntent(d.intent);
      }
    } catch (e) {}
  });
})();
