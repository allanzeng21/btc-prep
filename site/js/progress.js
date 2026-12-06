// Everything the learner does is saved in localStorage under one key.
// Shape: { version, passed: {problemId: iso}, completed: {"04": iso},
//          code: {problemId: text}, drills: [row], drillAnswers: {"04": {zetamac, items}} }
// A drill row is {date, ...DRILL_COLS}; columns a session didn't use are simply absent.
const KEY = "btcprep:v1";

// Column order of drills.csv. date first; the rest were added as the drill panel grew.
export const DRILL_COLS = ["date", "zetamac1", "zetamac2", "prob_correct", "ci_hits", "prob_total", "ci_total", "math_correct", "math_total"];

function empty() {
  return { version: 1, passed: {}, completed: {}, code: {}, drills: [], drillAnswers: {} };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    return { ...empty(), ...JSON.parse(raw) };
  } catch {
    return empty();
  }
}

let state = load();
const listeners = new Set();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (err) {
    console.error("Could not save progress", err);
  }
  listeners.forEach((fn) => fn(state));
}

export const progress = {
  get: () => state,
  onChange: (fn) => listeners.add(fn),
  isPassed: (id) => Boolean(state.passed[id]),
  markPassed(id) {
    if (!state.passed[id]) {
      state.passed[id] = new Date().toISOString();
      save();
    }
  },
  isCompleted: (nn) => Boolean(state.completed[nn]),
  setCompleted(nn, done) {
    if (done) state.completed[nn] = new Date().toISOString();
    else delete state.completed[nn];
    save();
  },
  getCode: (id) => state.code[id],
  _codeTimers: {},
  setCode(id, text) {
    clearTimeout(this._codeTimers[id]);
    this._codeTimers[id] = setTimeout(() => {
      state.code[id] = text;
      save();
    }, 400);
  },
  clearCode(id) {
    clearTimeout(this._codeTimers[id]);
    delete state.code[id];
    save();
  },
  addDrill(row) {
    const old = state.drills.find((r) => r.date === row.date);
    state.drills = state.drills.filter((r) => r.date !== row.date);
    // Two drills on one day (a lesson plus a manual entry) merge; the newer value wins per column.
    state.drills.push({ ...old, ...row });
    state.drills.sort((a, b) => a.date.localeCompare(b.date));
    save();
  },
  removeDrill(date) {
    state.drills = state.drills.filter((r) => r.date !== date);
    save();
  },
  drillCsvLine: (row) => DRILL_COLS.map((c) => (row[c] == null ? "" : row[c])).join(","),
  getDrillAnswers: (nn) => state.drillAnswers[nn] || { zetamac: {}, items: {} },
  _drillTimers: {},
  setDrillAnswers(nn, data, immediate = false) {
    clearTimeout(this._drillTimers[nn]);
    if (immediate) {
      state.drillAnswers[nn] = data;
      save();
      return;
    }
    this._drillTimers[nn] = setTimeout(() => {
      state.drillAnswers[nn] = data;
      save();
    }, 400);
  },
  clearDrillAnswers(nn) {
    clearTimeout(this._drillTimers[nn]);
    delete state.drillAnswers[nn];
    save();
  },
  exportJson() {
    return JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2);
  },
  importJson(text) {
    const data = JSON.parse(text);
    if (typeof data !== "object" || data === null || data.version !== 1) {
      throw new Error("This file isn't a btc-prep progress export (version 1).");
    }
    for (const k of ["passed", "completed", "code"]) {
      if (typeof data[k] !== "object" || data[k] === null || Array.isArray(data[k])) {
        throw new Error(`Export is missing "${k}".`);
      }
    }
    if (!Array.isArray(data.drills)) throw new Error('Export is missing "drills".');
    const answers = data.drillAnswers; // added later; older exports don't have it
    state = {
      ...empty(),
      passed: data.passed,
      completed: data.completed,
      code: data.code,
      drills: data.drills,
      drillAnswers: typeof answers === "object" && answers !== null && !Array.isArray(answers) ? answers : {},
    };
    save();
  },
};
