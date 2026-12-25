// Router + sidebar. Learning workspaces, Quant Lab, lessons, practice and review.
// Anything else opens the overview.
import { renderLesson } from "./lesson.js";
import { panelWindows } from "./panel-windows.js";
import { renderLearningHome, renderLearningNav, renderCourse } from "./learning.js";
import { progress } from "./progress.js";
import { onStatus } from "./runner.js";
import { pySidebar } from "./py-sidebar.js";
import { renderReview, dueCount } from "./review.js";
import { loadCatalog } from "./catalog.js";
import { renderPractice, renderBank } from "./quiz.js";
import { renderFunctionLibrary, referenceEntries } from "./reference.js";

const BASE = new URL("../", import.meta.url).href; // site root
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
// Keep the original lesson identities; only the study path changes.
const UNITS = [
  {
    "name": "Phase 1 · Python fluency sprint",
    "ids": [
      "04",
      "04a",
      "04c",
      "05",
      "05a",
      "05b",
      "04b",
      "06a"
    ]
  },
  {
    "name": "Phase 2 · Market data and strategy testing",
    "ids": [
      "17",
      "17a",
      "19",
      "19a",
      "20",
      "20a",
      "36"
    ]
  },
  {
    "name": "Phase 3 · Trading systems and matching engine",
    "ids": [
      "01",
      "02",
      "03",
      "06",
      "07",
      "08",
      "08a",
      "09",
      "10",
      "11",
      "12",
      "13",
      "15",
      "16"
    ]
  },
  {
    "name": "Phase 4 · Execution, market making and risk",
    "ids": [
      "25",
      "26",
      "27",
      "33",
      "34",
      "35"
    ]
  },
  {
    "name": "Phase 5 · Arbitrage, derivatives and trading cases",
    "ids": [
      "14",
      "31",
      "29",
      "30",
      "28",
      "32",
      "39"
    ]
  },
  {
    "name": "Phase 6 · Research electives",
    "ids": [
      "18",
      "37",
      "38"
    ]
  },
  {
    "name": "Phase 7 · Probability and full mock (deferred)",
    "ids": [
      "21",
      "22",
      "23",
      "24",
      "40"
    ]
  }
];
function phases() {
  const remaining = new Map(index.lessons.map(l=>[key(l),l]));
  const groups = UNITS.map(unit=>{
    const lessons = unit.ids.map(id=>{const l=remaining.get(id);remaining.delete(id);return l;}).filter(Boolean);
    return {name:unit.name,lessons};
  }).filter(p=>p.lessons.length);
  if(remaining.size)groups.push({name:"Phase 8 · Additional material",lessons:[...remaining.values()]});
  return groups;
}
const DEFERRED = new Set(["21","22","23","24","40"]);
const studyOrder=()=>phases().flatMap(p=>p.lessons).filter(l=>l.available&&!DEFERRED.has(key(l)));
const activeIndex=()=>({...index,lessons:index.lessons.filter(l=>!DEFERRED.has(key(l)))});
const learningRoute=()=>!location.hash||location.hash==="#/"||location.hash.startsWith("#/course/");
// Python UI belongs exclusively to Quant Lab routes (including its own practice tools).
const quantRoute=(hash=location.hash)=>["#/quant","#/reference","#/practice","#/mistakes","#/bank","#/review"].includes(hash)||/^#\/lesson\/\d+[a-z]?$/.test(hash);
function syncWorkspace(hash=location.hash){
  const quant=quantRoute(hash);
  document.body.dataset.workspace=quant?"quant":"learning";
  pySidebar.setEnabled(quant);
  return quant;
}
const trackPhase=l=>UNITS.find(u=>u.ids.includes(key(l)))?.name||l.phase;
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

const phaseLabel = (name) => name.replace(/^Phase \d+ · /, "");
const phaseNum = (name) => (name.match(/^Phase (\d+)/) || [])[1] || "";

