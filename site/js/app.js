// Router + sidebar. Routes: #/ (overview), #/lesson/NN (or NNa for a supplement), #/review, #/drills.
// Anything else opens the overview.
import { renderLesson } from "./lesson.js";
import { renderDrills, loadDrillRows } from "./drills.js";
import { progress } from "./progress.js";
import { onStatus } from "./runner.js";
import { pySidebar } from "./py-sidebar.js";
import { renderReview, dueCount } from "./review.js";
import { loadCatalog } from "./catalog.js";
import { renderPractice, renderBank } from "./quiz.js";

const BASE = new URL("../", import.meta.url).href; // site root
const COMP = Date.UTC(2027, 1, 27); // Traders at Berkeley competition, Feb 27–28, 2027
const main = document.getElementById("main");
const nav = document.getElementById("lesson-nav");
const statusEl = document.getElementById("py-status");
let index = null;

onStatus((state, text) => {
  statusEl.textContent = text;
  statusEl.dataset.state = state;
});

const pad = (n) => String(n).padStart(2, "0");
// key: folder/progress id ("04", "04a"). label: what the learner sees ("4", "4A").
const key = (l) => pad(l.n) + (l.part || "");
const label = (l) => `${l.n}${(l.part || "").toUpperCase()}`;
const shortN = (l) => pad(l.n) + (l.part || "").toUpperCase();
const available = () => index.lessons.filter((l) => l.available);
const isDone = (l) => progress.isCompleted(key(l));
// Data-first study route. Keep the canonical index, lesson IDs and phase groups intact
// (progress and question-bank records are keyed by those IDs).
const EARLY_DATA = ["17", "19"];
function studyOrder() {
  const lessons = available();
  const early = EARLY_DATA.map((id) => lessons.find((l) => key(l) === id)).filter(Boolean);
  const rest = lessons.filter((l) => !EARLY_DATA.includes(key(l)));
  const anchor = rest.findIndex((l) => key(l) === "06");
  if (anchor < 0) return lessons;
  return [...rest.slice(0, anchor + 1), ...early, ...rest.slice(anchor + 1)];
}
const nextLesson = () => studyOrder().find((l) => !isDone(l)) || null;

function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else e.setAttribute(k, v);
  }
  for (const k of kids) if (k != null) e.append(k);
  return e;
}

