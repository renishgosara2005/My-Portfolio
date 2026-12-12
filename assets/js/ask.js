/* Offline Ask Engine: TF-IDF + intent rules over window.PORTFOLIO (no AI, no network) */
(function () {
  "use strict";

  var STOP = {
    a: 1, an: 1, and: 1, are: 1, as: 1, at: 1, be: 1, built: 1, by: 1, can: 1, did: 1, do: 1,
    does: 1, for: 1, from: 1, get: 1, had: 1, has: 1, have: 1, he: 1, her: 1, him: 1, his: 1,
    how: 1, i: 1, in: 1, is: 1, it: 1, me: 1, my: 1, of: 1, on: 1, or: 1, portfolio: 1,
    project: 1, projects: 1, renish: 1, gosara: 1, she: 1, tell: 1, that: 1, the: 1, their: 1,
    them: 1, this: 1, to: 1, use: 1, used: 1, using: 1, was: 1, what: 1, where: 1, which: 1,
    who: 1, with: 1, work: 1, worked: 1, working: 1, years: 1, year: 1, about: 1, experience: 1
  };

  function tokenize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s-]/g, " ")
      .split(/\s+/)
      .filter(function (w) { return w.length > 1 && !STOP[w]; });
  }

  function buildIndex(data) {
    var docs = [];

    data.projects.forEach(function (p) {
      var text = [p.partNo, p.title, p.typeBadge, p.summary, p.whatIDid, p.stack.join(" "), p.repoNote, p.liveNote].join(" ");
      docs.push({
        id: "proj-" + p.slug,
        kind: "project",
        slug: p.slug,
        title: p.partNo + " " + p.title,
        answer: p.partNo + " " + p.title + ": " + p.summary + " Stack: " + p.stack.join(", ") + ".",
        tokens: tokenize(text)
      });
    });

    data.skills.forEach(function (s) {
      var linked = data.projects.filter(function (p) {
        return p.stack.some(function (st) { return st.toLowerCase() === s.name.toLowerCase(); });
      });
      var level = linked.length >= 3 ? "Strong" : linked.length >= 1 ? "Working" : "Learning";
      var ans = s.name + " (" + level + ", " + linked.length + " linked projects): " + s.note;
      docs.push({
        id: "skill-" + s.id,
        kind: "skill",
        target: "#skills",
        title: "Skill: " + s.name,
        answer: ans,
        tokens: tokenize(s.name + " " + s.category + " " + s.note + " " + level)
      });
    });

    data.education.forEach(function (ed) {
      docs.push({
        id: ed.id,
        kind: "section",
        target: "#about",
        title: ed.title + " (" + ed.institution + ")",
        answer: ed.title + " at " + ed.institution + " (" + ed.period + ").",
        tokens: tokenize(ed.title + " " + ed.institution + " education degree school college")
      });
    });

    data.experience.forEach(function (ex) {
      docs.push({
        id: ex.id,
        kind: "section",
        target: "#about",
        title: ex.role + " (" + ex.period + ")",
        answer: ex.role + " (" + ex.period + "): " + ex.details,
        tokens: tokenize(ex.role + " " + ex.period + " " + ex.details)
      });
    });

    docs.push({
      id: "contact-info",
      kind: "section",
      target: "#contact",
      title: "Sheet 07: Contact Channels",
      answer: "Reach Gosara Renish via email (" + data.contact.email + "), phone/WhatsApp (" + data.contact.phone + "), or GitHub (" + data.contact.profiles[0].url + ").",
      tokens: tokenize("contact email mail phone whatsapp github linkedin instagram reach hire message")
    });

    // Compute IDF
    var df = {};
    docs.forEach(function (d) {
      var seen = {};
      d.tokens.forEach(function (t) {
        if (!seen[t]) { seen[t] = 1; df[t] = (df[t] || 0) + 1; }
      });
    });
    var N = docs.length;
    var idf = {};
    Object.keys(df).forEach(function (t) {
      idf[t] = Math.log((N + 1) / (df[t] + 0.5)) + 1;
    });

    return { docs: docs, idf: idf, vocab: df };
  }

  function answer(query) {
    var data = window.PORTFOLIO;
    if (!data) return { text: "That is not in my data.", citations: [] };

    var qTokens = tokenize(query);
    if (!qTokens.length) {
      return { text: "That is not in my data. Ask about a specific skill, project, education, or contact channel.", citations: [] };
    }

    var idx = buildIndex(data);

    // Count how many meaningful query tokens actually exist anywhere in the portfolio vocabulary
    var knownTokens = qTokens.filter(function (t) { return Boolean(idx.vocab[t]); });
    var coverage = knownTokens.length / qTokens.length;

    // Require strong coverage of non-stopword query terms so unrelated questions aren't forced into partial matches
    if (knownTokens.length === 0 || (qTokens.length >= 3 && coverage < 0.5)) {
      return {
        text: "That is not in my data. You can ask directly via the Contact section below.",
        citations: [{ label: "Go to Contact Composer", target: "#contact", kind: "section" }]
      };
    }

    var scored = idx.docs.map(function (doc) {
      var tf = {};
      doc.tokens.forEach(function (t) { tf[t] = (tf[t] || 0) + 1; });
      var score = 0;
      var matchedTerms = 0;
      knownTokens.forEach(function (qt) {
        if (tf[qt]) {
          matchedTerms++;
          score += (1 + Math.log(tf[qt])) * (idx.idf[qt] || 1);
        }
      });
      return { doc: doc, score: score, matchedTerms: matchedTerms };
    })
    .filter(function (x) { return x.score > 0; })
    .sort(function (a, b) { return b.score - a.score; });

    if (!scored.length || scored[0].score < 1.4) {
      return {
        text: "That is not in my data. You can ask directly via the Contact section below.",
        citations: [{ label: "Go to Contact Composer", target: "#contact", kind: "section" }]
      };
    }

    var top = scored.slice(0, 3);
    var summary = top.map(function (x) { return x.doc.answer; }).join(" ");
    var citations = top.map(function (x) {
      return { label: x.doc.title, slug: x.doc.slug || null, target: x.doc.target || null, kind: x.doc.kind };
    });
    return { text: summary, citations: citations };
  }

  function renderResult(res) {
    var out = document.getElementById("ask-output");
    if (!out || !window.PORTFOLIO_APP) return;
    var el = window.PORTFOLIO_APP.el;
    out.textContent = "";

    out.appendChild(el("p", { className: "callout", text: res.text }));
    if (res.citations && res.citations.length) {
      var row = el("div", { className: "chip-row" });
      res.citations.forEach(function (c) {
        var btn = el("button", { type: "button", className: "chip chip-link", text: c.label });
        btn.addEventListener("click", function () {
          if (c.slug && window.PORTFOLIO_DRAWER) window.PORTFOLIO_DRAWER.open(c.slug, btn);
          else if (c.target) {
            var sec = document.querySelector(c.target);
            if (sec) sec.scrollIntoView({ behavior: "smooth" });
          }
        });
        row.appendChild(btn);
      });
      out.appendChild(row);
    }
  }

  function submitFromDom() {
    var inp = document.getElementById("ask-input");
    if (!inp) return;
    renderResult(answer(inp.value));
  }

  if (typeof document !== "undefined") {
    var form = document.getElementById("ask-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        submitFromDom();
      });
    }
  }

  window.PORTFOLIO_ASK = { answer: answer, submitFromDom: submitFromDom };
})();
