// Router + sidebar. Routes: #/lesson/NN, #/drills. Anything else opens the
// first lesson that isn't marked complete.
import { renderLesson } from "./lesson.js";
import { renderDrills } from "./drills.js";
import { progress } from "./progress.js";
import { onStatus } from "./runner.js";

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

function buildNav() {
  nav.replaceChildren();
  let phase = null;
  for (const l of index.lessons) {
    if (l.phase !== phase) {
      phase = l.phase;
      const h = document.createElement("li");
      h.className = "phase";
      h.textContent = phase;
      nav.append(h);
    }
    const li = document.createElement("li");
    const label = `${l.n}. ${l.title}`;
    if (l.available) {
      const a = document.createElement("a");
      a.href = `#/lesson/${pad(l.n)}`;
      a.textContent = label;
      a.dataset.n = pad(l.n);
      if (progress.isCompleted(pad(l.n))) a.classList.add("done");
      li.append(a);
    } else {
      const s = document.createElement("span");
      s.className = "future";
      s.textContent = label;
      li.append(s);
    }
    nav.append(li);
  }
  markActive();
  updateMeter();
}

function updateMeter() {
  const avail = index.lessons.filter((l) => l.available);
  const done = avail.filter((l) => progress.isCompleted(pad(l.n))).length;
  document.getElementById("meter-count").textContent = `${done} of ${avail.length}`;
  document.getElementById("meter-fill").style.width = `${avail.length ? (100 * done) / avail.length : 0}%`;
}

function setCountdown() {
  const el = document.getElementById("countdown");
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((Date.UTC(2027, 1, 27) - today) / 86400000);
  el.textContent = days > 0 ? `${days} days to comp` : days === 0 || days === -1 ? "Competition today" : "";
}

// Previous / next links under a lesson.
function lessonPager(n) {
  const avail = index.lessons.filter((l) => l.available);
  const i = avail.findIndex((l) => l.n === n);
  const link = (l, dir) => {
    const a = document.createElement("a");
    a.className = `pager-${dir}`;
    a.href = `#/lesson/${pad(l.n)}`;
    const small = document.createElement("span");
    small.textContent = dir === "prev" ? "← Previous" : "Next →";
    const title = document.createElement("strong");
    title.textContent = `${l.n}. ${l.title}`;
    a.append(small, title);
    return a;
  };
  const nav_ = document.createElement("nav");
  nav_.className = "pager";
  nav_.setAttribute("aria-label", "Lesson navigation");
  if (i > 0) nav_.append(link(avail[i - 1], "prev"));
  if (i >= 0 && i < avail.length - 1) nav_.append(link(avail[i + 1], "next"));
  return nav_;
}

function markActive() {
  const m = location.hash.match(/^#\/lesson\/(\d+)/);
  nav.querySelectorAll("a").forEach((a) => a.classList.toggle("active", Boolean(m) && a.dataset.n === pad(Number(m[1]))));
  document.querySelectorAll(".topnav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === location.hash));
}

async function route() {
  document.body.classList.remove("nav-open");
  markActive();
  const hash = location.hash;
  try {
    if (hash === "#/drills") {
      document.title = "Drills · btc-prep";
      await renderDrills(main, BASE);
    } else {
      const m = hash.match(/^#\/lesson\/(\d+)$/);
      const n = m ? Number(m[1]) : null;
      const meta = index.lessons.find((l) => l.n === n && l.available);
      if (!meta) {
        const avail = index.lessons.filter((l) => l.available);
        const next = avail.find((l) => !progress.isCompleted(pad(l.n))) || avail.at(-1);
        location.replace(`#/lesson/${pad(next.n)}`);
        return;
      }
      document.title = `${meta.n}. ${meta.title} · btc-prep`;
      main.replaceChildren(Object.assign(document.createElement("p"), { className: "muted", textContent: "Loading lesson…" }));
      await renderLesson(main, meta, BASE);
      main.querySelector("article.lesson")?.append(lessonPager(meta.n));
    }
    window.scrollTo(0, 0);
  } catch (err) {
    main.replaceChildren(Object.assign(document.createElement("pre"), { className: "err", textContent: String(err) }));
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
  document.getElementById("menu-btn").addEventListener("click", () => document.body.classList.toggle("nav-open"));
  document.getElementById("scrim").addEventListener("click", () => document.body.classList.remove("nav-open"));
}

async function main_() {
  setupProgressButtons();
  index = await (await fetch(`${BASE}content/index.json`, { cache: "no-cache" })).json();
  buildNav();
  progress.onChange(() => {
    nav.querySelectorAll("a").forEach((a) => a.classList.toggle("done", progress.isCompleted(a.dataset.n)));
    updateMeter();
  });
  setCountdown();
  window.addEventListener("hashchange", route);
  route();
}
main_();
