// Renders site/content/lessonNN/lesson.md (with ::: directives) and problems.json.
// Directive grammar is defined in site/CONTENT_FORMAT.md; parseDirectives below
// mirrors tools/validate_content.py.
import { marked } from "https://cdn.jsdelivr.net/npm/marked@18.4.0/+esm";
import DOMPurify from "https://cdn.jsdelivr.net/npm/dompurify@3.5.1/+esm";
import hljs from "https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/es/core.min.js";
import pythonLang from "https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/es/languages/python.min.js";
import bashLang from "https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/es/languages/bash.min.js";
import { createEditor } from "./editor.js";
import { runPython, checkPython, warmUp } from "./runner.js";
import { progress } from "./progress.js";
import { diagnose, tutorBrief } from "./debug-coach.js";
import { lessonGuides } from "./guidance.js";
import { lessonScrollMetrics, scrollLessonTo } from "./panel-windows.js";
import { pySidebar } from "./py-sidebar.js";
import { lessonReference } from "./reference.js";

hljs.registerLanguage("python", pythonLang);
hljs.registerLanguage("bash", bashLang);
hljs.registerLanguage("pycon", pythonLang);

const OPEN = /^:::(reveal|hint|lab|placeholder)(?:\s+(.*))?$/;
const PROBLEMS = /^:::problems\s+(practice|bonus)\s*$/;
const DRILL = /^:::drill\s*$/;
const FENCE = /^(```|~~~)/;

// Turns the markdown text into a tree of {type, arg, children} and {type:"md", text}.
export function parseDirectives(text) {
  const root = { type: "root", children: [] };
  const stack = [root];
  let buf = [];
  let inFence = false;
  const flush = () => {
    if (buf.length) stack.at(-1).children.push({ type: "md", text: buf.join("\n") });
    buf = [];
  };
  for (const line of text.split("\n")) {
    if (FENCE.test(line.trim())) inFence = !inFence;
    if (inFence) {
      buf.push(line);
      continue;
    }
    const t = line.trim();
    let m;
    if ((m = t.match(PROBLEMS))) {
      flush();
      stack.at(-1).children.push({ type: "problems", arg: m[1] });
    } else if (DRILL.test(t)) {
      flush();
      stack.at(-1).children.push({ type: "drill" });
    } else if ((m = t.match(OPEN))) {
      flush();
      const node = { type: m[1], arg: (m[2] || "").trim(), children: [] };
      stack.at(-1).children.push(node);
      stack.push(node);
    } else if (t === ":::" && stack.length > 1) {
      flush();
      stack.pop();
    } else {
      buf.push(line);
    }
  }
  flush();
  return root;
}

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const k of kids) if (k != null) e.append(k);
  return e;
}

export function renderMarkdown(text) {
  const div = el("div", { class: "md" });
  div.innerHTML = DOMPurify.sanitize(marked.parse(text));
  div.querySelectorAll("pre code").forEach((code) => {
    const lang = (code.className.match(/language-(\w+)/) || [])[1];
    if (lang && hljs.getLanguage(lang)) hljs.highlightElement(code);
    const pre = code.parentElement;
    const wrap = el("div", { class: "codeblock" });
    pre.replaceWith(wrap);
    const actions = el("div", { class: "code-actions" });
    if (lang === "python" || lang === "pycon") {
      const tryBtn = el("button", { class: "copy try-code", type: "button", "aria-label": "Run in Python sidebar" }, "Try");
      tryBtn.addEventListener("click", () => {
        const inLab = Boolean(wrap.closest(".lab"));
        const inWorked = Boolean(wrap.dataset.worked === "1");
        const tabId = inLab ? "lab" : inWorked ? "worked" : "scratch";
        pySidebar.loadSnippet(code.textContent, { tabId, isPycon: lang === "pycon" });
      });
      actions.append(tryBtn);
    }
    actions.append(copyButton(() => code.textContent));
    wrap.append(pre, actions);
  });
  // Asides (after Josh Comeau's courses): recurring paragraph openers become styled callouts.
  div.querySelectorAll("p > strong:first-child").forEach((strong) => {
    const t = strong.textContent.trim();
    const kind = /^Common mistakes/i.test(t) ? "warn" : /^Comes back later/i.test(t) ? "info" : /^Goal:?$/i.test(t) ? "goal" : /^(The trading trick|The pattern you'll use most|Why)/i.test(t) ? "key" : null;
    if (kind && strong.parentElement.firstChild === strong) strong.parentElement.classList.add("callout", `callout-${kind}`);
  });
  div.querySelectorAll("a[href^='http']").forEach((a) => {
    a.target = "_blank";
    a.rel = "noopener";
  });
  return div;
}

function copyButton(getText, label = "Copy") {
  const b = el("button", { class: "copy", type: "button", "aria-label": label }, label);
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(getText());
      b.textContent = "Copied";
    } catch {
      b.textContent = "Select & copy manually";
    }
    setTimeout(() => (b.textContent = label), 1500);
  });
  return b;
}

function revealBlock(label, bodyNodes) {
  const body = el("div", { class: "reveal-body", hidden: "" }, ...bodyNodes);
  const btn = el("button", { class: "reveal-btn", type: "button", "aria-expanded": "false" }, `Reveal: ${label}`);
  btn.addEventListener("click", () => {
    const open = body.hidden;
    body.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = `${open ? "Hide" : "Reveal"}: ${label}`;
  });
  return el("div", { class: "reveal" }, btn, body);
}

function hintGroup(hints, onShow) {
  const wrap = el("div", { class: "hints" });
  const shown = el("div", { class: "hint-list" });
  let i = 0;
  const btn = el("button", { class: "reveal-btn", type: "button" });
  const label = () => (btn.textContent = hints.length === 1 ? "Show hint" : `Show hint ${i + 1} of ${hints.length}`);
  label();
  btn.addEventListener("click", () => {
    const h = el("div", { class: "hint" }, el("strong", {}, `Hint ${i + 1}`), ...hints[i]);
    shown.append(h);
    onShow && onShow();
    i += 1;
    if (i >= hints.length) btn.remove();
    else label();
  });
  wrap.append(shown, btn);
  return wrap;
}

function renderNodes(children, ctx) {
  const out = [];
  for (let k = 0; k < children.length; k++) {
    const node = children[k];
    if (node.type === "md") {
      if (node.text.trim()) out.push(renderMarkdown(node.text));
    } else if (node.type === "hint") {
      // group consecutive hints (blank markdown between them doesn't break the group)
      const group = [renderNodes(node.children, ctx)];
      while (k + 1 < children.length) {
        const nx = children[k + 1];
        if (nx.type === "md" && !nx.text.trim()) k++;
        else if (nx.type === "hint") {
          group.push(renderNodes(nx.children, ctx));
          k++;
        } else break;
      }
      out.push(hintGroup(group));
    } else if (node.type === "reveal") {
      out.push(revealBlock(node.arg || "answer", renderNodes(node.children, ctx)));
    } else if (node.type === "placeholder") {
      out.push(el("div", { class: "placeholder" }, el("strong", {}, "Missing content"), ...renderNodes(node.children, ctx)));
    } else if (node.type === "lab") {
      out.push(labCard(node.arg, renderNodes(node.children, ctx)));
    } else if (node.type === "problems") {
      const list = ctx.problems.filter((p) => (p.section || "practice") === node.arg);
      const box = el("div", { class: "problems" });
      list.forEach((p, idx) => box.append(problemCard(p, idx + 1, node.arg, ctx)));
      out.push(box);
    }
  }
  return out;
}

function labCard(path, body) {
  const cmd = `uv run python ${path}`;
  const openBtn = el("button", { type: "button", class: "btn primary lab-open-btn" }, "Open Lab in Editor");
  openBtn.addEventListener("click", () => pySidebar.openTab("lab", { focus: true }));
  const head = el(
    "div",
    { class: "lab-head" },
    el(
      "div",
      { class: "lab-head-row" },
      el("div", {}, el("span", { class: "lab-label" }, "Lab · Browser Editor or VS Code"), " · ", el("code", {}, path)),
      openBtn,
    ),
    el("div", { class: "lab-cmd" }, el("code", {}, cmd), " ", copyButton(() => cmd, "Copy command")),
  );
  return el("section", { class: "lab", "data-lab-path": path }, head, ...body);
}

// mode.review: a spaced-review attempt. Starts from the starter code, saves nothing, and
// reports the first Check (and whether a hint was used) through mode.onFirstCheck(ok).
export function problemCard(p, number, section, ctx = {}, mode = {}) {
  const passed = () => mode.noMarkPassed ? Boolean(progress.codingOf(p.id)?.lastPassed) : progress.isPassed(p.id);
  const badge = el("span", { class: "badge" });
  const setBadge = () => {
    badge.textContent = passed() ? "✓ Passed" : "Not passed yet";
    badge.className = "badge" + (passed() ? " ok" : "");
  };
  setBadge();
  const prefix = section === "bonus" ? "B" : "P";
  const heading = mode.label || `${prefix}${number} · ${p.title}`;
  const card = el(
    "article",
    { class: "problem" + (mode.review ? " review-card" : ""), id: mode.review ? `review-${p.id}` : p.id },
    el("header", {}, el("h3", {}, heading), mode.review ? null : badge),
    renderMarkdown(p.spec),
  );
  if (p.packages && p.packages.length) card.append(el("p", { class: "note" }, `Uses: ${p.packages.join(", ")} (loads on first run)`));
  if (p.files && Object.keys(p.files).length) {
    card.append(el("p", { class: "note" }, `Files available to your code: ${Object.keys(p.files).join(", ")}`));
  }

  const editorHost = el("div", { class: "editor" });
  const output = el("div", { class: "output", "aria-live": "polite" });
  const runBtn = el("button", { type: "button", class: "btn" }, "Run");
  const checkBtn = el("button", { type: "button", class: "btn primary" }, "Check");
  const resetBtn = el("button", { type: "button", class: "btn ghost" }, "Reset");
  const bar = el("div", { class: "bar" }, runBtn, checkBtn, resetBtn, el("span", { class: "kbd" }, "⌘/Ctrl+Enter runs"));
  card.append(editorHost, bar, output);
  let hintUsed = false;
  let checkedOnce = false;
  // Hints build from a concrete test to the problem-specific hint to a trace checklist.
  const guide = lessonGuides[ctx.nn || p.id.match(/^l(\d\d[a-z]?)-/)?.[1]];
  const publicCase = !p.hide_expected && p.tests.find(t=>!t.hide_expected && t.call && t.expected!=null);
  const plan = [
    el("p", {}, "Before writing code, say what the function receives and what it must return. Is the result a number, list, dictionary, or other shape?"),
    publicCase ? el("div",{class:"guide-case"},el("code",{},publicCase.call),el("span",{}," → "),el("code",{},String(publicCase.expected))) : el("p",{},"Use a small input from the problem spec; predict its result yourself first."),
    guide ? el("p",{},guide[1][0]) : null
  ].filter(Boolean);
  const syntax = p.hint ? [renderMarkdown(p.hint)] : [el("p",{},"Use the worked example and function library to identify the closest operation. Write the loop or array operation for one small input first.")];
  const trace = [el("p",{},"Trace one iteration or one row at a time. Check intermediate values and types with print(), then verify return placement and the final result's structure."),
    guide ? el("p",{},guide[1][2]) : null,
    el("a",{href:"#/reference",target:"_blank",rel:"noopener"},"Open the function library in a new tab")].filter(Boolean);
  card.append(el("div",{class:"guide-problem"},el("strong",{},"Need a hand?"),el("p",{class:"muted"}, "Reveal one step at a time. Try again after each hint."),hintGroup([plan,syntax,trace], () => (hintUsed=true))));

  let editor = null;
  let inFlight=false;
  const busy = (on) => {inFlight=on;[runBtn,checkBtn,resetBtn].forEach(b=>b.disabled=on||!editor);};
  busy(false);
  const opts = { files: p.files, packages: p.packages };

  async function doRun() {
    if(!editor||inFlight)return;
    const submitted=editor.getValue();
    busy(true);
    output.replaceChildren(el("p", { class: "muted" }, "Running…"));
    try {
      const r = await runPython(submitted, opts);
      output.replaceChildren(...renderRun(r));
      if(r.error||r.timedOut)output.append(debugPanel(p,submitted,r));
    } catch (err) {
      output.replaceChildren(el("pre", { class: "err" }, String(err.message || err)));
    }
    busy(false);
  }
  async function doCheck() {
    if(!editor||inFlight)return;
    const submitted=editor.getValue();
    busy(true);
    output.replaceChildren(el("p", { class: "muted" }, "Checking…"));
    try {
      const r = await checkPython(submitted, p.tests, opts);
      output.replaceChildren(...renderCheck(r, p));
      if (!mode.review || mode.track) progress.recordCoding(p.id,{passed:Boolean(r.passed),category:diagnose(r).key,firstCheck:!checkedOnce,hintUsed});
      if(!r.passed)output.append(debugPanel(p,submitted,r));
      if (!checkedOnce) {
        checkedOnce = true;
        mode.onFirstCheck && mode.onFirstCheck(r.passed && !hintUsed);
      }
      if (r.passed) {
        if(!mode.noMarkPassed)progress.markPassed(p.id);
        setBadge();
        ctx.onPass && ctx.onPass();
        mode.onPass && mode.onPass();
      }
    } catch (err) {
      output.replaceChildren(el("pre", { class: "err" }, String(err.message || err)));
    }
    busy(false);
  }
  runBtn.addEventListener("click", doRun);
  checkBtn.addEventListener("click", doCheck);
  resetBtn.addEventListener("click", () => {
    if (editor&&!inFlight&&confirm("Replace your code with the starter code?")) {
      editor.setValue(p.starter);
      if (!mode.review) progress.clearCode(p.id);
    }
  });
  const initial = mode.review ? p.starter : progress.getCode(p.id) ?? p.starter;
  const onEdit = mode.review ? () => {} : (t) => progress.setCode(p.id, t);
  createEditor(editorHost, initial, onEdit, doRun).then(ed=>{editor=ed;busy(false);}).catch(err=>{output.replaceChildren(el("p",{class:"err"}, "Editor failed to load: "+String(err.message||err)));});
  return card;
}

function debugPanel(problem,code,result){
  const d=diagnose(result), brief=tutorBrief(problem,code,result);
  return el("div",{class:"guide-debug"},el("strong",{},"Debugging coach · "+d.title),el("p",{},d.tip),
    el("details",{},el("summary",{},"Tutor brief for Claude or ChatGPT"),el("pre",{style:"white-space:pre-wrap;overflow-wrap:anywhere"},brief),copyButton(()=>brief,"Copy tutor brief")));
}
function timedOutNodes() {
  return [
    el("p", { class: "err-friendly" }, "Stopped after 5 seconds. That usually means an infinite loop: check that your while condition can become False (or that a break is reached). Python will restart on the next run; your code is still here."),
  ];
}

function renderRun(r) {
  if (r.timedOut) return timedOutNodes();
  const nodes = [];
  if (r.stdout) nodes.push(el("pre", { class: "stdout" }, r.stdout));
  if (r.error) {
    if (r.friendly) nodes.push(el("p", { class: "err-friendly" }, r.friendly));
    nodes.push(el("pre", { class: "err" }, r.error));
  }
  if (!nodes.length) nodes.push(el("p", { class: "muted" }, "(no output)"));
  return nodes;
}

function renderCheck(r, p) {
  if (r.timedOut) return timedOutNodes();
  const nodes = [];
  const n = r.results.length;
  const ok = r.results.filter((x) => x.passed).length;
  nodes.push(el("p", { class: r.passed ? "summary pass" : "summary fail" }, r.passed ? (n === 1 ? "The test passed." : `All ${n} tests passed.`) : `${ok} of ${n} ${n === 1 ? "test" : "tests"} passed.`));
  if (r.error) {
    if (r.friendly) nodes.push(el("p", { class: "err-friendly" }, r.friendly));
    nodes.push(el("pre", { class: "err" }, r.error));
  }
  const list = el("ul", { class: "tests" });
  for (const t of r.results) {
    const li = el("li", { class: t.passed ? "pass" : "fail" }, el("span", { class: "mark" }, t.passed ? "✓" : "✗"), el("code", {}, t.name));
    if (!t.passed) {
      const hide = t.hide_expected || p.hide_expected;
      const dl = el("dl");
      if (!hide && t.expected != null) dl.append(el("dt", {}, "expected"), el("dd", {}, el("pre", {}, String(t.expected))));
      if (t.actual != null) dl.append(el("dt", {}, "got"), el("dd", {}, el("pre", {}, String(t.actual))));
      li.append(dl);
      if (t.message) li.append(el("p", { class: "err-friendly" }, t.message));
    }
    list.append(li);
  }
  nodes.push(list);
  if (r.stdout) nodes.push(el("details", {}, el("summary", {}, "Your program's output"), el("pre", { class: "stdout" }, r.stdout)));
  return nodes;
}

function extractSidebarContext(article, nn) {
  let worked = null;
  const h2 = [...article.querySelectorAll("h2")].find((h) => h.textContent.trim() === "Worked example");
  if (h2) {
    const sectionNodes = [];
    let cur = h2.nextElementSibling;
    while (cur && cur.tagName !== "H2") {
      sectionNodes.push(cur);
      cur = cur.nextElementSibling;
    }
    let firstPy = null;
    let filename = `lessons/lesson${nn}/worked.py`;
    for (const n of sectionNodes) {
      if (n.matches(".codeblock")) n.dataset.worked = "1";
      n.querySelectorAll(".codeblock").forEach((cb) => (cb.dataset.worked = "1"));
      if (!firstPy) {
        firstPy = n.querySelector("pre code.language-python") || (n.matches("pre code.language-python") ? n : null);
      }
      const pathCode = [...n.querySelectorAll(":not(pre) > code")].find((c) => /\.py$/.test(c.textContent.trim()));
      if (pathCode) filename = pathCode.textContent.trim();
    }
    if (firstPy) {
      worked = { code: firstPy.textContent.trimEnd() + "\n", filename };
    }
  }

  let lab = null;
  const labEl = article.querySelector("section.lab");
  if (labEl) {
    const labPy = labEl.querySelector("pre code.language-python");
    lab = {
      code: labPy ? labPy.textContent.trimEnd() + "\n" : "",
      filename: labEl.dataset.labPath || `lessons/lesson${nn}/lab.py`,
    };
  }

  return { nn, worked, lab };
}


function guidedLesson(nn){
  const guide=lessonGuides[nn];
  const steps=guide?.[1] || ["State the input and expected output in your own words.","Trace a tiny example by hand before implementing it.","Run an example, inspect intermediate values, then attempt the practice problems."];
  const box=el("section",{class:"guided-lesson","aria-label":"Guided lesson introduction"},
    el("p",{class:"guide-label"},"LEARN WITH GUIDANCE"),
    el("h3",{},guide?.[0] || "Work through the lesson in three steps"),
    el("ol",{class:"guide-steps"},...steps.map(step=>el("li",{},step))));
  if(guide){
    const code=guide[2], output=guide[3];
    const demo=el("div",{class:"guide-demo"},
      el("p",{},"Read the example, predict the output, then run it. This is a smaller illustration, not the answer to a practice problem."),
      renderMarkdown("\x60\x60\x60python\n"+code+"\n\x60\x60\x60"),
      revealBlock("Example output",[el("pre",{},output)]),
      el("p",{},guide[4]),revealBlock("Explain why",[el("p",{},guide[5])]));
    const details=el("details",{class:"guide-details"},el("summary",{},"Walk through a small example"),demo);
    box.append(details);
  }
  box.append(el("p",{class:"guide-footer"},"After the worked example, use the recall cards. Each coding problem has three layers of hints if you get stuck."));
  return box;
}

// Preserve original lesson files, but omit scheduled warm-ups from the study view.
export function withoutWarmups(md){
  return md.replace(/^## Drill[ \t]*\r?\n[\s\S]*?(?=^## |$(?![\s\S]))/gm,"")
    .replace(/^\|\s*Drill\s*\|[^\n]*\n/gm,"")
    .replace(/^:::reveal[ \t]+Drill answers[^\n]*\n[\s\S]*?^:::[ \t]*$/gmi,"");
}
export async function renderLesson(container, meta, base, isCurrent=()=>true) {
  const nn = meta.key || String(meta.n).padStart(2, "0");
  const [md, probs] = await Promise.all([
    fetch(`${base}content/lesson${nn}/lesson.md`, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(`lesson${nn}/lesson.md not found`);
      return r.text();
    }),
    fetch(`${base}content/lesson${nn}/problems.json`, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : { problems: [] })),

  ]);
  if(!isCurrent())return;
  const problems = probs.problems || [];
  const ctx = { problems, nn, onPass: () => updateFooter() };
  const tree = parseDirectives(withoutWarmups(md));
  const article = el("article", { class: "lesson" }, ...renderNodes(tree.children, ctx));

  const status = el("p", { class: "muted" });
  const toggle = el("button", { type: "button", class: "btn primary" });
  function updateFooter() {
    const practice = problems.filter((p) => (p.section || "practice") === "practice");
    const done = practice.filter((p) => progress.isPassed(p.id)).length;
    status.textContent = `Practice problems passed: ${done} of ${practice.length}. Labs can be run in the Python sidebar or VS Code.`;
    toggle.textContent = progress.isCompleted(nn) ? "✓ Lesson complete (undo)" : "Mark lesson complete";
  }
  toggle.addEventListener("click", () => {
    progress.setCompleted(nn, !progress.isCompleted(nn));
    updateFooter();
  });
  updateFooter();
  article.append(el("footer", { class: "lesson-foot" }, status, toggle));
  const conceptHeading = [...article.querySelectorAll("h2")].find(h=>h.textContent.trim()==="Concept");
  if(conceptHeading) conceptHeading.before(guidedLesson(nn));
  const practiceHeading = [...article.querySelectorAll("h2")].find(h=>h.textContent.trim()==="Practice problems");
  if(practiceHeading) practiceHeading.before(lessonReference(nn, meta.studyPriorKeys||[]));
  const rail = sectionRail(article, problems);
  for (const heading of article.querySelectorAll("h2")) {
    if (heading.textContent.trim() === "Today's plan") heading.textContent = "Lesson outline";
  }
  container.replaceChildren(rail.nav, article);
  rail.watch();
  const prevOnPass = ctx.onPass;
  ctx.onPass = () => {
    prevOnPass();
    rail.refresh();
  };
  resumeChip(container, nn);
  pySidebar.setContext(extractSidebarContext(article, nn));
  warmUp();
}

// ---------- section rail: a sticky map of the lesson with scroll-spy ----------
const RAIL_LABELS = {
  "Today's plan": "Outline", Concept: "Concept", "Worked example": "Example",
  "Practice problems": "Practice", Lab: "Lab", "Check yourself": "Check", "Optional bonus": "Bonus", "Answer key": "Answers",
};
function sectionRail(article, problems) {
  const h2s = [...article.querySelectorAll("h2")];
  const nav = el("nav", { class: "section-rail", "aria-label": "Lesson sections" });
  const links = [];
  const practice = problems.filter((p) => (p.section || "practice") === "practice");
  for (const h of h2s) {
    const name = h.textContent.trim();
    h.id = h.id || "s-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const a = el("a", { href: "#", "data-target": h.id }, RAIL_LABELS[name] || name);
    a.addEventListener("click", (e) => {
      e.preventDefault(); // keep the hash route; just scroll
      h.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    if (name === "Practice problems" && practice.length) {
      a.append(el("span", { class: "rail-count" }));
      a.dataset.practice = "1";
    }
    links.push(a);
    nav.append(a);
  }
  const refresh = () => {
    const done = practice.filter((p) => progress.isPassed(p.id)).length;
    const a = links.find((x) => x.dataset.practice);
    if (a) {
      a.querySelector(".rail-count").textContent = ` ${done}/${practice.length}`;
      a.classList.toggle("rail-done", done === practice.length);
    }
  };
  refresh();
  let raf = 0;
  const spy = () => {
    raf = 0;
    if (!nav.isConnected) {window.removeEventListener("scroll", onScroll);document.getElementById("main")?.removeEventListener("scroll",onScroll);window.removeEventListener("resize",onScroll);return;}
    const metrics=lessonScrollMetrics();
    const line = metrics.top + metrics.viewport * 0.3;
    let cur = h2s[0];
    for (const h of h2s) if (h.getBoundingClientRect().top < line) cur = h;
    links.forEach((a) => a.classList.toggle("active", a.dataset.target === cur?.id));
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(spy);
  };
  const watch = () => {
    window.addEventListener("scroll", onScroll, { passive: true });
    document.getElementById("main")?.addEventListener("scroll",onScroll,{passive:true});
    window.addEventListener("resize",onScroll);
    spy();
  };
  return { nav, watch, refresh };
}

// ---------- resume where you left off ----------
let scrollTimer = null;
let scrollKey = null;
function recordLessonScroll(){
  if(!scrollKey)return;
  clearTimeout(scrollTimer);
  const key=scrollKey;
  scrollTimer=setTimeout(()=>{
    if(scrollKey===key)progress.setScroll(key,lessonScrollMetrics().y);
  },500);
}
window.addEventListener("scroll",recordLessonScroll,{passive:true});
document.getElementById("main")?.addEventListener("scroll",recordLessonScroll,{passive:true});
window.addEventListener("hashchange", () => (scrollKey = null));
function resumeChip(container, nn) {
  const y = progress.getScroll(nn);
  // Don't record the jump to the top that a fresh render does.
  setTimeout(() => (scrollKey = nn), 800);
  if (y < 600) return;
  const metrics=lessonScrollMetrics();
  const pct = Math.min(99, Math.round((100 * y) / Math.max(1, metrics.total - metrics.viewport)));
  const chip = el("button", { type: "button", class: "resume-chip" }, `↓ Resume where you left off (${pct}%)`);
  chip.addEventListener("click", () => {
    scrollLessonTo(y,"smooth");
    chip.remove();
  });
  container.append(chip);
  setTimeout(() => chip.classList.add("fade"), 9000);
  setTimeout(() => chip.remove(), 10000);
}
