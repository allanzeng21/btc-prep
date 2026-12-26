// Spaced review (after Execute Program): problems you've already solved come back on a
// growing schedule, so Lesson 3 is still in your hands when Lesson 30 needs it.
import { progress, today, INTERVALS } from "./progress.js";
import { problemCard } from "./lesson.js";
import { loadCatalog, lessonLabel, lessonKey } from "./catalog.js";
import { pySidebar } from "./py-sidebar.js";

const SESSION = 6;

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

// Practice problems only: they're the core skill of each lesson. Bonus problems stay optional.
export async function reviewPool(base, index) {
  const cat = await loadCatalog(base, index);
  const ids = [];
  for (const row of cat.rows) for (const p of row.problems) if ((p.section || "practice") === "practice" && progress.isPassed(p.id)) ids.push(p.id);
  return { cat, ids };
}

export async function dueCount(base, index) {
  const { ids } = await reviewPool(base, index);
  return progress.dueReviews(ids).length;
}

const fmtDay = (ymd) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
};
const daysFrom = (ymd) => {
  const [y, m, d] = ymd.split("-").map(Number);
  const [ty, tm, td] = today().split("-").map(Number);
  return Math.round((new Date(y, m - 1, d) - new Date(ty, tm - 1, td)) / 86400000);
};

export async function renderReview(main, base, index,{isCurrent=()=>true}={}) {
  pySidebar.setContext(null);
  main.replaceChildren(h("p", { class: "muted loading", text: "Loading review…" }));
  const { cat, ids } = await reviewPool(base, index);
  if(!isCurrent())return;
  const due = progress
    .dueReviews(ids)
    .sort((a, b) => progress.reviewOf(a).due.localeCompare(progress.reviewOf(b).due) || ids.indexOf(a) - ids.indexOf(b));

  const levels = [0, 0, 0];
  for (const id of ids) {
    const lv = progress.reviewOf(id).level;
    levels[lv >= 3 ? 2 : lv >= 1 ? 1 : 0] += 1;
  }
  const upcoming = ids.map((id) => progress.reviewOf(id).due).filter((d) => d > today()).sort();

  const page = h("div", { class: "review-page" });
  page.append(
    h("header", { class: "review-head" },
      h("p", { class: "eyebrow", text: "Spaced review" }),
      h("h1", {}, due.length ? `${due.length} problem${due.length === 1 ? "" : "s"} to review` : "You're all caught up"),
      h("p", { class: "lede" },
        "Problems you've solved come back after ",
        h("strong", { text: INTERVALS.slice(0, 5).join(", ") + " days" }),
        ", and so on. Solve one on the first Check, without its hint, and it moves further out. Miss it and it comes back tomorrow. Short sessions keep your coding skills fresh."),
      h("div", { class: "review-stats" },
        stat("Learning", levels[0], "seen once"),
        stat("Young", levels[1], "reviewed 1–2×"),
        stat("Solid", levels[2], "reviewed 3×+"),
        stat("Next due", due.length ? "Now" : upcoming.length ? fmtDay(upcoming[0]) : "–", ids.length ? `${upcoming.filter((d) => daysFrom(d) <= 7).length} more in the next 7 days` : "solve problems to fill this")),
    ),
  );

  if (!ids.length) {
    page.append(h("div", { class: "empty" },
      h("p", { text: "Nothing to review yet. Every practice problem you pass in a lesson joins this queue and comes back tomorrow." }),
      h("a", { class: "btn primary", href: "#/quant" , text: "Go to your next lesson →" })));
    main.replaceChildren(page);
    return;
  }
  if (!due.length) {
    page.append(h("div", { class: "empty" }, h("p", { text: "No reviews due today. Come back tomorrow, or keep going with your next lesson." }), h("a", { class: "btn primary", href: "#/quant", text: "Back to overview →" })));
    main.replaceChildren(page);
    return;
  }

  const session = due.slice(0, SESSION);
  const tally = h("p", { class: "review-tally muted" });
  let done = 0;
  let right = 0;
  const updateTally = () => (tally.textContent = `${done} of ${session.length} checked · ${right} first-try${due.length > SESSION ? ` · ${due.length - SESSION} more after this set` : ""}`);
  updateTally();
  page.append(tally);

  const list = h("div", { class: "problems review-list" });
  session.forEach((id, i) => {
    const { problem, lesson } = cat.byId.get(id);
    const from = h("a", { class: "review-from", href: `#/lesson/${lessonKey(lesson)}`, text: `Lesson ${lessonLabel(lesson)} · ${lesson.title}` });
    const result = h("p", { class: "review-result", hidden: "" });
    const card = problemCard(problem, i + 1, "practice", {}, {
      review: true,
      label: `R${i + 1} · ${problem.title}`,
      onFirstCheck(ok) {
        const r = progress.recordReview(id, ok);
        done += 1;
        if (ok) right += 1;
        updateTally();
        result.hidden = false;
        result.className = "review-result " + (ok ? "ok" : "again");
        result.textContent = ok
          ? `First try. Next review in ${INTERVALS[r.level]} days (${fmtDay(r.due)}).`
          : "Not on the first try, so it comes back tomorrow. Keep going until it passes; that's where the learning happens.";
        if (done === session.length) finish();
      },
    });
    card.querySelector("header").after(from);
    card.append(result);
    list.append(card);
  });
  page.append(list);

  function finish() {
    page.append(h("div", { class: "empty review-done" },
      h("p", { text: `Set done: ${right} of ${session.length} on the first try.` }),
      due.length > SESSION
        ? h("button", { type: "button", class: "btn primary", text: "Next set →" })
        : h("a", { class: "btn primary", href: "#/", text: "Back to overview →" })));
    const next = page.querySelector(".review-done button");
    if (next) next.addEventListener("click", () => renderReview(main, base, index));
  }

  main.replaceChildren(page);
}

function stat(label, value, sub) {
  return h("div", { class: "tile tile-mini" }, h("span", { class: "label", text: label }), h("span", { class: "big", text: String(value) }), h("span", { class: "sub", text: sub }));
}
