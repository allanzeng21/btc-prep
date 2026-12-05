// Owns the Pyodide worker. One worker is reused for every run; if a run takes
// longer than TIMEOUT_MS the worker is terminated and a fresh one is started.
export const TIMEOUT_MS = 5000;

const workerUrl = new URL("./py-worker.js", import.meta.url);
const checkerUrl = new URL("../py/checker.py", import.meta.url).href;

let worker = null;
let ready = null; // Promise resolved when Pyodide has loaded in the current worker
let nextId = 1;
const pending = new Map();
const statusListeners = new Set();
let queue = Promise.resolve(); // one job at a time

export function onStatus(fn) {
  statusListeners.add(fn);
}
function status(state, text) {
  statusListeners.forEach((fn) => fn(state, text));
}

function send(msg) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage({ ...msg, id });
  });
}

function start() {
  worker = new Worker(workerUrl);
  worker.onmessage = (e) => {
    const p = pending.get(e.data.id);
    if (!p) return;
    pending.delete(e.data.id);
    e.data.ok ? p.resolve(e.data.result) : p.reject(new Error(e.data.error));
  };
  worker.onerror = (e) => {
    pending.forEach((p) => p.reject(new Error(e.message || "Python worker crashed")));
    pending.clear();
  };
  status("loading", "Loading Python… (first time takes a few seconds)");
  ready = send({ type: "init", checkerUrl }).then(
    () => status("ready", "Python ready"),
    (err) => {
      status("error", "Python failed to load: " + err.message);
      throw err;
    },
  );
  return ready;
}

function restart() {
  if (worker) worker.terminate();
  pending.forEach((p) => p.reject(new Error("restarted")));
  pending.clear();
  return start();
}

export function warmUp() {
  if (!worker) start();
  return ready;
}

async function job(type, payload) {
  if (!worker) start();
  await ready;
  if (payload.packages && payload.packages.length) {
    status("loading", `Loading ${payload.packages.join(", ")}…`);
    await send({ type: "packages", packages: payload.packages });
    status("ready", "Python ready");
  }
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ timedOut: true }), TIMEOUT_MS);
  });
  const sent = send({ type, ...payload });
  sent.catch(() => {}); // a timed-out job is rejected on restart; nobody waits for it
  const result = await Promise.race([sent, timeout]);
  clearTimeout(timer);
  if (result && result.timedOut) {
    restart();
    return { timedOut: true };
  }
  return result;
}

function enqueue(type, payload) {
  const p = queue.then(() => job(type, payload));
  queue = p.catch(() => {});
  return p;
}

export const runPython = (code, opts = {}) => enqueue("run", { code, files: opts.files, packages: opts.packages });
export const checkPython = (code, tests, opts = {}) =>
  enqueue("check", { code, tests, files: opts.files, packages: opts.packages });
