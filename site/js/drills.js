// Drills page: form → localStorage, plus rows from the repo's drills.csv, plotted with Chart.js.
import { progress } from "./progress.js";

const COLS = ["date", "zetamac1", "zetamac2", "prob_correct", "ci_hits"];
let chartLib = null;
let charts = [];

export function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];
  const head = lines[0].split(",").map((s) => s.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(",").map((s) => s.trim());
    const row = {};
    head.forEach((h, i) => (row[h] = h === "date" ? cells[i] : cells[i] === "" || cells[i] == null ? null : Number(cells[i])));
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
  progress.get().drills.forEach((r) => merged.set(r.date, r));
  return [...merged.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else e.setAttribute(k, v);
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
    ["zetamac1", "Zetamac round 1", "number", ""],
    ["zetamac2", "Zetamac round 2", "number", ""],
    ["prob_correct", "Probability correct", "number", ""],
    ["ci_hits", "CI hits", "number", ""],
  ];
  for (const [name, label, type, value] of fields) {
    const input = el("input", { name, type, required: "", inputmode: type === "number" ? "numeric" : "text", min: "0" });
    input.value = value;
    form.append(el("label", {}, label, input));
  }
  form.append(el("button", { type: "submit", class: "btn primary" }, "Save session"));

  const csvLine = el("p", { class: "note" });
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
    for (const c of COLS.slice(1)) row[c] = Number(fd.get(c));
    progress.addDrill(row);
    csvLine.replaceChildren("Saved on this device. To add it to drills.csv in the repo, append: ", el("code", {}, COLS.map((c) => row[c]).join(",")));
    draw();
  });

  container.replaceChildren(
    el("p", { class: "eyebrow" }, "Mental math · probability · confidence intervals"), el("h1", {}, "Drills"),
    el("p", { class: "muted" }, "Log each session's scores. Rows from drills.csv in the repo are shown together with sessions saved on this device."),
    form,
    csvLine,
    chartBox,
    table,
  );

  async function draw() {
    const merged = new Map();
    repoRows.forEach((r) => merged.set(r.date, { ...r, source: "repo" }));
    progress.get().drills.forEach((r) => merged.set(r.date, { ...r, source: merged.has(r.date) ? "both" : "device" }));
    const rows = [...merged.values()].sort((a, b) => a.date.localeCompare(b.date));

    const tbl = el("table", {}, el("thead", {}, el("tr", {}, ...["Date", "Z1", "Z2", "Prob", "CI", "Source"].map((h) => el("th", {}, h)))));
    const tb = el("tbody");
    rows.slice().reverse().forEach((r) => tb.append(el("tr", {}, ...[r.date, r.zetamac1, r.zetamac2, r.prob_correct, r.ci_hits, r.source].map((v) => el("td", {}, v == null ? "–" : String(v))))));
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
    const opts = (yTitle) => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      scales: { y: { beginAtZero: true, title: { display: true, text: yTitle } } },
    });
    charts = [
      new chartLib(container.querySelector("#zchart"), {
        type: "line",
        data: {
          labels,
          datasets: [
            { label: "Zetamac round 1", data: rows.map((r) => r.zetamac1), borderColor: "#5ab9fc", backgroundColor: "#5ab9fc" },
            { label: "Zetamac round 2", data: rows.map((r) => r.zetamac2), borderColor: "#4fd1a5", backgroundColor: "#4fd1a5" },
          ],
        },
        options: opts("Zetamac score"),
      }),
      new chartLib(container.querySelector("#pchart"), {
        type: "line",
        data: {
          labels,
          datasets: [
            { label: "Probability correct", data: rows.map((r) => r.prob_correct), borderColor: "#f5b454", backgroundColor: "#f5b454" },
            { label: "CI hits", data: rows.map((r) => r.ci_hits), borderColor: "#ff8a7a", backgroundColor: "#ff8a7a" },
          ],
        },
        options: opts("Count"),
      }),
    ];
  }
  draw();
}