// ---------- sidebar ----------
function buildNav() {
  nav.replaceChildren();
  document.getElementById("meter").hidden=learningRoute();
  if(learningRoute()){renderLearningNav(nav);markActive();return;}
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

function markActive() {
  const m = location.hash.match(/^#\/lesson\/(\d+)([a-z]?)/);
  nav.querySelectorAll("a").forEach((a) => {
    const on = learningRoute() ? a.getAttribute("href")===(location.hash||"#/") : Boolean(m) && a.dataset.n === pad(Number(m[1])) + m[2];
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const route = learningRoute() ? "#/" : ["#/reference", "#/review", "#/practice", "#/bank", "#/mistakes"].includes(location.hash) ? location.hash : "#/quant";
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


const FLUENCY = [
  ["04","Indexing and slicing","Recall first: bracket syntax, exclusive stops, list length."],
  ["04a","Adjacent values and counters","Choose range, zip, enumerate, sum, min or max."],
  ["04c","Function selection","Work from the result shape; choose tools without a provided name."],
  ["05","Dictionary syntax","Create, read, assign and iterate key/value pairs."],
  ["05a","Nested trading records","Read one layer at a time; work with a list of dictionaries."],
  ["05b","Aggregation","Use the correct key and a default value; distinguish filtering from grouping."],
  ["04b","Debugging independently","Trace NameError, TypeError, syntax errors and wrong answers."],
  ["06a","Readiness check","Combine functions, return values and edge cases before arrays."]
];
const RECALL = [
  ["04","Given x = [10, 20, 30, 40], predict x[:-1], x[1:] and len(x).","[10, 20, 30]; [20, 30, 40]; 4. The stop is exclusive; len counts elements."],
  ["04a","Write a loop header for each adjacent pair in x, using range and indexing (not zip).","for i in range(1, len(x)):\n    previous, current = x[i-1], x[i]"],
  ["04a","Which tool pairs yesterday and today? Which gives each item's index and value?","zip(x[:-1], x[1:]); enumerate(x). Both can be unpacked in a for loop."],
  ["04c","Given pnls = [8, -2, 4, 0], choose expressions for total, mean, minimum, maximum and count.","sum(pnls); sum(pnls)/len(pnls); min(pnls); max(pnls); len(pnls)."],
  ["04c","Count strictly positive P&Ls without building a new list. What is the win rate for [8, -2, 4, 0]?","wins = 0\nfor pnl in pnls:\n    if pnl > 0:\n        wins += 1\nwin_rate = wins / len(pnls)  # 0.5"],
  ["05","Create a dictionary with symbol ABC and profit 12. Then update its value to 15.","pnl = {'ABC': 12}\npnl['ABC'] = 15  # colon in a literal; equals for assignment; comma between entries."],
  ["05","How do you loop through the keys and values of a dictionary together?","for symbol, profit in portfolio.items():\n    print(symbol, profit)"],
  ["05a","rows = [{'symbol': 'ABC', 'pnl': 12}]. How do you access 12?","rows[0]['pnl']  # list index, then dictionary key"],
  ["05b","For repeated (symbol, pnl) tuples, write the one line that accumulates profit in totals.","totals[symbol] = totals.get(symbol, 0) + pnl  # group by symbol, add the value."],
  ["04b","Why does len(pnl) fail inside for pnl in pnls when pnls is a list of integers?","pnl is one integer, not the list. len(pnls) counts the full list. Read the last traceback line."],
  ["06a","Where does return belong when collecting all results into a list?","Initialize the list before the loop, append inside the loop, and return after the loop. Returning inside stops at the first iteration."]
];
function fluencyPanel(){
  const steps=FLUENCY.map(([id,title,desc])=>{
    const l=index.lessons.find(x=>key(x)===id);
    const done=l&&isDone(l);
    return h("li",{},h("a",{href:`#/lesson/${id}`,text:`${done?"✓ ":""}${title}`})," — ",desc);
  });
  const recall=RECALL.map(([id,prompt,answer])=>h("details",{class:"tile",style:"padding:12px 16px; margin:8px 0; display:block"},
    h("summary",{style:"cursor:pointer",text:prompt}),
    h("pre",{style:"white-space:pre-wrap; overflow-wrap:anywhere",text:answer}),
    h("a",{href:`#/lesson/${id}`,text:"Practice this skill →"})));
  const completed=FLUENCY.filter(([id])=>index.lessons.some(l=>key(l)===id&&isDone(l))).length;
  const panel=h("section",{class:"board","aria-labelledby":"fluency-h"},
    h("div",{class:"board-head"},h("h2",{id:"fluency-h",text:"Python fluency sprint"}),h("span",{class:"muted",text:`${completed}/${FLUENCY.length} lessons complete`})),
    h("p",{text:"For learners who understand loops and functions but need more practice recalling syntax and selecting tools. Aim for roughly 70% coding and 30% reading: recall first, attempt the exercises, then review hints. Setup and introductory control flow remain available as review."}),
    h("div",{style:"display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px"},
      h("div",{},h("h3",{text:"Recommended order"}),h("ol",{},...steps),
        h("p",{},"Then move directly to ",h("a",{href:"#/lesson/17",text:"NumPy"})," and ",h("a",{href:"#/lesson/19",text:"pandas"}),". No need to finish the software/algorithms track first.")),
      h("div",{},h("h3",{text:"Active recall · before opening a lesson"}),
        h("p",{class:"muted",text:"Try each prompt from memory, then expand it to check. If you needed the answer, close it and retry later."}),
        h("details",{class:"tile",style:"padding:12px 16px; display:block"},h("summary",{style:"cursor:pointer",text:`Open ${RECALL.length} recall drills`}),...recall),
        h("p",{},h("a",{href:"#/reference",text:"Search the function library"})," · ",h("a",{href:"#/mistakes",text:"Review mistakes"})),
        h("p",{class:"muted",text:"Ready for arrays? Independently calculate adjacent changes, summarize P&L, group repeated records, and debug one error. Use the function library after your first attempt."}))));
  return panel;
}


function tradingMilestones(){
  const milestones=[
    ["36","Strategy and backtesting","Use lagged signals, transaction costs and time-ordered evaluation. Compare net P&L and drawdown; don't tune on the test set."],
    ["16","Matching engine","Implement orders, price-time priority, partial fills and cancels. Verify trades against fixed test cases."],
    ["34","Trading bot","Quote in the simulated exchange, update prices, and track fills, positions and P&L."],
    ["35","Risk controls","Test informed flow, adverse selection, inventory limits and a kill switch on unseen simulated scenarios."]
  ];
  return h("section",{class:"board","aria-labelledby":"trading-path-h"},
    h("div",{class:"board-head"},h("h2",{id:"trading-path-h",text:"Trading project milestones"})),
    h("div",{style:"display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px"},
      ...milestones.map(([id,title,desc])=>{
        const lesson=index.lessons.find(l=>key(l)===id);
        return h("a",{class:"tile",href:`#/lesson/${id}`,style:"display:block;padding:16px"},
          h("span",{class:"label",text:lesson&&isDone(lesson)?"Completed":`Lesson ${label(lesson)}`}),
          h("h3",{text:title}),h("p",{class:"muted",text:desc}));
      })),
    h("p",{class:"muted",text:"All projects use historical or simulated data. No live broker connection, real orders or capital required."}));
}

async function renderHome() {
  const avail = studyOrder();
  const done = avail.filter(isDone).length;
  const next = nextLesson();
  const remaining = avail.length - done;

  const nextCard = next
    ? h("a", { class: "tile tile-next", href: `#/lesson/${key(next)}` },
        h("span", { class: "label", text: "Continue learning" }),
        h("span", { class: "next-n", text: `Lesson ${shortN(next)}` }),
        h("span", { class: "next-t", text: next.title }),
        h("span", { class: "next-p", text: phaseLabel(trackPhase(next)) }),
        h("span", { class: "btn primary next-go", text: done ? "Continue lesson →" : "Start lesson →" }))
    : h("div", { class: "tile tile-next" },
        h("span", { class: "label", text: "Active path complete" }),
        h("span", { class: "next-t", text: "Redo the bonus problems and labs you found hardest." }));


  const stats = h("div", { class: "stats" },
    h("a", {class:"tile tile-stat",href:"#/reference"},
      h("span",{class:"label",text:"Function library"}),
      h("span",{class:"big",text:String(referenceEntries.length)}),
      h("span",{class:"sub",text:"Runnable examples and recall cards"})),
    h("div", { class: "tile tile-stat" },
      h("span", { class: "label", text: "Active lessons complete" }),
      h("span", { class: "big" }, String(done), h("small", { text: `/${avail.length}` })),
      h("span", { class: "bar" }, h("span", { style: `width:${(100 * done) / avail.length}%` }))),
    h("div", { class: "tile tile-stat" },
      h("span", { class: "label", text: "Active lessons remaining" }),
      h("span", { class: "big", text: String(remaining) }),
      h("span", { class: "sub", text: "Work at your own pace" })),
    h("a", {class:"tile tile-stat",href:"#/course/green-book"}, h("span",{class:"label",text:"Probability and full mock"}),h("span",{class:"big",text:"Later"}),h("span",{class:"sub",text:"Deferred; Green Book when ready"})),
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

  const reviewPanel = reviewStrip();
  const statN = (n, label) => h("div", { class: "hstat" }, h("b", { text: String(n) }), h("span", { text: label }));
  const quizStat = h("b", { text: "…" });
  const probStat = h("b", { text: "…" });
  const quizBar = h("span", { class: "hbar-fill" });
  const quizText = h("span", { class: "hbar-text", text: "Quiz progress" });
  const hero = h("header", { class: "hero", "data-enter": "" },
    h("div", { class: "hero-chips" }, h("span", { class: "chip-strong", text: "QUANT LAB" }), h("span", { text: "Self-paced course" })),
    h("h1", { class: "hero-title" }, h("span", { class: "thin", text: "Python to " }), h("strong", { text: "Quant Trading" })),
    h("p", { class: "hero-sub", text: "Practice writing trading code, working with market data, simulating execution and controlling risk. Research supports the trading workflow; it is not the main destination." }),
    h("p", { class: "hero-sub" }, "Python fluency → ", h("a", { href: "#/lesson/17", text: "NumPy" }), " → ", h("a", { href: "#/lesson/19", text: "pandas" }), " → backtesting → matching engines → execution and market making. Research electives and probability can wait."),
    h("div", { class: "hero-stats" },
      statN(index.lessons.filter((l) => !l.part).length, "lessons"),
      statN(index.lessons.filter((l) => l.part).length, "supplements"),
      h("div", { class: "hstat" }, probStat, h("span", { text: "problems" })),
      h("div", { class: "hstat" }, quizStat, h("span", { text: "quiz questions" })),
      h("div", { class: "hbar", title: "Quiz questions answered" }, quizText, h("span", { class: "hbar-track" }, quizBar))),
    h("div", { class: "hero-cta" },
      h("a", { class: "btn primary btn-lg", href: next ? `#/lesson/${key(next)}` : "#/practice", text: next ? `${done ? "Continue" : "Start"} Lesson ${label(next)} →` : "Review your hardest labs →" }),
      h("a", { class: "btn btn-lg", href: "#/practice", text: "Practice quiz" }),
      h("a", { class: "btn ghost btn-lg", href: "#/reference", text: "Function library" }),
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
  const reset=h("button",{type:"button",class:"btn ghost",text:"Start fresh · Reset Quant Lab"});
  reset.addEventListener("click",resetQuantProgress);
  const resetPanel=h("div",{class:"quant-reset"},h("p",{class:"muted",text:"Want to restart the active learning path? Reset completion, practice, quiz history and saved Quant Lab code on this browser."}),reset);
  const page = h("div", { class: "home" },
    hero,
    fluencyPanel(),
    tradingMilestones(),
    reviewPanel.el,
    resetPanel,
    h("div", { class: "home-top", "data-enter": "" }, nextCard, stats),
    board,
  );
  main.replaceChildren(page);
  reviewPanel.fill();
  fillBoardMastery(board);


}

// ---------- optional review and study history ----------
function reviewStrip() {
  const due = h("span", { class: "big", text: "…" });
  const dueSub = h("span", { class: "sub", text: "problems you've solved, coming back" });
  const streak = progress.streak();
  const studiedToday = Boolean(progress.activity()[ymd(new Date())]);
  const el = h("section", { class: "today", "aria-label": "Optional review and study history", "data-enter": "" },
    h("a", { class: "tile tile-review", href: "#/review" },
      h("span", { class: "label", text: "Spaced review" }), due, dueSub,
      h("span", { class: "go", text: "Start review →" })),
    h("div", { class: "tile tile-streak" },
      h("span", { class: "label", text: "Study streak" }),
      h("span", { class: "big" }, String(streak), h("small", { text: streak === 1 ? " day" : " days" })),
      h("span", { class: "sub", text: studiedToday ? "Study activity recorded" : streak ? "Your recent study streak" : "Optional progress history" })),
    h("div", { class: "tile tile-heat" },
      h("span", { class: "label", text: "Last 16 weeks" }), heatmap()),
  );
  async function fill() {
    try {
      const n = await dueCount(BASE, activeIndex());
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
    const n = await dueCount(BASE, activeIndex());
    badge.textContent = n ? String(n) : "";
    badge.hidden = !n;
  } catch {}
}

// ---------- lesson extras ----------
function lessonPager(meta) {
  const avail = DEFERRED.has(key(meta)) ? available().filter(l=>DEFERRED.has(key(l))) : studyOrder();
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
  const plan = [...article.querySelectorAll("h2")].find((x) => /plan|outline/i.test(x.textContent));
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
  const chips = [phaseLabel(trackPhase(meta)), meta.part ? `Supplement ${label(meta)}` : `Lesson ${pad(meta.n)}`];
  if (minutes) chips.push(`~${minutes} min · flexible`);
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
  const hash = location.hash;
  syncWorkspace(hash);
  panelWindows.setLessonActive(/^#\/lesson\/\d+[a-z]?$/.test(hash));
  buildNav();
  try {
    if(learningRoute()){
      pySidebar.setContext(null);
      document.title="Learning Lab · Personal Learning Center";
      if(hash.startsWith("#/course/"))renderCourse(main,decodeURIComponent(hash.slice(9)));
      else {const next=nextLesson();renderLearningHome(main,{done:studyOrder().filter(isDone).length,total:studyOrder().length,next:next?`#/lesson/${key(next)}`:null});}
    } else if(hash==="#/quant"){
      document.title="Quant Lab · Learning Lab";pySidebar.setContext(null);await renderHome();
    } else if (hash === "#/reference") {
      document.title = "Function library · Quant Lab";
      pySidebar.setContext(null);
      renderFunctionLibrary(main);
    } else if (hash === "#/practice" || hash === "#/mistakes") {
      document.title = (hash === "#/practice" ? "Practice" : "Mistake log") + " · Quant Lab";
      await renderPractice(main, BASE, activeIndex(), { mistakesOnly: hash === "#/mistakes" });
    } else if (hash === "#/bank") {
      document.title = "Question bank · Quant Lab";
      await renderBank(main, BASE, index);
    } else if (hash === "#/review") {
      document.title = "Review · Quant Lab";
      await renderReview(main, BASE, activeIndex());
    } else if (hash === "#/drills") {
      return location.replace("#/quant");
    } else {
      const m = hash.match(/^#\/lesson\/(\d+[a-z]?)$/);
      const meta = m && index.lessons.find((l) => key(l) === pad(m[1].replace(/[a-z]$/, "")) + m[1].replace(/^\d+/, "") && l.available);
      if (!meta) {
        if (hash !== "#/" && hash !== "") return location.replace("#/");
        document.title = "Quant Lab · Python to Quant";
        pySidebar.setContext(null);
        await renderHome();
      } else {
        document.title = `${label(meta)}. ${meta.title} · Quant Lab`;
        main.replaceChildren(h("p", { class: "muted loading", text: "Loading lesson…" }));
        const ordered = studyOrder();
        const pos=ordered.findIndex(l=>key(l)===key(meta));
        const prior = [...new Set([...['01','02','03','06'], ...ordered.slice(0, Math.max(0,pos)).map(key)])].filter(id=>id!==key(meta));
        await renderLesson(main, { ...meta, key: key(meta), label: label(meta), studyPriorKeys: prior }, BASE);
        const article = main.querySelector("article.lesson");
        if (article) {
          lessonHeader(meta, article);
          article.append(lessonPager(meta));
        }
      }
    }
    window.scrollTo(0, 0);
    main.scrollTop=0;
    main.focus({ preventScroll: true });
  } catch (err) {
    main.replaceChildren(h("pre", { class: "err", text: String(err) }));
  }
}

function resetQuantProgress(){
  if(!confirm("Reset all Quant Lab progress on this browser? This clears lesson completion, passed problems, saved Quant Lab code, quiz and review history. Your other Learning Lab workspaces are not affected. Export progress first if you want a backup."))return;
  try{progress.resetAll();window.location.hash="#/quant";window.location.reload();}
  catch(err){alert("Reset was not saved: "+err.message);}
}
function setupProgressButtons() {
  document.getElementById("export-btn").addEventListener("click", () => {
    const blob = new Blob([progress.exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `quant-lab-progress-${new Date().toISOString().slice(0, 10)}.json`;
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
  panelWindows.init();
  setupProgressButtons();
  index = await (await fetch(`${BASE}content/index.json`, { cache: "no-cache" })).json();
  buildNav();
  progress.onChange(refreshProgress);
  progress.onChange(refreshReviewBadge);
  refreshReviewBadge();
  window.addEventListener("hashchange", route);
  route();
}
main_();
