// The interactive drill panel: Zetamac scores, checkable drill answers, and one row written
// to the drills log. Content comes from site/content/lessonNN/drill.json (see CONTENT_FORMAT.md).
import { progress } from "./progress.js";

const GROUPS = [
  ["math", "Mental math"],
  ["probability", "Probability"],
  ["ci", "Confidence intervals"],
];
// Only these scale words are accepted: "m" and "b" are left alone because they also mean metres and bytes.
const SCALES = { k: 1e3, thousand: 1e3, million: 1e6, millions: 1e6, bn: 1e9, billion: 1e9, trillion: 1e12 };

/** "1/4", "25%", "$1,680", "340 million" → a number. null when it isn't a number. */
export function parseAnswer(raw, format = "number", unit = "") {
  if (raw == null) return null;
  let s = String(raw)
    .trim()
    .toLowerCase()
    .replace(/[\u2212\u2012\u2013\u2014\u2015]/g, "-")
    .replace(/[$£€,\s]/g, "");
  if (!s) return null;
  if (unit) {
    const u = unit.toLowerCase().replace(/\s/g, "");
    if (s.length > u.length && s.endsWith(u)) s = s.slice(0, -u.length);
  }
  let scale = 1;
  for (const [word, mult] of Object.entries(SCALES)) {
    if (s.length > word.length && s.endsWith(word)) {
      s = s.slice(0, -word.length);
      scale = mult;
      break;
    }
  }
  let percent = false;
  if (s.endsWith("%")) {
    percent = true;
    s = s.slice(0, -1);
  }
  let value;
  const frac = s.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
  if (frac) {
    const den = Number(frac[2]);
    if (!den) return null;
    value = Number(frac[1]) / den;
  } else if (/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e-?\d+)?$/.test(s)) {
    value = Number(s);
  } else {
    return null;
  }
  if (!Number.isFinite(value)) return null;
  // A percent sign means "divide by 100" only when the expected answer is not itself a percentage.
  if (percent && format !== "percent") value /= 100;
  return value * scale;
}

export function tolerance(item) {
  if (typeof item.tol === "number") return item.tol;
  const decimals = (String(item.answer).split(".")[1] || "").length;
  return decimals ? 0.5 * 10 ** -decimals : 0.5;
}

/** null = not answered. Otherwise {ok, value}. */
export function gradeValue(item, raw) {
  const value = parseAnswer(raw, item.format, item.unit);
  if (value === null) return String(raw || "").trim() ? { ok: false, value: null, unreadable: true } : null;
  return { ok: Math.abs(value - item.answer) <= tolerance(item), value };
}

export function gradeInterval(item, lowRaw, highRaw) {
  const low = parseAnswer(lowRaw, "number", item.unit);
  const high = parseAnswer(highRaw, "number", item.unit);
  if (low === null && high === null) return null;
  if (low === null || high === null) return { ok: false, low, high, incomplete: true };
  if (low > high) return { ok: false, low, high, swapped: true };
  return { ok: item.truth >= low && item.truth <= high, low, high };
}

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids) if (k != null) e.append(k);
  return e;
}

function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

const fmtNum = (n) => (Number.isInteger(n) ? String(n) : String(Number(n.toPrecision(12))));
const withUnit = (n, item) => fmtNum(n) + (item.format === "percent" ? "%" : item.unit ? ` ${item.unit}` : "");