function daysLeft() {
  const now = new Date();
  return Math.round((COMP - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
}

function phases() {
  const out = [];
  for (const l of index.lessons) {
    let p = out.at(-1);
    if (!p || p.name !== l.phase) out.push((p = { name: l.phase, lessons: [] }));
    p.lessons.push(l);
  }
  return out;
}
const phaseLabel = (name) => name.replace(/^Phase \d+ · /, "");
const phaseNum = (name) => (name.match(/^Phase (\d+)/) || [])[1] || "";

// ---------- sidebar ----------
function buildNav() {
  nav.replaceChildren();
  for (const p of phases()) {
    nav.append(
      h("li", { class: "phase" },
        h("span", { class: "phase-num", text: `P${phaseNum(p.name)}` }),
        h("span", { class: "phase-name", text: phaseLabel(p.name) }),
        h("span", { class: "phase-count", "data-phase": p.name })),
    );
    for (const l of p.lessons) {
      const li = h("li", l.part ? { class: "supp" } : {});
      const kids = [h("span", { class: "n", text: shortN(l) }), h("span", { class: "t", text: l.title })];
      if (l.available) {
        const a = h("a", { href: `#/lesson/${key(l)}` }, ...kids);
        a.dataset.n = key(l);
        li.append(a);
      } else li.append(h("span", { class: "future" }, ...kids));
      nav.append(li);
    }
  }
  refreshProgress();
  markActive();
}

function refreshProgress() {
  nav.querySelectorAll("a[data-n]").forEach((a) => a.classList.toggle("done", progress.isCompleted(a.dataset.n)));
  for (const p of phases()) {
    const el = nav.querySelector(`[data-phase="${CSS.escape(p.name)}"]`);
    if (el) el.textContent = `${p.lessons.filter(isDone).length}/${p.lessons.length}`;
  }
  const avail = available();
  const done = avail.filter(isDone).length;
  document.getElementById("meter-count").textContent = `${done}/${avail.length}`;
  document.getElementById("meter-fill").style.width = `${avail.length ? (100 * done) / avail.length : 0}%`;
}

function setCountdown() {
  const d = daysLeft();
  document.getElementById("countdown").textContent = d > 0 ? `T–${d}d` : d >= -1 ? "Comp day" : "";
}

function markActive() {
  const m = location.hash.match(/^#\/lesson\/(\d+)([a-z]?)/);
  nav.querySelectorAll("a").forEach((a) => {
    const on = Boolean(m) && a.dataset.n === pad(Number(m[1])) + m[2];
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const route = ["#/drills", "#/review", "#/practice", "#/bank", "#/mistakes"].includes(location.hash) ? location.hash : m ? "" : "#/";
  document.querySelectorAll(".topnav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === route));
}

// ---------- overview ----------
function sparkline(values) {
  const pts = values.filter((v) => v != null);
  if (pts.length < 2) return null;
  const W = 220, H = 56, lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || 1;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * W, H - 4 - ((v - lo) / span) * (H - 8)]);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("class", "spark");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    `<polyline points="${xy.map((p) => p.join(",")).join(" ")}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<circle cx="${xy.at(-1)[0]}" cy="${xy.at(-1)[1]}" r="3.5" fill="currentColor"/>`;
  return svg;
}

async function renderHome() {
  const avail = available();
  const done = avail.filter(isDone).length;
  const next = nextLesson();
  const days = daysLeft();
  const remaining = avail.length - done;
  const weeks = Math.max(days / 7, 0.5);
  const pace = remaining ? (remaining / weeks).toFixed(1) : "0";

  const nextCard = next
    ? h("a", { class: "tile tile-next", href: `#/lesson/${key(next)}` },
        h("span", { class: "label", text: "Up next · data-first path" }),
        h("span", { class: "next-n", text: `Lesson ${shortN(next)}` }),
        h("span", { class: "next-t", text: next.title }),
        h("span", { class: "next-p", text: phaseLabel(next.phase) }),
        h("span", { class: "btn primary next-go", text: done ? "Continue lesson →" : "Start lesson →" }))
    : h("div", { class: "tile tile-next" },
        h("span", { class: "label", text: "All lessons done" }),
        h("span", { class: "next-t", text: "Redo the bonus problems and labs you found hardest." }));

  const drillTile = h("a", { class: "tile tile-drills", href: "#/drills" }, h("span", { class: "label", text: "Zetamac, best of two" }));
  const stats = h("div", { class: "stats" },
    h("div", { class: "tile tile-stat" },
      h("span", { class: "label", text: "To the competition" }),
      h("span", { class: "big", text: days > 0 ? String(days) : "0" }),
      h("span", { class: "sub", text: "days · Feb 27–28, 2027" })),
    h("div", { class: "tile tile-stat" },
      h("span", { class: "label", text: "Lessons complete" }),
      h("span", { class: "big" }, String(done), h("small", { text: `/${avail.length}` })),
      h("span", { class: "bar" }, h("span", { style: `width:${(100 * done) / avail.length}%` }))),
    h("div", { class: "tile tile-stat" },
      h("span", { class: "label", text: "Pace needed" }),
      h("span", { class: "big", text: pace }),
      h("span", { class: "sub", text: "lessons a week to finish on time" })),
    drillTile,
  );

  const board = h("section", { class: "board", "aria-labelledby": "board-h" },
    h("div", { class: "board-head" },
      h("h2", { id: "board-h", text: `All ${index.lessons.length} lessons` }),
      h("span", { class: "legend" },
        h("i", { class: "sq done" }), "done ", h("i", { class: "sq next" }), "next ", h("i", { class: "sq" }), "to do")),
  );
  for (const p of phases()) {
    const pd = p.lessons.filter(isDone).length;
    const row = h("div", { class: "phase-row" },
      h("div", { class: "phase-meta" },
        h("span", { class: "phase-num", text: `P${phaseNum(p.name)}` }),
        h("span", { class: "phase-name", text: phaseLabel(p.name) }),
        h("span", { class: "phase-count", text: `${pd}/${p.lessons.length}` })),
    );
    const sqs = h("div", { class: "squares" });
    for (const l of p.lessons) {
      const cls = "sq" + (l.part ? " supp" : "") + (isDone(l) ? " done" : next && key(l) === key(next) ? " next" : "");
      sqs.append(l.available
        ? h("a", { class: cls, "data-key": key(l), href: `#/lesson/${key(l)}`, title: `${label(l)}. ${l.title}`, "aria-label": `Lesson ${label(l)}: ${l.title}${isDone(l) ? " (done)" : ""}` }, h("span", { text: shortN(l) }))
        : h("span", { class: cls + " future" }, h("span", { text: shortN(l) })));
    }
    row.append(sqs);
    board.append(row);
  }

  const today = todayStrip();
  const statN = (n, label) => h("div", { class: "hstat" }, h("b", { text: String(n) }), h("span", { text: label }));
  const quizStat = h("b", { text: "…" });
  const probStat = h("b", { text: "…" });
  const quizBar = h("span", { class: "hbar-fill" });
  const quizText = h("span", { class: "hbar-text", text: "Quiz progress" });
  const hero = h("header", { class: "hero", "data-enter": "" },
    h("div", { class: "hero-chips" }, h("span", { class: "chip-strong", text: "BTC PREP" }), h("span", { text: "Traders at Berkeley" }), h("span", { text: "·" }), h("span", { text: "Competition Feb 27–28, 2027" })),
    h("h1", { class: "hero-title" }, h("span", { class: "thin", text: "Python to " }), h("strong", { text: "Quant" })),
    h("p", { class: "hero-sub", text: "Build Python fluency, then get into NumPy and pandas early. Return to systems and competition prep with a working data toolkit." }),
    h("p", { class: "hero-sub" }, "Recommended route: finish foundations through Lesson 6 → ", h("a", { href: "#/lesson/17", text: "NumPy (17)" }), " → ", h("a", { href: "#/lesson/19", text: "pandas I (19)" }), " → return to Lesson 7. The sidebar keeps the original course numbering; no lessons or progress are removed."),
    h("div", { class: "hero-stats" },
      statN(index.lessons.filter((l) => !l.part).length, "lessons"),
      statN(index.lessons.filter((l) => l.part).length, "supplements"),
      h("div", { class: "hstat" }, probStat, h("span", { text: "problems" })),
      h("div", { class: "hstat" }, quizStat, h("span", { text: "quiz questions" })),
      h("div", { class: "hbar", title: "Quiz questions answered" }, quizText, h("span", { class: "hbar-track" }, quizBar))),
    h("div", { class: "hero-cta" },
      h("a", { class: "btn primary btn-lg", href: next ? `#/lesson/${key(next)}` : "#/", text: next ? `${done ? "Continue" : "Start"} Lesson ${label(next)} →` : "Review your hardest labs →" }),
      h("a", { class: "btn btn-lg", href: "#/practice", text: "Practice quiz" }),
      h("a", { class: "btn ghost btn-lg", href: "#/review", text: "Spaced review" })),
  );
  loadCatalog(BASE, index).then((cat) => {
    const qs = cat.rows.flatMap((r) => r.questions);
    const ps = cat.rows.flatMap((r) => r.problems);
    const answered = qs.filter((q) => progress.quizStat(q.id)).length;
    quizStat.textContent = String(qs.length);
    probStat.textContent = String(ps.length);
    quizText.textContent = `Quiz ${answered} / ${qs.length} · Problems ${ps.filter((p) => progress.isPassed(p.id)).length} / ${ps.length}`;
    quizBar.style.width = `${qs.length ? (100 * answered) / qs.length : 0}%`;
  }).catch(() => {});
  const page = h("div", { class: "home" },
    hero,
    today.el,
    h("div", { class: "home-top", "data-enter": "" }, nextCard, stats),
    board,
  );
  main.replaceChildren(page);
  today.fill();
  fillBoardMastery(board);

  // Drills tile fills in once the CSV arrives.
  try {
    const rows = await loadDrillRows(BASE);
    const best = rows.map((r) => (r.zetamac1 == null && r.zetamac2 == null ? null : Math.max(r.zetamac1 ?? 0, r.zetamac2 ?? 0)));
    const last = best.filter((v) => v != null).at(-1);
    drillTile.append(
      h("span", { class: "big", text: last != null ? String(last) : "–" }),
      sparkline(best) || h("span", { class: "sub", text: "Log a session to see your trend" }),
      h("span", { class: "sub", text: `${rows.length} session${rows.length === 1 ? "" : "s"} logged` }),
    );
  } catch {
    drillTile.append(h("span", { class: "sub", text: "Open the drills log" }));
  }
}

// ---------- today: the daily loop (review → lesson → drills) ----------
function todayStrip() {
  const due = h("span", { class: "big", text: "…" });
  const dueSub = h("span", { class: "sub", text: "problems you've solved, coming back" });
  const streak = progress.streak();
  const studiedToday = Boolean(progress.activity()[ymd(new Date())]);
  const el = h("section", { class: "today", "aria-label": "Today", "data-enter": "" },
    h("a", { class: "tile tile-review", href: "#/review" },
      h("span", { class: "label", text: "1 · Review" }), due, dueSub,
      h("span", { class: "go", text: "Start review →" })),
    h("div", { class: "tile tile-streak" },
      h("span", { class: "label", text: "Study streak" }),
      h("span", { class: "big" }, String(streak), h("small", { text: streak === 1 ? " day" : " days" })),
      h("span", { class: "sub", text: studiedToday ? "Today counts. Nice." : streak ? "Do anything today to keep it alive" : "Pass one problem to start a streak" })),
    h("div", { class: "tile tile-heat" },
      h("span", { class: "label", text: "Last 16 weeks" }), heatmap()),
  );
  async function fill() {
    try {
      const n = await dueCount(BASE, index);
      due.textContent = String(n);
      dueSub.textContent = n ? `due today · about ${Math.max(1, Math.round(n * 1.5))} min` : "nothing due today";
      el.querySelector(".tile-review").classList.toggle("has-due", n > 0);
    } catch {
      due.textContent = "–";
    }
  }
  return { el, fill };
}

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// GitHub-style calendar: columns are weeks (Sun–Sat), the last column is this week.
function heatmap() {
  const act = progress.activity();
  const grid = h("div", { class: "heat", role: "img" });
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() - 7 * 15);
  let days = 0;
  for (let w = 0; w < 16; w++) {
    const col = h("div", { class: "heat-col" });
    for (let d = 0; d < 7; d++) {
      const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d);
      const key = ymd(day);
      const n = act[key] || 0;
      if (n) days += 1;
      const lvl = n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4;
      col.append(h("i", { class: `l${lvl}` + (day > now ? " future" : ""), title: `${key}: ${n} action${n === 1 ? "" : "s"}` }));
    }
    grid.append(col);
  }
  grid.setAttribute("aria-label", `Studied on ${days} of the last 112 days`);
  return grid;
}

// Each lesson square fills from the bottom as its practice problems are passed (mastery at a glance).
async function fillBoardMastery(board) {
  try {
    const cat = await loadCatalog(BASE, index);
    for (const row of cat.rows) {
      const sq = board.querySelector(`[data-key="${row.key}"]`);
      if (!sq) continue;
      const practice = row.problems.filter((p) => (p.section || "practice") === "practice");
      if (!practice.length) continue;
      const done = practice.filter((p) => progress.isPassed(p.id)).length;
      sq.style.setProperty("--fill", `${Math.round((100 * done) / practice.length)}%`);
      sq.title += ` · ${done}/${practice.length} practice passed`;
    }
  } catch {}
}

async function refreshReviewBadge() {
  const mb = document.getElementById("mistake-count");
  if (mb) mb.textContent = String(progress.mistakes().length);
  const badge = document.getElementById("review-badge");
  if (!badge || !index) return;
  try {
    const n = await dueCount(BASE, index);
    badge.textContent = n ? String(n) : "";
    badge.hidden = !n;
  } catch {}
}

// ---------- lesson extras ----------
function lessonPager(meta) {
  const avail = studyOrder();
  const i = avail.findIndex((l) => key(l) === key(meta));
  const link = (l, dir) =>
    h("a", { class: `pager-${dir}`, href: `#/lesson/${key(l)}` },
      h("span", { text: dir === "prev" ? "← Previous in study path" : "Next in study path →" }),
      h("strong", { text: `${label(l)}. ${l.title}` }));
  const p = h("nav", { class: "pager", "aria-label": "Lesson navigation" });
  if (i > 0) p.append(link(avail[i - 1], "prev"));
  if (i >= 0 && i < avail.length - 1) p.append(link(avail[i + 1], "next"));
  return p;
}

// A strip above the title: phase, lesson number, planned minutes, problem count.
function lessonHeader(meta, article) {
  const h1 = article.querySelector("h1");
  if (!h1) return;
  let minutes = 0;
  const plan = [...article.querySelectorAll("h2")].find((x) => /plan/i.test(x.textContent));
  let table = null;
  for (let s = plan?.nextElementSibling; s && s.tagName !== "H2"; s = s.nextElementSibling) {
    table = s.matches("table") ? s : s.querySelector("table");
    if (table) break;
  }
  table?.querySelectorAll("tbody tr").forEach((tr) => {
    const v = parseInt(tr.lastElementChild?.textContent, 10);
    if (!Number.isNaN(v)) minutes += v;
  });
  const probs = article.querySelectorAll(".problem").length;
  const chips = [phaseLabel(meta.phase), meta.part ? `Supplement ${label(meta)}` : `Lesson ${pad(meta.n)} of 40`];
  if (minutes) chips.push(`${minutes} min`);
  if (probs) chips.push(`${probs} problems`);
  h1.before(h("p", { class: "eyebrow lesson-eyebrow" }, ...chips.map((c) => h("span", { text: c }))));
  // Drop the "Lesson N · " prefix from the visible title; the eyebrow carries it.
  const m = h1.textContent.match(/^Lesson \d+[A-Z]?\s*·\s*(.+)$/);
  if (m) h1.textContent = m[1];
}

// ---------- lessons sidebar toggle ----------
const NAV_CLOSED_KEY = "btcprep:nav-closed";
const isDesktopNav = () => window.matchMedia("(min-width: 901px)").matches;
function syncMenuButton() {
  const menu = document.getElementById("menu-btn");
  const open = isDesktopNav() ? !document.body.classList.contains("nav-closed") : document.body.classList.contains("nav-open");
  menu.setAttribute("aria-expanded", String(open));
  const label = open ? "Close lessons sidebar" : "Open lessons sidebar";
  menu.setAttribute("aria-label", label);
  menu.title = label;
}

// ---------- routing ----------
async function route() {
  document.body.classList.remove("nav-open");
  syncMenuButton();
  markActive();
  const hash = location.hash;
  try {
    if (hash === "#/practice" || hash === "#/mistakes") {
      document.title = (hash === "#/practice" ? "Practice" : "Mistake log") + " · btc-prep";
      await renderPractice(main, BASE, index, { mistakesOnly: hash === "#/mistakes" });
    } else if (hash === "#/bank") {
      document.title = "Question bank · btc-prep";
      await renderBank(main, BASE, index);
    } else if (hash === "#/review") {
      document.title = "Review · btc-prep";
      await renderReview(main, BASE, index);
    } else if (hash === "#/drills") {
      document.title = "Drills · btc-prep";
      pySidebar.setContext(null);
      await renderDrills(main, BASE);
    } else {
      const m = hash.match(/^#\/lesson\/(\d+[a-z]?)$/);
      const meta = m && index.lessons.find((l) => key(l) === pad(m[1].replace(/[a-z]$/, "")) + m[1].replace(/^\d+/, "") && l.available);
      if (!meta) {
        if (hash !== "#/" && hash !== "") return location.replace("#/");
        document.title = "btc-prep · Python to quant";
        pySidebar.setContext(null);
        await renderHome();
      } else {
        document.title = `${label(meta)}. ${meta.title} · btc-prep`;
        main.replaceChildren(h("p", { class: "muted loading", text: "Loading lesson…" }));
        await renderLesson(main, { ...meta, key: key(meta), label: label(meta) }, BASE);
        const article = main.querySelector("article.lesson");
        if (article) {
          lessonHeader(meta, article);
          article.append(lessonPager(meta));
        }
      }
    }
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  } catch (err) {
    main.replaceChildren(h("pre", { class: "err", text: String(err) }));
  }
}

function setupProgressButtons() {
  document.getElementById("export-btn").addEventListener("click", () => {
    const blob = new Blob([progress.exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `btc-prep-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  const file = document.getElementById("import-file");
  document.getElementById("import-btn").addEventListener("click", () => file.click());
  file.addEventListener("change", async () => {
    const f = file.files[0];
    file.value = "";
    if (!f) return;
    try {
      const text = await f.text();
      if (!confirm("Replace the progress on this device with the imported file?")) return;
      progress.importJson(text);
      buildNav();
      route();
      alert("Progress imported.");
    } catch (err) {
      alert("Import failed: " + err.message);
    }
  });
  const menu = document.getElementById("menu-btn");
  if (localStorage.getItem(NAV_CLOSED_KEY) === "1") document.body.classList.add("nav-closed");
  syncMenuButton();
  menu.addEventListener("click", () => {
    if (isDesktopNav()) {
      const closed = document.body.classList.toggle("nav-closed");
      localStorage.setItem(NAV_CLOSED_KEY, closed ? "1" : "0");
    } else {
      document.body.classList.toggle("nav-open");
    }
    syncMenuButton();
  });
  window.matchMedia("(min-width: 901px)").addEventListener("change", syncMenuButton);
  document.getElementById("scrim").addEventListener("click", () => {
    document.body.classList.remove("nav-open");
    menu.setAttribute("aria-expanded", "false");
    if (window.innerWidth <= 1100 && pySidebar.isOpen()) pySidebar.close({ remember: false });
  });
}

function setupTheme() {
  const root = document.documentElement;
  const mq = window.matchMedia("(prefers-color-scheme: light)");
  const apply = (pref) => {
    root.dataset.themePref = pref;
    root.dataset.theme = pref === "light" || (pref === "system" && mq.matches) ? "light" : "dark";
    document.querySelectorAll("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === pref)));
  };
  document.querySelectorAll("[data-theme-set]").forEach((b) =>
    b.addEventListener("click", () => {
      try {
        localStorage.setItem("btcprep:theme", b.dataset.themeSet);
      } catch {}
      apply(b.dataset.themeSet);
    }),
  );
  mq.addEventListener("change", () => root.dataset.themePref === "system" && apply("system"));
  apply(root.dataset.themePref || "system");
}

async function main_() {
  setupTheme();
  pySidebar.init();
  setupProgressButtons();
  index = await (await fetch(`${BASE}content/index.json`, { cache: "no-cache" })).json();
  buildNav();
  progress.onChange(refreshProgress);
  progress.onChange(refreshReviewBadge);
  refreshReviewBadge();
  setCountdown();
  window.addEventListener("hashchange", route);
  route();
}
main_();
