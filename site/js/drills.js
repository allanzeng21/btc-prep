// Drills page: rows from the repo's drills.csv merged with rows saved in this browser
// (by this form, or by the "Log this drill" panel on each lesson page), plotted with Chart.js.
import { progress, DRILL_COLS } from "./progress.js";

let chartLib = null;
let charts = [];

export function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];
  const head = lines[0].split(",").map((s) => s.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(",").map((s) => s.trim());
    const row = {};
    head.forEach((h, i) => {
      const cell = cells[i];
      row[h] = h === "date" ? cell : cell === "" || cell == null ? null : Number(cell);
    });
    return row;
  });
}

async function loadRepoCsv(base) {
  // Deployed: the workflow copies drills.csv next to index.html.
  // Local (http.server at the repo root, page at /site/): ../drills.csv.
  for (const url of [`${base}drills.csv`, `${base}../drills.csv`]) {
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (r.ok) return parseCsv(await r.text());
    } catch {
      /* try next */
    }
  }
  return [];
}

// Repo rows merged with this device's rows, oldest first (used by the overview).
export async function loadDrillRows(base) {
  const merged = new Map();
  (await loadRepoCsv(base)).forEach((r) => merged.set(r.date, r));
  progress.get().drills.forEach((r) => merged.set(r.date, { ...merged.get(r.date), ...r }));
  return [...merged.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Totals over the rows that recorded how many questions there were. */
export function accuracy(rows, okKey, totalKey) {
  let ok = 0;
  let n = 0;
  for (const r of rows) {
    if (typeof r[totalKey] === "number" && r[totalKey] > 0 && typeof r[okKey] === "number") {
      ok += r[okKey];
      n += r[totalKey];
    }
  }
  return n ? { ok, n, pct: (100 * ok) / n } : null;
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

export async function renderDrills(container, base) {
  const repoRows = await loadRepoCsv(base);
  const form = el("form", { class: "drill-form" });
  const fields = [
    ["date", "Date", "date", today()],
    ["zetamac1", "Zetamac default", "number", ""],
    ["zetamac2", "Zetamac larger", "number", ""],
    ["prob_correct", "Probability correct", "number", ""],
    ["prob_total", "out of", "number", ""],
    ["ci_hits", "CI hits", "number", ""],
    ["ci_total", "out of", "number", ""],
  ];
  for (const [name, label, type, value] of fields) {
    const input = el("input", { name, type, inputmode: type === "number" ? "numeric" : "text", min: "0", required: name === "date" });
    input.value = value;
    form.append(el("label", {}, label, input));
  }
  form.append(el("button", { type: "submit", class: "btn primary" }, "Save session"));

  const csvLine = el("p", { class: "note" });
  const rates = el("p", { class: "note" });
  const table = el("div", { class: "table-wrap" });
  const chartBox = el(
    "div",
    { class: "charts" },
    el("div", { class: "chart" }, el("canvas", { id: "zchart" })),
    el("div", { class: "chart" }, el("canvas", { id: "pchart" })),
  );

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const row = { date: fd.get("date") };
    for (const [name] of fields.slice(1)) {
      const raw = String(fd.get(name) ?? "").trim();
      if (raw !== "") row[name] = Number(raw);
    }
    if (Object.keys(row).length === 1) {
      csvLine.textContent = "Fill in at least one score.";
      return;
    }
    progress.addDrill(row);
    csvLine.replaceChildren("Saved on this device. To add it to drills.csv in the repo, append: ", el("code", { text: progress.drillCsvLine(row) }));
    draw();
  });

  container.replaceChildren(
    el("p", { class: "eyebrow" }, "Mental math · probability · confidence intervals"),
    el("h1", {}, "Drills"),
    el("p", { class: "muted" }, "Each lesson's drill panel saves here. This form is for a session you did away from the site. Rows from drills.csv in the repo are shown alongside sessions saved in this browser."),
    form,
    csvLine,
    rates,
    chartBox,
    table,
  );

  async function draw() {
    const merged = new Map();
    repoRows.forEach((r) => merged.set(r.date, { ...r, source: "repo" }));
    progress.get().drills.forEach((r) => merged.set(r.date, { ...merged.get(r.date), ...r, source: merged.has(r.date) ? "both" : "device" }));
    const rows = [...merged.values()].sort((a, b) => a.date.localeCompare(b.date));

    const ci = accuracy(rows, "ci_hits", "ci_total");
    const prob = accuracy(rows, "prob_correct", "prob_total");
    const math = accuracy(rows, "math_correct", "math_total");
    const bits = [];
    if (ci) bits.push(`Confidence intervals: ${ci.ok} of ${ci.n} contained the true value (${ci.pct.toFixed(0)}%). Aim for 90%: below that your ranges are too narrow, well above it they are too wide.`);
    if (prob) bits.push(`Probability: ${prob.ok} of ${prob.n} correct (${prob.pct.toFixed(0)}%).`);
    if (math) bits.push(`Mental math: ${math.ok} of ${math.n} correct (${math.pct.toFixed(0)}%).`);
    rates.textContent = bits.join(" ") || "Hit rates appear once a lesson's drill panel records how many questions you answered.";

    const head = ["Date", "Z default", "Z larger", "Math", "Prob", "CI", "Source"];
    const cell = (r, okKey, totalKey) => (r[okKey] == null ? "–" : r[totalKey] == null ? String(r[okKey]) : `${r[okKey]}/${r[totalKey]}`);
    const tbl = el("table", {}, el("thead", {}, el("tr", {}, ...head.map((h) => el("th", { text: h })))));
    const tb = el("tbody");
    rows
      .slice()
      .reverse()
      .forEach((r) =>
        tb.append(
          el(
            "tr",
            {},
            ...[r.date, r.zetamac1 ?? "–", r.zetamac2 ?? "–", cell(r, "math_correct", "math_total"), cell(r, "prob_correct", "prob_total"), cell(r, "ci_hits", "ci_total"), r.source].map((v) =>
              el("td", { text: String(v) }),
            ),
          ),
        ),
      );
    tbl.append(tb);
    table.replaceChildren(tbl);

    if (!chartLib) {
      try {
        chartLib = (await import("https://cdn.jsdelivr.net/npm/chart.js@4.6.2/auto/+esm")).default;
      } catch {
        chartBox.replaceChildren(el("p", { class: "muted" }, "Chart library failed to load."));
        return;
      }
    }
    charts.forEach((c) => c.destroy());
    const labels = rows.map((r) => r.date);
    const css = getComputedStyle(document.documentElement);
    chartLib.defaults.color = css.getPropertyValue("--muted").trim() || "#8891a1";
    chartLib.defaults.borderColor = css.getPropertyValue("--line").trim() || "#232a3a";
    chartLib.defaults.font.family = css.getPropertyValue("--mono").trim() || "monospace";
    chartLib.defaults.font.size = 11;
    const opts = (yTitle, extra = {}) => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      scales: { y: { beginAtZero: true, title: { display: true, text: yTitle }, ...extra } },
    });
    const pct = (okKey, totalKey) => rows.map((r) => (r[totalKey] ? (100 * r[okKey]) / r[totalKey] : null));
    charts = [
      new chartLib(container.querySelector("#zchart"), {
        type: "line",
        data: {
          labels,
          datasets: [
            { label: "Zetamac default", data: rows.map((r) => r.zetamac1 ?? null), borderColor: "#5ab9fc", backgroundColor: "#5ab9fc", spanGaps: true },
            { label: "Zetamac larger ranges", data: rows.map((r) => r.zetamac2 ?? null), borderColor: "#4fd1a5", backgroundColor: "#4fd1a5", spanGaps: true },
          ],
        },
        options: opts("Zetamac score"),
      }),
      new chartLib(container.querySelector("#pchart"), {
        type: "line",
        data: {
          labels,
          datasets: [
            { label: "Probability correct (%)", data: pct("prob_correct", "prob_total"), borderColor: "#f5b454", backgroundColor: "#f5b454", spanGaps: true },
            { label: "CI hit rate (%)", data: pct("ci_hits", "ci_total"), borderColor: "#ff8a7a", backgroundColor: "#ff8a7a", spanGaps: true },
            { label: "Mental math correct (%)", data: pct("math_correct", "math_total"), borderColor: "#8891a1", backgroundColor: "#8891a1", spanGaps: true },
          ],
        },
        options: opts("Percent correct", { max: 100 }),
      }),
    ];
  }
  draw();
}

export { DRILL_COLS };