/** Renders the panel. `drill` is the parsed drill.json; `nn` is "01".. */
export function renderDrillPanel(drill, nn) {
  const saved = progress.getDrillAnswers(nn);
  const inputs = new Map(); // item id → {value} or {low, high}
  const marks = new Map(); // item id → the <span> showing the verdict
  const panel = el("section", { class: "drill-panel" });
  const head = el(
    "div",
    { class: "drill-panel-head" },
    el("h3", { text: "Log this drill" }),
    el("span", { class: "muted small", text: "Answers and scores stay in this browser." }),
  );
  panel.append(head);

  const field = (name, label, placeholder, value, extra = {}) => {
    const input = el("input", { type: "text", inputmode: "decimal", name, placeholder, "aria-label": label, autocomplete: "off", ...extra });
    if (value != null && value !== "") input.value = value;
    input.addEventListener("input", () => save());
    return input;
  };

  // ---- Zetamac
  const zFields = drill.zetamac?.fields || [];
  if (zFields.length) {
    const row = el("div", { class: "drill-zetamac" });
    for (const f of zFields) {
      const input = field(f.key, f.label, "score", saved.zetamac?.[f.key], { inputmode: "numeric" });
      inputs.set(`z:${f.key}`, { value: input });
      row.append(el("label", {}, f.label, input));
    }
    panel.append(el("div", { class: "drill-group" }, el("h4", { text: "Zetamac" }), row));
  }

  // ---- questions, grouped
  for (const [group, title] of GROUPS) {
    const items = (drill.items || []).filter((i) => i.group === group);
    if (!items.length) continue;
    const list = el("ol", { class: "drill-items" });
    for (const item of items) {
      const li = el("li", { class: "drill-item", "data-id": item.id });
      const mark = el("span", { class: "drill-mark", "aria-live": "polite" });
      marks.set(item.id, mark);
      const prompt = el("span", { class: "drill-prompt" }, el("span", { class: "drill-label", text: item.label }), item.prompt);
      const answerBox = el("span", { class: "drill-answer" });
      const prev = saved.items?.[item.id] || {};
      if (item.kind === "interval") {
        const low = field(`${item.id}-low`, `${item.label} low`, "low", prev.low);
        const high = field(`${item.id}-high`, `${item.label} high`, "high", prev.high);
        inputs.set(item.id, { low, high });
        answerBox.append(low, el("span", { class: "drill-to", text: "to" }), high, item.unit ? el("span", { class: "drill-unit", text: item.unit }) : null);
      } else {
        const input = field(item.id, item.label, item.placeholder || "answer", prev.value);
        inputs.set(item.id, { value: input });
        answerBox.append(input, item.format === "percent" ? el("span", { class: "drill-unit", text: "%" }) : item.unit ? el("span", { class: "drill-unit", text: item.unit }) : null);
      }
      li.append(prompt, answerBox, mark);
      list.append(li);
    }
    const note = group === "ci" ? el("p", { class: "note", text: "A 90% range: you should contain the true value about 9 times in 10." }) : null;
    panel.append(el("div", { class: "drill-group" }, el("h4", { text: title }), note, list));
  }

  const checkBtn = el("button", { type: "button", class: "btn primary", text: "Check answers" });
  const saveBtn = el("button", { type: "button", class: "btn", text: "Save to drills log" });
  const clearBtn = el("button", { type: "button", class: "btn ghost", text: "Clear" });
  const summary = el("p", { class: "summary", "aria-live": "polite" });
  const csvLine = el("p", { class: "note" });
  panel.append(el("div", { class: "bar" }, checkBtn, saveBtn, clearBtn), summary, csvLine);

  function readAll() {
    const zetamac = {};
    for (const f of zFields) zetamac[f.key] = inputs.get(`z:${f.key}`).value.value.trim();
    const items = {};
    for (const item of drill.items || []) {
      const got = inputs.get(item.id);
      items[item.id] = item.kind === "interval" ? { low: got.low.value.trim(), high: got.high.value.trim() } : { value: got.value.value.trim() };
    }
    return { zetamac, items };
  }

  function save(immediate = false) {
    progress.setDrillAnswers(nn, readAll(), immediate);
  }

  function score() {
    const state = readAll();
    const counts = { math: [0, 0], probability: [0, 0], ci: [0, 0] };
    const verdicts = new Map();
    for (const item of drill.items || []) {
      const raw = state.items[item.id];
      const r = item.kind === "interval" ? gradeInterval(item, raw.low, raw.high) : gradeValue(item, raw.value);
      verdicts.set(item.id, r);
      if (!r) continue;
      counts[item.group][1] += 1;
      if (r.ok) counts[item.group][0] += 1;
    }
    return { state, counts, verdicts };
  }

  function showVerdicts({ counts, verdicts }) {
    for (const item of drill.items || []) {
      const mark = marks.get(item.id);
      const r = verdicts.get(item.id);
      mark.className = "drill-mark";
      if (!r) {
        mark.textContent = "";
        continue;
      }
      if (r.unreadable) {
        mark.className = "drill-mark bad";
        mark.textContent = "✗ not a number (try 0.25, 1/4 or 25%)";
      } else if (r.incomplete) {
        mark.className = "drill-mark bad";
        mark.textContent = "✗ give both ends";
      } else if (r.swapped) {
        mark.className = "drill-mark bad";
        mark.textContent = "✗ low is above high";
      } else if (item.kind === "interval") {
        mark.className = `drill-mark ${r.ok ? "ok" : "bad"}`;
        mark.textContent = `${r.ok ? "✓ contains" : "✗ missed"} ${withUnit(item.truth, item)}${item.note ? ` · ${item.note}` : ""}`;
      } else {
        mark.className = `drill-mark ${r.ok ? "ok" : "bad"}`;
        mark.textContent = r.ok ? "✓" : `✗ ${withUnit(item.answer, item)}${item.note ? ` · ${item.note}` : ""}`;
      }
    }
    const parts = [];
    for (const [group, title] of GROUPS) {
      const [ok, n] = counts[group];
      if (n) parts.push(`${title.toLowerCase()} ${ok}/${n}`);
    }
    const answered = GROUPS.reduce((s, [g]) => s + counts[g][1], 0);
    const right = GROUPS.reduce((s, [g]) => s + counts[g][0], 0);
    summary.className = "summary" + (answered ? (right === answered ? " pass" : " fail") : "");
    summary.textContent = answered ? `${parts.join(" · ")}. Working is in the answer key below.` : "Nothing to check yet: type your answers first.";
  }

  checkBtn.addEventListener("click", () => {
    save(true);
    showVerdicts(score());
    csvLine.textContent = "";
  });

  saveBtn.addEventListener("click", () => {
    save(true);
    const result = score();
    const { state, counts } = result;
    showVerdicts(result);
    const row = { date: today() };
    for (const f of zFields) {
      const v = parseAnswer(state.zetamac[f.key]);
      if (v !== null) row[f.key] = v;
    }
    const map = { math: ["math_correct", "math_total"], probability: ["prob_correct", "prob_total"], ci: ["ci_hits", "ci_total"] };
    for (const [group, [okKey, totalKey]] of Object.entries(map)) {
      const [ok, n] = counts[group];
      if (n) {
        row[okKey] = ok;
        row[totalKey] = n;
      }
    }
    if (Object.keys(row).length === 1) {
      summary.className = "summary fail";
      summary.textContent = "Nothing to save yet: enter a Zetamac score or some answers first.";
      return;
    }
    progress.addDrill(row);
    csvLine.replaceChildren(
      `Saved for ${row.date}. `,
      el("a", { href: "#/drills" }, "See the drills log"),
      ". To put it in drills.csv, append: ",
      el("code", { text: progress.drillCsvLine(row) }),
    );
  });

  clearBtn.addEventListener("click", () => {
    if (!confirm("Clear your answers for this lesson's drill?")) return;
    for (const got of inputs.values()) for (const input of Object.values(got)) input.value = "";
    marks.forEach((m) => {
      m.textContent = "";
      m.className = "drill-mark";
    });
    summary.textContent = "";
    csvLine.textContent = "";
    progress.clearDrillAnswers(nn);
  });

  return panel;
}
