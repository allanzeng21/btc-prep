// Persistent right-sidebar Python editor powered by CodeMirror 6 + Pyodide.
// Replaces VS Code for worked examples, concept snippets, labs, and scratchpad work.
import { createEditor } from "./editor.js";
import { runPython, warmUp } from "./runner.js";
import { progress } from "./progress.js";

const OPEN_KEY = "btcprep:editor-open";
const WIDTH_KEY = "btcprep:editor-width";
const DEFAULT_WIDTH = 440;
const MIN_WIDTH = 310;

const PACKAGE_MAP = {
  numpy: "numpy",
  pandas: "pandas",
  scipy: "scipy",
  sympy: "sympy",
  matplotlib: "matplotlib",
  sklearn: "scikit-learn",
};

function detectPackages(code) {
  const pkgs = new Set();
  const re = /(?:^|\n)\s*(?:import|from)\s+(numpy|pandas|scipy|sympy|matplotlib|sklearn)\b/g;
  let m;
  while ((m = re.exec(code)) !== null) {
    pkgs.add(PACKAGE_MAP[m[1]]);
  }
  return [...pkgs];
}

export function cleanPycon(text) {
  const out = [];
  for (const line of text.split("\n")) {
    if (line.startsWith(">>> ")) out.push(line.slice(4));
    else if (line === ">>>") out.push("");
    else if (line.startsWith("... ")) out.push(line.slice(4));
    else if (line === "...") out.push("");
  }
  return out.length ? out.join("\n").trimEnd() + "\n" : text.trimEnd() + "\n";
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

function renderRunOutput(r) {
  if (r.timedOut) {
    return [
      el(
        "p",
        { class: "err-friendly" },
        "Stopped after 5 seconds. That usually means an infinite loop: check that your while condition can become False (or that a break is reached). Python was restarted; your code is still here.",
      ),
    ];
  }
  const nodes = [];
  if (r.stdout) nodes.push(el("pre", { class: "stdout" }, r.stdout));
  if (r.error) {
    if (r.friendly) nodes.push(el("p", { class: "err-friendly" }, r.friendly));
    nodes.push(el("pre", { class: "err" }, r.error));
  }
  if (!nodes.length) nodes.push(el("p", { class: "muted" }, "(no output)"));
  return nodes;
}

let aside = null;
let toggleBtn = null;
let tabsEl = null;
let filenameEl = null;
let editorHost = null;
let outputEl = null;
let runBtn = null;
let starterBtn = null;
let clearBtn = null;
let downloadBtn = null;
let clearOutBtn = null;
let closeBtn = null;
let resizeHandle = null;

let editor = null;
let editorPromise = null;
let suppressChange = false;
let isOpen = false;
let enabled = false;
let tabs = [];
let activeTabId = "scratch";

function currentTab() {
  return tabs.find((t) => t.id === activeTabId) || tabs[0];
}

function clampWidth(w) {
  const max = Math.max(MIN_WIDTH, Math.min(760, Math.floor(window.innerWidth * 0.6)));
  return Math.max(MIN_WIDTH, Math.min(max, Math.round(w)));
}

function applyWidth(w) {
  const clamped = clampWidth(w);
  document.documentElement.style.setProperty("--editor-width", `${clamped}px`);
  return clamped;
}

function initWidth() {
  try {
    const saved = Number(localStorage.getItem(WIDTH_KEY));
    applyWidth(Number.isFinite(saved) && saved >= MIN_WIDTH ? saved : DEFAULT_WIDTH);
  } catch {
    applyWidth(DEFAULT_WIDTH);
  }
}

function setUserPrefOpen(open) {
  try {
    localStorage.setItem(OPEN_KEY, open ? "1" : "0");
  } catch {
    // ignore storage failures
  }
}

function getUserPrefOpen() {
  try {
    return localStorage.getItem(OPEN_KEY);
  } catch {
    return null;
  }
}

function ensureEditor() {
  if (editor) return Promise.resolve(editor);
  if (editorPromise) return editorPromise;
  const tab = currentTab();
  const initial = tab ? (progress.getCode(tab.storageKey) ?? tab.defaultCode) : "";
  editorPromise = createEditor(
    editorHost,
    initial,
    (text) => {
      if (suppressChange) return;
      const t = currentTab();
      if (t) progress.setCode(t.storageKey, text);
    },
    doRun,
  ).then((ed) => {
    editor = ed;
    return ed;
  });
  return editorPromise;
}

function setEditorValue(text) {
  if (!editor) return;
  suppressChange = true;
  editor.setValue(text);
  suppressChange = false;
}

async function doRun() {
  const ed = await ensureEditor();
  if (!ed) return;
  runBtn.disabled = true;
  warmUp();
  outputEl.replaceChildren(el("p", { class: "muted" }, "Running…"));
  try {
    const code = ed.getValue();
    const packages = detectPackages(code);
    const r = await runPython(code, { packages });
    outputEl.replaceChildren(...renderRunOutput(r));
  } catch (err) {
    outputEl.replaceChildren(el("pre", { class: "err" }, String(err.message || err)));
  }
  runBtn.disabled = false;
}

function renderTabs() {
  tabsEl.replaceChildren();
  for (const t of tabs) {
    const active = t.id === activeTabId;
    const btn = el(
      "button",
      {
        type: "button",
        role: "tab",
        class: "py-tab" + (active ? " active" : ""),
        "aria-selected": String(active),
      },
      t.label,
    );
    btn.addEventListener("click", () => selectTab(t.id));
    tabsEl.append(btn);
  }
}

function syncTabMeta() {
  const tab = currentTab();
  if (!tab) return;
  filenameEl.textContent = tab.filename;
  if (tab.starter) {
    starterBtn.hidden = false;
    starterBtn.textContent = tab.starterLabel || "Load starter";
  } else {
    starterBtn.hidden = true;
  }
}

async function selectTab(tabId, { focus = false } = {}) {
  const found = tabs.find((t) => t.id === tabId) || tabs[0];
  if (!found) return;
  activeTabId = found.id;
  renderTabs();
  syncTabMeta();
  const code = progress.getCode(found.storageKey) ?? found.defaultCode;
  if (editor) {
    setEditorValue(code);
    if (focus) editor.focus();
  } else if (isOpen) {
    const ed = await ensureEditor();
    setEditorValue(code);
    if (focus) ed.focus();
  }
}

function open({ remember = false, focus = false } = {}) {
  if (!aside || !enabled) return;
  if (window.innerWidth <= 1100) {
    document.body.classList.remove("nav-open");
    const menuBtn = document.getElementById("menu-btn");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  }
  isOpen = true;
  aside.hidden = false;
  document.body.classList.add("editor-open");
  toggleBtn.setAttribute("aria-expanded", "true");
  toggleBtn.classList.add("active");
  if (remember) setUserPrefOpen(true);
  warmUp();
  ensureEditor().then((ed) => {
    const tab = currentTab();
    if (tab) setEditorValue(progress.getCode(tab.storageKey) ?? tab.defaultCode);
    if (focus) ed.focus();
  });
}

function close({ remember = false } = {}) {
  if (!aside) return;
  isOpen = false;
  aside.hidden = true;
  document.body.classList.remove("editor-open");
  toggleBtn.setAttribute("aria-expanded", "false");
  toggleBtn.classList.remove("active");
  if (remember) setUserPrefOpen(false);
}

function toggle() {
  if (!enabled) return;
  if (isOpen) close({ remember: true });
  else open({ remember: true, focus: true });
}

function buildTabs(ctx) {
  if (!ctx) {
    return [
      {
        id: "scratch",
        label: "Scratchpad",
        filename: "scratch.py",
        storageKey: "scratch-global",
        starter: "",
        defaultCode: "# Python scratchpad — press Cmd/Ctrl+Enter to run\n",
      },
    ];
  }
  const nn = ctx.nn;
  const list = [];
  if (ctx.worked) {
    list.push({
      id: "worked",
      label: "Worked",
      filename: ctx.worked.filename || `lessons/lesson${nn}/worked.py`,
      storageKey: `worked-${nn}`,
      starter: ctx.worked.code || "",
      starterLabel: "Load example",
      defaultCode: "# Type the worked example here and press Run\n",
    });
  }
  if (ctx.lab) {
    list.push({
      id: "lab",
      label: "Lab",
      filename: ctx.lab.filename || `lessons/lesson${nn}/lab.py`,
      storageKey: `lab-${nn}`,
      starter: ctx.lab.code || "",
      starterLabel: "Reset starter",
      defaultCode: ctx.lab.code || "# Write your lab solution here and press Run\n",
    });
  }
  list.push({
    id: "scratch",
    label: "Scratch",
    filename: `lesson${nn}_scratch.py`,
    storageKey: `scratch-${nn}`,
    starter: "",
    defaultCode: `# Lesson ${Number(nn.replace(/[a-z]$/, ""))}${nn.replace(/^\d+/, "").toUpperCase()} scratchpad\n`,
  });
  return list;
}

function setEnabled(value) {
  enabled=Boolean(value);
  if(!enabled) close({remember:false});
}
function setContext(ctx) {
  if(ctx&&!enabled)return;
  tabs = buildTabs(ctx);
  activeTabId = tabs[0].id;
  renderTabs();
  syncTabMeta();
  outputEl.replaceChildren();

  if (ctx) {
    const pref = getUserPrefOpen();
    const shouldAutoOpen = window.innerWidth >= 1200 && pref !== "0";
    if (shouldAutoOpen && !isOpen) {
      open({ remember: false, focus: false });
    } else if (isOpen && editor) {
      const tab = currentTab();
      setEditorValue(progress.getCode(tab.storageKey) ?? tab.defaultCode);
    }
  } else if (isOpen) {
    if (getUserPrefOpen() !== "1") {
      close({ remember: false });
    } else if (editor) {
      const tab = currentTab();
      setEditorValue(progress.getCode(tab.storageKey) ?? tab.defaultCode);
    }
  }
}

async function openTab(tabId, { focus = true } = {}) {
  if(!enabled)return;
  const target = tabs.find((t) => t.id === tabId) || tabs.at(-1);
  if (!target) return;
  activeTabId = target.id;
  renderTabs();
  syncTabMeta();
  if (!isOpen) open({ remember: false, focus: false });
  const ed = await ensureEditor();
  const saved = progress.getCode(target.storageKey);
  setEditorValue(saved ?? target.defaultCode);
  if (focus) ed.focus();
}

async function loadSnippet(rawCode, { tabId = "scratch", isPycon = false, force = false } = {}) {
  if(!enabled)return;
  const code = isPycon ? cleanPycon(rawCode) : rawCode.trimEnd() + "\n";
  const target = tabs.find((t) => t.id === tabId) || tabs.at(-1);
  if (!target) return;

  activeTabId = target.id;
  renderTabs();
  syncTabMeta();
  if (!isOpen) open({ remember: false, focus: false });
  const ed = await ensureEditor();

  const existing = (progress.getCode(target.storageKey) ?? target.defaultCode).trim();
  const isUnedited = !existing || existing === target.defaultCode.trim() || existing === (target.starter || "").trim();
  if (!force && !isUnedited && existing !== code.trim()) {
    if (!confirm(`Replace your current code in the ${target.label} tab?`)) {
      setEditorValue(progress.getCode(target.storageKey) ?? target.defaultCode);
      ed.focus();
      return;
    }
  }
  setEditorValue(code);
  progress.setCode(target.storageKey, code);
  ed.focus();
}

function setupResize() {
  let dragging = false;
  let startX = 0;
  let startWidth = DEFAULT_WIDTH;

  resizeHandle.addEventListener("pointerdown", (e) => {
    if (window.innerWidth <= 1100) return;
    dragging = true;
    startX = e.clientX;
    startWidth = aside.getBoundingClientRect().width;
    document.body.classList.add("py-resizing");
    resizeHandle.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  resizeHandle.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    applyWidth(startWidth + (startX - e.clientX));
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    document.body.classList.remove("py-resizing");
    try {
      localStorage.setItem(WIDTH_KEY, String(Math.round(aside.getBoundingClientRect().width)));
    } catch {
      // ignore
    }
  };
  resizeHandle.addEventListener("pointerup", endDrag);
  resizeHandle.addEventListener("pointercancel", endDrag);
}

function init() {
  aside = document.getElementById("py-sidebar");
  toggleBtn = document.getElementById("editor-toggle");
  tabsEl = document.getElementById("py-tabs");
  filenameEl = document.getElementById("py-filename");
  editorHost = document.getElementById("py-editor-host");
  outputEl = document.getElementById("py-output");
  runBtn = document.getElementById("py-run");
  starterBtn = document.getElementById("py-load-starter");
  clearBtn = document.getElementById("py-clear");
  downloadBtn = document.getElementById("py-download");
  clearOutBtn = document.getElementById("py-clear-out");
  closeBtn = document.getElementById("py-close");
  resizeHandle = document.getElementById("py-resize");

  initWidth();
  setupResize();

  toggleBtn.addEventListener("click", toggle);
  closeBtn.addEventListener("click", () => close({ remember: true }));
  runBtn.addEventListener("click", doRun);
  clearOutBtn.addEventListener("click", () => outputEl.replaceChildren());

  starterBtn.addEventListener("click", async () => {
    const tab = currentTab();
    if (!tab || !tab.starter) return;
    const ed = await ensureEditor();
    const curVal = ed.getValue().trim();
    const isUnedited = !curVal || curVal === tab.defaultCode.trim() || curVal === tab.starter.trim();
    if (!isUnedited && !confirm(`Replace your code in ${tab.label} with the starter code?`)) return;
    setEditorValue(tab.starter);
    progress.setCode(tab.storageKey, tab.starter);
    ed.focus();
  });

  clearBtn.addEventListener("click", async () => {
    const tab = currentTab();
    if (!tab) return;
    const ed = await ensureEditor();
    const blank = tab.id === "lab" ? "" : tab.defaultCode;
    if (ed.getValue().trim() && ed.getValue().trim() !== blank.trim()) {
      if (!confirm(`Clear your code in ${tab.label}?`)) return;
    }
    setEditorValue(blank);
    progress.clearCode(tab.storageKey);
    outputEl.replaceChildren();
    ed.focus();
  });

  downloadBtn.addEventListener("click", async () => {
    const tab = currentTab();
    if (!tab) return;
    const ed = await ensureEditor();
    const baseName = tab.filename.split("/").pop() || "script.py";
    const blob = new Blob([ed.getValue()], { type: "text/x-python;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = baseName;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  window.addEventListener("keydown", (e) => {
    if (enabled && e.ctrlKey && e.key === "`") {
      e.preventDefault();
      toggle();
    }
  });

  setContext(null);
}

export const pySidebar = {
  init,
  setEnabled,
  open,
  close,
  toggle,
  setContext,
  openTab,
  loadSnippet,
  isOpen: () => isOpen,
};
