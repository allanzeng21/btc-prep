// Pyodide runs here, off the main thread. The page talks to it only through
// messages, and kills it with worker.terminate() when code runs too long.
// Classic worker (not a module) so importScripts works in every browser.
const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.29.3/full/";
importScripts(PYODIDE_URL + "pyodide.js");

let pyodide = null;
const loaded = new Set();

async function init(checkerUrl) {
  pyodide = await loadPyodide({ indexURL: PYODIDE_URL });
  const src = await (await fetch(checkerUrl, { cache: "no-cache" })).text();
  pyodide.FS.writeFile("/home/pyodide/checker.py", src);
  pyodide.runPython("import sys; sys.path.insert(0, '/home/pyodide'); import checker");
}

async function ensurePackages(packages) {
  const missing = (packages || []).filter((p) => !loaded.has(p));
  if (!missing.length) return;
  await pyodide.loadPackage(missing);
  missing.forEach((p) => loaded.add(p));
}

function call(fn, msg) {
  const checker = pyodide.pyimport("checker");
  const files = pyodide.toPy(msg.files || {});
  let out;
  if (fn === "run") {
    out = checker.run_code(msg.code, files);
  } else {
    const tests = pyodide.toPy(msg.tests || []);
    out = checker.check_code(msg.code, tests, files);
    tests.destroy();
  }
  files.destroy();
  const js = out.toJs({ dict_converter: Object.fromEntries });
  out.destroy();
  checker.destroy();
  return js;
}

self.onmessage = async (e) => {
  const msg = e.data;
  try {
    if (msg.type === "init") {
      await init(msg.checkerUrl);
      self.postMessage({ id: msg.id, ok: true });
    } else if (msg.type === "packages") {
      await ensurePackages(msg.packages);
      self.postMessage({ id: msg.id, ok: true });
    } else if (msg.type === "run" || msg.type === "check") {
      const result = call(msg.type, msg);
      self.postMessage({ id: msg.id, ok: true, result });
    }
  } catch (err) {
    self.postMessage({ id: msg.id, ok: false, error: String(err && err.message ? err.message : err) });
  }
};
