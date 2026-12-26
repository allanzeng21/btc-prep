// Quiz practice, mistake log and question bank. The layout follows the EPS 7 practice site:
// a settings panel on the left, one question at a time on the right, A–E options with
// instant feedback and an explanation, and a mistake log you can redo.
import { progress } from "./progress.js";
import { renderMarkdown } from "./lesson.js";
import { loadCatalog, lessonKey, lessonLabel } from "./catalog.js";
import { pySidebar } from "./py-sidebar.js";

const LETTERS = "ABCDE";
const KIND_LABEL = { predict: "Predict the output", error: "Name the error", concept: "Concept" };
const SETTINGS_KEY = "btcprep:quiz-settings";

function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids) if (k != null && k !== false) e.append(k);
  return e;
}
const md = (text) => renderMarkdown(text);
const inline = (text) => {
  const d = renderMarkdown(text);
  const p = d.querySelector("p");
  return p ? h("span", { class: "md-inline" }, ...p.childNodes) : d;
};
function shuffle(xs) {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const loadSettings = () => {
  try {
    return { scope: "reached", lesson: "", focus: "all", count: "20", order: "unanswered", ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
  } catch {
    return { scope: "reached", lesson: "", focus: "all", count: "20", order: "unanswered" };
  }
};
const saveSettings = (s) => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {}
};

// Every question with its lesson, in course order.
async function allQuestions(base, index) {
  const cat = await loadCatalog(base, index);
  const out = [];
  for (const row of cat.rows) for (const q of row.questions) out.push({ q, lesson: row.lesson, key: row.key });
  return { cat, all: out };
}

// "Lessons you've reached": everything up to and including the first lesson not yet completed.
function reachedKeys(index) {
  const keys = [];
  for (const l of index.lessons.filter((x) => x.available)) {
    keys.push(lessonKey(l));
    if (!progress.isCompleted(lessonKey(l))) break;
  }
  return new Set(keys);
}

function pickQuestions(all, s, index) {
  let pool = all;
  if (s.scope === "reached") {
    const ok = reachedKeys(index);
    pool = pool.filter((x) => ok.has(x.key));
  } else if (s.scope === "lesson" && s.lesson) pool = pool.filter((x) => x.key === s.lesson);
  else if (s.scope.startsWith("phase:")) pool = pool.filter((x) => x.lesson.phase === s.scope.slice(6));
  if (s.focus !== "all") pool = pool.filter((x) => x.q.kind === s.focus);
  const unanswered = pool.filter((x) => !progress.quizStat(x.q.id));
  if (s.count === "unanswered") return shuffle(unanswered);
  const n = Number(s.count) || 20;
  if (s.order === "unanswered") {
    const answered = pool.filter((x) => progress.quizStat(x.q.id));
    // Unanswered first, then the ones you've got wrong most recently, then the rest.
    answered.sort((a, b) => Number(progress.quizStat(a.q.id).ok) - Number(progress.quizStat(b.q.id).ok));
    return [...shuffle(unanswered), ...answered].slice(0, n);
  }
  return shuffle(pool).slice(0, n);
}

// ---------------------------------------------------------------- practice page
export async function renderPractice(main, base, index, { mistakesOnly = false,isCurrent=()=>true } = {}) {
  pySidebar.setContext(null);
  main.replaceChildren(h("p", { class: "muted loading", text: "Loading questions…" }));
  const { all } = await allQuestions(base, index);
  if(!isCurrent())return;
  const s = loadSettings();
  const restart = () => renderPractice(main, base, index,{isCurrent});

  const stage = h("section", { class: "quiz-stage", "aria-live": "polite" });
  const panel = settingsPanel(all, s, index, {
    start: () => startRound(stage, pickQuestions(all, s, index), { restart }),
    redo: () => {
      const ids = new Set(progress.mistakes());
      startRound(stage, shuffle(all.filter((x) => ids.has(x.q.id))), { mistakeRound: true, restart });
    },
  });
  main.replaceChildren(h("div", { class: "quiz-page" }, panel, stage));

  if (mistakesOnly) {
    const ids = new Set(progress.mistakes());
    const set = all.filter((x) => ids.has(x.q.id));
    if (set.length) return startRound(stage, shuffle(set), { mistakeRound: true, restart });
  }
  stage.replaceChildren(
    h("div", { class: "quiz-ready" },
      h("h2", { text: mistakesOnly ? "Your mistake log is empty" : "Ready to practice" }),
      h("p", { class: "muted", text: mistakesOnly ? "Questions you miss land here. Start a round to fill it." : "Choose your settings, then select “Start a new round”. Keys: 1–5 or A–E to answer, Enter for the next question, F to flag." })),
  );
}

function settingsPanel(all, s, index, actions) {
  const phases = [...new Set(index.lessons.map((l) => l.phase))];
  const withQuiz = new Set(all.map((x) => x.key));
  const counts = () => {
    const pool = pickQuestions(all, { ...s, count: "unanswered" }, index);
    return pool.length;
  };
  const select = (label, key, options) => {
    const sel = h("select", { class: "field" }, ...options.map(([v, t]) => h("option", { value: v, selected: s[key] === v ? true : null, text: t })));
    sel.addEventListener("change", () => {
      s[key] = sel.value;
      saveSettings(s);
      sync();
    });
    return h("label", { class: "setting" }, h("span", { text: label }), sel);
  };
  const lessonOpts = index.lessons.filter((l) => l.available && withQuiz.has(lessonKey(l))).map((l) => [lessonKey(l), `Lesson ${lessonLabel(l)} · ${l.title}`]);
  if (!s.lesson && lessonOpts.length) s.lesson = lessonOpts[0][0];

  const scope = select("Scope", "scope", [
    ["reached", "Lessons I've reached"],
    ...phases.filter((p) => all.some((x) => x.lesson.phase === p)).map((p) => [`phase:${p}`, p]),
    ["lesson", "One lesson…"],
  ]);
  const lessonSel = select("Lesson", "lesson", lessonOpts);
  const focus = select("Focus", "focus", [["all", "All question types"], ["predict", "Predict the output"], ["error", "Name the error"], ["concept", "Concepts"]]);
  const count = select("Questions per round", "count", [["10", "10 questions"], ["20", "20 questions"], ["40", "40 questions"], ["unanswered", "All unanswered"]]);
  const order = select("Order", "order", [["unanswered", "Unanswered and missed first"], ["random", "Random"]]);
  const sub = h("p", { class: "setting-sub" });
  const redoBtn = h("button", { type: "button", class: "btn", onclick: actions.redo });
  const sync = () => {
    lessonSel.hidden = s.scope !== "lesson";
    const total = all.length;
    const answered = all.filter((x) => progress.quizStat(x.q.id)).length;
    sub.textContent = `${total - answered} / ${total} questions unanswered · ${counts()} in this scope`;
    const m = progress.mistakes().length;
    redoBtn.textContent = `Redo mistake log (${m})`;
    redoBtn.disabled = !m;
  };
  sync();
  progress.onChange(() => panel.isConnected && sync());
  const panel = h("aside", { class: "quiz-settings" },
    h("h2", { text: "Practice settings" }), sub,
    scope, lessonSel, focus, count, order,
    h("button", { type: "button", class: "btn primary", onclick: () => actions.start({}) , text: "Start a new round" }),
    redoBtn,
    h("a", { class: "btn ghost", href: "#/bank", text: "Question bank" }),
  );
  return panel;
}

function startRound(stage, items, opts = {}) {
  if (!items.length) {
    stage.replaceChildren(h("div", { class: "quiz-ready" }, h("h2", { text: "No questions match" }), h("p", { class: "muted", text: "Widen the scope or focus, or choose “Random” to repeat answered questions." })));
    return;
  }
  // Each question's options are shuffled once per round, so the answer isn't always in the same place.
  const round = items.map((x) => ({ ...x, order: shuffle(x.q.options.map((_, i) => i)), picked: null }));
  let at = 0;
  const show = () => renderQuestion(stage, round, at, opts, { go: (i) => ((at = i), show()), finish: () => summary(stage, round, opts) });
  show();
}

function renderQuestion(stage, round, at, opts, nav) {
  const item = round[at];
  const { q, lesson, key } = item;
  const answered = round.filter((x) => x.picked != null).length;
  const correct = round.filter((x) => x.picked != null && x.order[x.picked] === x.q.answer).length;

  const jump = h("select", { class: "field field-sm", "aria-label": "Jump to question" },
    ...round.map((x, i) => h("option", { value: String(i), selected: i === at ? true : null, text: `${i + 1} / ${round.length}${x.picked != null ? (x.order[x.picked] === x.q.answer ? " ✓" : " ✗") : ""}` })));
  jump.addEventListener("change", () => nav.go(Number(jump.value)));

  const flag = h("button", { type: "button", class: "chip-btn" + (progress.isFlagged(q.id) ? " on" : "") });
  const setFlag = () => {
    flag.textContent = progress.isFlagged(q.id) ? "⚑ Flagged" : "⚐ Flag for review";
    flag.classList.toggle("on", progress.isFlagged(q.id));
  };
  setFlag();
  flag.addEventListener("click", () => {
    progress.toggleFlag(q.id);
    setFlag();
  });

  const optionList = h("div", { class: "options", role: "group", "aria-label": "Answer options" });
  const feedback = h("div", { class: "feedback", hidden: true });
  const nextBtn = h("button", { type: "button", class: "btn primary", text: at === round.length - 1 ? "Finish round" : "Next question" });
  nextBtn.addEventListener("click", () => (at === round.length - 1 ? nav.finish() : nav.go(at + 1)));

  const buttons = item.order.map((origIdx, pos) => {
    const b = h("button", { type: "button", class: "option", "data-pos": String(pos) },
      h("span", { class: "letter", text: LETTERS[pos] }), h("span", { class: "otext" }, inline(q.options[origIdx])));
    b.addEventListener("click", () => choose(pos));
    optionList.append(b);
    return b;
  });

  function paint() {
    if (item.picked == null) return;
    const ok = item.order[item.picked] === q.answer;
    buttons.forEach((b, pos) => {
      b.disabled = true;
      if (item.order[pos] === q.answer) b.classList.add("right");
      else if (pos === item.picked) b.classList.add("wrong");
    });
    const correctPos = item.order.indexOf(q.answer);
    feedback.hidden = false;
    feedback.className = "feedback " + (ok ? "ok" : "bad");
    feedback.replaceChildren(...[
      h("p", { class: "fb-head", text: ok ? (opts.mistakeRound ? "Correct · removed from the mistake log" : "Correct") : opts.mistakeRound ? "Still in the mistake log" : "Added to the mistake log" }),
      ok ? null : h("p", { class: "fb-answer" }, `Correct answer · ${LETTERS[correctPos]} `, inline(q.options[q.answer])),
      md(q.explain),
      h("a", { class: "fb-link", href: `#/lesson/${key}`, text: `↗ Lesson ${lessonLabel(lesson)} · ${lesson.title}` }),
    ].filter(Boolean));
    nextBtn.hidden = false;
  }
  function choose(pos) {
    if (item.picked != null) return;
    item.picked = pos;
    progress.recordAnswer(q.id, item.order[pos] === q.answer, { clearMistake: Boolean(opts.mistakeRound) });
    paint();
    head.querySelector(".qcount").textContent = `${round.filter((x) => x.picked != null).length} / ${round.length} answered`;
    nextBtn.focus({ preventScroll: true });
  }

  const head = h("div", { class: "qhead" },
    h("div", { class: "qnav" }, h("span", { class: "muted", text: "Question" }), jump),
    h("span", { class: "qcount", text: `${answered} / ${round.length} answered` }),
    h("div", { class: "qbar" }, h("span", { style: `width:${(100 * answered) / round.length}%` })),
  );
  const card = h("article", { class: "qcard" },
    h("div", { class: "qtags" },
      h("span", { class: "tag", text: `Lesson ${lessonLabel(lesson)} · ${KIND_LABEL[q.kind] || q.kind}` }),
      opts.mistakeRound ? h("span", { class: "tag tag-warn", text: "Mistake log" }) : null,
      flag),
    h("h2", { class: "qprompt" }, inline(q.prompt)),
    q.code ? md("```python\n" + q.code + "\n```") : null,
    optionList,
    feedback,
    h("div", { class: "qfoot" },
      h("button", { type: "button", class: "btn ghost", disabled: at === 0 ? true : null, onclick: () => nav.go(at - 1), text: "← Previous" }),
      item.picked == null ? h("button", { type: "button", class: "btn ghost", onclick: () => (at === round.length - 1 ? nav.finish() : nav.go(at + 1)), text: "Skip" }) : null,
      nextBtn),
  );
  nextBtn.hidden = item.picked == null;
  stage.replaceChildren(head, card);
  paint();
  stage.scrollIntoView({ block: "start", behavior: "smooth" });

  // Keyboard: 1–5 / A–E answer, Enter next, F flag.
  const onKey = (e) => {
    if (!card.isConnected) return document.removeEventListener("keydown", onKey);
    if (e.target.closest("input, textarea, select, .cm-editor") || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toUpperCase();
    let pos = "12345".indexOf(k);
    if (pos < 0) pos = LETTERS.indexOf(k);
    if (pos >= 0 && pos < buttons.length && item.picked == null) {
      e.preventDefault();
      choose(pos);
    } else if (e.key === "Enter" && item.picked != null) {
      e.preventDefault();
      nextBtn.click();
    } else if (k === "F") {
      flag.click();
    }
  };
  document.addEventListener("keydown", onKey);
}

function summary(stage, round, opts) {
  const done = round.filter((x) => x.picked != null);
  const right = done.filter((x) => x.order[x.picked] === x.q.answer);
  const missed = round.filter((x) => x.picked == null || x.order[x.picked] !== x.q.answer);
  const pct = done.length ? Math.round((100 * right.length) / done.length) : 0;
  const byLesson = new Map();
  for (const x of done) {
    const k = lessonLabel(x.lesson);
    const r = byLesson.get(k) || { n: 0, ok: 0, title: x.lesson.title };
    r.n += 1;
    if (x.order[x.picked] === x.q.answer) r.ok += 1;
    byLesson.set(k, r);
  }
  stage.replaceChildren(
    h("div", { class: "qsummary" },
      h("p", { class: "eyebrow", text: opts.mistakeRound ? "Mistake log round" : "Round complete" }),
      h("h2", {}, h("span", { class: "score", text: `${right.length} / ${done.length}` }), ` correct · ${pct}%`),
      round.length > done.length ? h("p", { class: "muted", text: `${round.length - done.length} skipped.` }) : null,
      h("table", { class: "by-lesson" },
        h("thead", {}, h("tr", {}, h("th", { text: "Lesson" }), h("th", { text: "Score" }))),
        h("tbody", {}, ...[...byLesson].map(([k, r]) => h("tr", {}, h("td", { text: `${k} · ${r.title}` }), h("td", { text: `${r.ok}/${r.n}` }))))),
      h("div", { class: "qsum-actions" },
        missed.length ? h("button", { type: "button", class: "btn primary", onclick: () => startRound(stage, shuffle(missed.map(({ q, lesson, key }) => ({ q, lesson, key }))), opts), text: `Retry the ${missed.length} missed` }) : null,
        h("a", { class: "btn", href: "#/mistakes", text: `Mistake log (${progress.mistakes().length})` }),
        h("button", { type: "button", class: "btn ghost", onclick: () => (opts.restart ? opts.restart() : location.reload()), text: "New round" })),
      missed.filter((x) => x.picked != null).length
        ? h("div", { class: "missed" }, h("h3", { text: "What you missed" }),
            ...missed.filter((x) => x.picked != null).map((x) => h("details", { class: "missed-item" },
              h("summary", {}, inline(x.q.prompt), x.q.code ? h("code", { class: "missed-code", text: " " + x.q.code.split("\n").slice(-1)[0] }) : null),
              x.q.code ? md("```python\n" + x.q.code + "\n```") : null,
              h("p", {}, h("strong", { text: "Answer: " }), inline(x.q.options[x.q.answer])),
              md(x.q.explain))))
        : null,
    ),
  );
}

// ---------------------------------------------------------------- question bank
export async function renderBank(main, base, index,{isCurrent=()=>true}={}) {
  pySidebar.setContext(null);
  main.replaceChildren(h("p", { class: "muted loading", text: "Loading question bank…" }));
  const { all } = await allQuestions(base, index);
  if(!isCurrent())return;
  const st = { status: "all", lesson: "all", kind: "all", q: "", page: 0 };
  const PER = 15;
  const statusOf = (id) => {
    const s = progress.quizStat(id);
    return { answered: Boolean(s), mistake: progress.isMistake(id), flagged: progress.isFlagged(id), ok: s ? s.ok : null };
  };
  const list = h("div", { class: "bank-list" });
  const pager = h("div", { class: "bank-pager" });
  const countEl = h("p", { class: "muted bank-count" });

  const seg = (key, options) => {
    const g = h("div", { class: "seg", role: "group" });
    for (const [v, t] of options) {
      const b = h("button", { type: "button", class: st[key] === v ? "on" : "", text: t });
      b.addEventListener("click", () => {
        st[key] = v;
        st.page = 0;
        g.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
        draw();
      });
      g.append(b);
    }
    return g;
  };
  const lessons = index.lessons.filter((l) => all.some((x) => x.key === lessonKey(l)));
  const lessonSel = h("select", { class: "field field-sm", "aria-label": "Lesson" }, h("option", { value: "all", text: "All lessons" }), ...lessons.map((l) => h("option", { value: lessonKey(l), text: `Lesson ${lessonLabel(l)} · ${l.title}` })));
  lessonSel.addEventListener("change", () => ((st.lesson = lessonSel.value), (st.page = 0), draw()));
  const search = h("input", { type: "search", class: "field field-sm", placeholder: "Search questions or code…", "aria-label": "Search" });
  search.addEventListener("input", () => ((st.q = search.value.toLowerCase()), (st.page = 0), draw()));

  function filtered() {
    return all.filter(({ q, key }) => {
      const s = statusOf(q.id);
      if (st.status === "answered" && !s.answered) return false;
      if (st.status === "unanswered" && s.answered) return false;
      if (st.status === "mistakes" && !s.mistake) return false;
      if (st.status === "flagged" && !s.flagged) return false;
      if (st.lesson !== "all" && key !== st.lesson) return false;
      if (st.kind !== "all" && q.kind !== st.kind) return false;
      if (st.q && !(q.prompt + " " + (q.code || "") + " " + q.options.join(" ")).toLowerCase().includes(st.q)) return false;
      return true;
    });
  }
  function draw() {
    const rows = filtered();
    const pages = Math.max(1, Math.ceil(rows.length / PER));
    st.page = Math.min(st.page, pages - 1);
    countEl.textContent = `${rows.length} question${rows.length === 1 ? "" : "s"}`;
    list.replaceChildren(...rows.slice(st.page * PER, st.page * PER + PER).map(({ q, lesson, key }) => {
      const s = statusOf(q.id);
      const chips = [
        s.mistake ? h("span", { class: "tag tag-bad", text: "Mistake" }) : s.answered ? h("span", { class: "tag tag-ok", text: s.ok ? "Done" : "Done · last wrong" }) : h("span", { class: "tag", text: "Not done" }),
        s.flagged ? h("span", { class: "tag tag-warn", text: "⚑ Flagged" }) : null,
      ];
      return h("details", { class: "bank-item" },
        h("summary", {},
          h("span", { class: "bank-id", text: `${lessonLabel(lesson)} · ${KIND_LABEL[q.kind]}` }),
          h("span", { class: "bank-prompt" }, inline(q.prompt), q.code ? h("code", { class: "bank-code", text: q.code.split("\n").find((l) => l.trim()) }) : null),
          h("span", { class: "bank-chips" }, ...chips)),
        h("div", { class: "bank-body" },
          q.code ? md("```python\n" + q.code + "\n```") : null,
          h("ol", { class: "bank-options", type: "A" }, ...q.options.map((o, i) => h("li", { class: i === q.answer ? "right" : "" }, inline(o)))),
          md(q.explain),
          h("p", {}, h("a", { href: `#/lesson/${key}`, text: `↗ Lesson ${lessonLabel(lesson)} · ${lesson.title}` }))));
    }));
    pager.replaceChildren(
      h("button", { type: "button", class: "btn ghost", disabled: st.page === 0 ? true : null, onclick: () => (st.page--, draw()), text: "← Previous page" }),
      h("span", { class: "muted", text: `Page ${st.page + 1} of ${pages}` }),
      h("button", { type: "button", class: "btn ghost", disabled: st.page >= pages - 1 ? true : null, onclick: () => (st.page++, draw()), text: "Next page →" }));
  }

  const resetBtn = h("button", { type: "button", class: "btn ghost", text: "Reset quiz progress" });
  resetBtn.addEventListener("click", () => {
    if (!confirm("Reset which questions you've answered? Your mistake log and flags are kept.")) return;
    progress.resetQuiz();
    draw();
  });

  main.replaceChildren(h("div", { class: "bank-page" },
    h("header", {},
      h("p", { class: "eyebrow", text: "Question bank" }),
      h("h1", { text: "Every quiz question, in one place" }),
      h("p", { class: "lede", text: "Filter by status, lesson or type, open any question to see its answer and explanation, or search for a keyword like zip or KeyError." })),
    h("div", { class: "bank-filters" },
      seg("status", [["all", "All"], ["answered", "Done"], ["unanswered", "Not done"], ["mistakes", "Mistake log"], ["flagged", "Flagged"]]),
      seg("kind", [["all", "All types"], ["predict", "Predict"], ["error", "Errors"], ["concept", "Concepts"]]),
      lessonSel, search),
    countEl, list, pager,
    h("div", { class: "bank-foot" }, h("a", { class: "btn primary", href: "#/practice", text: "Practice these →" }), resetBtn)));
  draw();
}
