"""Validate site/content against site/CONTENT_FORMAT.md.

Usage (from the repo root):
    uv run python site/tools/validate_content.py                 # everything
    uv run python site/tools/validate_content.py 7 8             # only lessons 7 and 8 (supplements: 4a)
    uv run python site/tools/validate_content.py --solutions DIR # also require DIR/lessonNN/<id>.py to pass

Every problem's tests are run against its starter code; each test must FAIL
there (unless the test sets "passes_on_stub": true), so a test that always
passes is caught. Exit status is 1 if any error was found.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
CONTENT = SITE / "content"
CHECKER_DIR = SITE / "py"
TOTAL_LESSONS = 40
TIMEOUT_S = 20

H2_ORDER = [
    "Today's plan",
    "Drill",
    "Concept",
    "Worked example",
    "Practice problems",
    "Lab",
    "Check yourself",
    "Optional bonus",
    "Answer key",
]
DIRECTIVES = {"reveal", "hint", "lab", "placeholder"}
ALLOWED_PACKAGES = {"numpy", "pandas", "scipy"}
PROBLEM_KEYS = {"id", "title", "section", "spec", "starter", "tests", "hint", "packages", "files", "hide_expected"}
REQUIRED_PROBLEM_KEYS = {"id", "title", "section", "spec", "starter", "tests"}
TEST_KEYS = {"name", "call", "expected", "raises", "stdout", "tol", "hide_expected", "passes_on_stub"}
DRILL_TOP_KEYS = {"lesson", "zetamac", "items"}
DRILL_GROUPS = {"math", "probability", "ci"}
DRILL_KINDS = {"value", "interval"}
DRILL_FORMATS = {"number", "probability", "percent"}
DRILL_VALUE_KEYS = {"id", "label", "group", "kind", "prompt", "answer", "format", "tol", "unit", "note", "placeholder"}
DRILL_INTERVAL_KEYS = {"id", "label", "group", "kind", "prompt", "truth", "unit", "note"}
ZETAMAC_KEYS = {"zetamac1", "zetamac2"}
ID_RE = re.compile(r"^l(\d\d[a-z]?)-[a-z0-9]+(?:-[a-z0-9]+)*$")
LAB_PATH_RE = re.compile(r"^lessons/lesson(\d\d[a-z]?)/[a-z0-9_]+\.py$")
FENCE_RE = re.compile(r"^(```|~~~)")
OPEN_RE = re.compile(r"^:::([a-z]+)(?:\s+(.*))?$")
PROBLEMS_RE = re.compile(r"^:::problems\s+(\S+)\s*$")
DRILL_RE = re.compile(r"^:::drill\s*$")


def lesson_key(meta) -> str:
    """Folder key: "04" for core lesson 4, "04a" for supplement 4A."""
    n = meta.get("n")
    return (f"{n:02d}" if isinstance(n, int) else "??") + meta.get("part", "")


def lesson_label(nn: str):
    """What "lesson" holds in JSON and the title shows: 4 for core, "4A" for a supplement."""
    if nn[-1].isalpha():
        return f"{int(nn[:-1])}{nn[-1].upper()}"
    return int(nn)


class Report:
    def __init__(self):
        self.errors: list[str] = []
        self.warnings: list[str] = []
        self.notes: list[str] = []

    def err(self, where, msg):
        self.errors.append(f"{where}: {msg}")

    def warn(self, where, msg):
        self.warnings.append(f"{where}: {msg}")


# ------------------------------------------------------------------ quiz.json
QUIZ_KINDS = {"predict", "error", "concept"}
QUIZ_KEYS = {"id", "kind", "prompt", "code", "options", "answer", "explain"}
QUIZ_ID_RE = re.compile(r"^q(\d\d[a-z]?)-\d\d$")


def _norm_option(text: str) -> str:
    """`[1, 2]` -> [1, 2];  `8`, then `None` -> 8\nNone;  nothing -> ''."""
    t = text.strip()
    if t == "nothing":
        return ""
    return t.replace("`, then `", "\n").strip("`")


def run_snippet(code: str) -> tuple[str, str | None]:
    """Run a quiz snippet in a fresh interpreter. Returns (stdout, exception class name or None)."""
    wrapper = (
        "import sys, io\n_buf = io.StringIO()\n_old = sys.stdout\nsys.stdout = _buf\n_err = None\n"
        "try:\n    exec(compile(sys.stdin.read(), '<quiz>', 'exec'), {'__name__': '__main__'})\n"
        "except BaseException as e:\n    _err = type(e).__name__\n"
        "sys.stdout = _old\nimport json\nprint(json.dumps([_buf.getvalue(), _err]))\n"
    )
    with tempfile.TemporaryDirectory() as tmp:
        proc = subprocess.run([sys.executable, "-I", "-c", wrapper], input=code, capture_output=True, text=True, timeout=TIMEOUT_S, cwd=tmp)
    out, err = json.loads(proc.stdout.strip().splitlines()[-1])
    return out, err


def check_quiz(nn: str, data, rep: Report, seen: set, run: bool):
    where = f"lesson{nn}/quiz.json"
    if not isinstance(data, dict) or set(data) != {"lesson", "questions"} or not isinstance(data["questions"], list):
        rep.err(where, 'top level must be {"lesson": N, "questions": [...]}')
        return 0
    if data["lesson"] != lesson_label(nn):
        rep.err(where, f'"lesson" must be {lesson_label(nn)!r}')
    for k, q in enumerate(data["questions"]):
        w = f"{where} #{k + 1}"
        if not isinstance(q, dict) or not ({"id", "kind", "prompt", "options", "answer", "explain"} <= set(q) <= QUIZ_KEYS):
            rep.err(w, f"keys must be {sorted(QUIZ_KEYS)} (code optional)")
            continue
        m = QUIZ_ID_RE.match(q["id"])
        if not m or m.group(1) != nn:
            rep.err(w, f"id must look like q{nn}-01, got {q['id']!r}")
        if q["id"] in seen:
            rep.err(w, f"duplicate id {q['id']}")
        seen.add(q["id"])
        w = f"{where} [{q['id']}]"
        if q["kind"] not in QUIZ_KINDS:
            rep.err(w, f"kind must be one of {sorted(QUIZ_KINDS)}")
        opts = q["options"]
        if not isinstance(opts, list) or not 2 <= len(opts) <= 5 or len(set(opts)) != len(opts):
            rep.err(w, "options must be 2-5 distinct strings")
            continue
        if not isinstance(q["answer"], int) or not 0 <= q["answer"] < len(opts):
            rep.err(w, "answer must be the index of the correct option")
            continue
        if q["kind"] in ("predict", "error") and not q.get("code"):
            rep.err(w, f"a {q['kind']} question needs code")
            continue
        if not run or q["kind"] == "concept":
            continue
        out, exc = run_snippet(q["code"])
        if q["kind"] == "error":
            actual = exc or "(no error)"
            if _norm_option(opts[q["answer"]]) != actual:
                rep.err(w, f"code raises {actual}, but the marked answer is {opts[q['answer']]!r}")
        else:
            if exc:
                rep.err(w, f"code raised {exc}; a predict question must run cleanly")
                continue
            actual = out.strip()
            if _norm_option(opts[q["answer"]]) != actual:
                rep.err(w, f"code prints {actual!r}, but the marked answer is {opts[q['answer']]!r}")
            for i, o in enumerate(opts):
                if i != q["answer"] and _norm_option(o) == actual:
                    rep.err(w, f"option {i} also matches the real output")
    return len(data["questions"])


# ---------------------------------------------------------------- running code
def run_check(code: str, tests: list, files: dict | None, packages: list) -> dict:
    """Run checker.check_code in a fresh subprocess with a timeout."""
    payload = json.dumps({"code": code, "tests": tests, "files": files or {}})
    with tempfile.TemporaryDirectory() as tmp:
        try:
            proc = subprocess.run(
                [sys.executable, "-I", __file__, "--_child", str(CHECKER_DIR)],
                input=payload,
                capture_output=True,
                text=True,
                timeout=TIMEOUT_S,
                cwd=tmp,
            )
        except subprocess.TimeoutExpired:
            return {"timeout": True}
    if proc.returncode != 0:
        return {"crash": proc.stderr[-2000:]}
    return json.loads(proc.stdout)


def _child(checker_dir: str):
    sys.path.insert(0, checker_dir)
    import checker  # noqa: PLC0415

    data = json.loads(sys.stdin.read())
    out = checker.check_code(data["code"], data["tests"], data["files"])
    sys.stdout = sys.__stdout__
    print(json.dumps(out, default=repr))


# ------------------------------------------------------------- lesson.md rules
def check_lesson_md(nn: str, text: str, meta: dict, problems: list, has_drill_file: bool, rep: Report):
    where = f"lesson{nn}/lesson.md"
    lines = text.split("\n")
    first = lines[0].strip() if lines else ""
    want_title = f"# Lesson {lesson_label(nn)} · {meta['title']}"
    if first != want_title:
        rep.err(where, f"first line must be exactly {want_title!r}, found {first!r}")

    in_fence = False
    stack: list[tuple[str, int]] = []
    h2s: list[tuple[str, int]] = []
    problem_markers: list[str] = []
    drill_markers: list[int] = []
    labs: list[str] = []
    placeholders = 0
    answer_key_line = None
    answer_key_outside: list[int] = []
    reveal_in_answer_key = 0
    fence_open_line = 0

    for i, raw in enumerate(lines, start=1):
        line = raw.strip()
        if FENCE_RE.match(line):
            in_fence = not in_fence
            fence_open_line = i
            if answer_key_line and not stack:
                answer_key_outside.append(i)
            continue
        if in_fence:
            continue
        if raw.startswith("## "):
            if stack:
                rep.err(where, f"line {i}: heading inside an open :::{stack[-1][0]} block (opened line {stack[-1][1]})")
            h2s.append((raw[3:].strip(), i))
            if raw[3:].strip() == "Answer key":
                answer_key_line = i
            continue
        if raw.startswith("# ") and i != 1:
            rep.err(where, f"line {i}: only line 1 may be a level-1 heading")
        m = PROBLEMS_RE.match(line)
        if m:
            if m.group(1) not in ("practice", "bonus"):
                rep.err(where, f"line {i}: :::problems takes 'practice' or 'bonus', not {m.group(1)!r}")
            if stack:
                rep.err(where, f"line {i}: :::problems may not be inside a block")
            problem_markers.append(m.group(1))
            continue
        if DRILL_RE.match(line):
            if stack:
                rep.err(where, f"line {i}: :::drill may not be inside a block")
            drill_markers.append(i)
            continue
        if line == ":::":
            if not stack:
                rep.err(where, f"line {i}: closing ::: with no open block")
            else:
                stack.pop()
            continue
        m = OPEN_RE.match(line)
        if m and line.startswith(":::"):
            kind, arg = m.group(1), (m.group(2) or "").strip()
            if kind not in DIRECTIVES:
                rep.err(where, f"line {i}: unknown directive :::{kind}")
                continue
            if kind == "lab":
                labs.append(arg)
                lm = LAB_PATH_RE.match(arg)
                if not lm or lm.group(1) != nn:
                    rep.err(where, f"line {i}: :::lab needs a path like lessons/lesson{nn}/name.py, got {arg!r}")
                if stack:
                    rep.err(where, f"line {i}: :::lab may not be nested")
            elif kind == "reveal" and not arg:
                rep.err(where, f"line {i}: :::reveal needs a button label, e.g. ':::reveal Drill answers'")
            elif kind in ("hint", "placeholder") and arg:
                rep.err(where, f"line {i}: :::{kind} takes no argument")
            if kind in ("reveal", "hint", "placeholder") and stack and stack[-1][0] != "lab":
                rep.err(where, f"line {i}: :::{kind} may only be nested inside :::lab")
            if kind == "placeholder":
                placeholders += 1
            if kind == "reveal" and answer_key_line and not stack:
                reveal_in_answer_key += 1
            stack.append((kind, i))
            continue
        if line.startswith(":::"):
            rep.err(where, f"line {i}: malformed directive {line!r}")
            continue
        if answer_key_line and not stack and line:
            answer_key_outside.append(i)

    if in_fence:
        rep.err(where, f"code fence opened on line {fence_open_line} is never closed")
    for kind, ln in stack:
        rep.err(where, f":::{kind} opened on line {ln} is never closed")

    names = [h for h, _ in h2s]
    if names != H2_ORDER:
        rep.err(where, f"level-2 headings must be exactly {H2_ORDER} in order; found {names}")
    if problem_markers.count("practice") != 1:
        rep.err(where, "needs exactly one ':::problems practice' line (under ## Practice problems)")
    has_bonus = any(p.get("section") == "bonus" for p in problems)
    if problem_markers.count("bonus") > 1 or (has_bonus and problem_markers.count("bonus") != 1):
        rep.err(where, "bonus problems exist, so exactly one ':::problems bonus' line is required")
    if not has_bonus and "bonus" in problem_markers:
        rep.err(where, "':::problems bonus' is present but problems.json has no bonus problems")
    if not labs:
        rep.err(where, "needs at least one :::lab block under ## Lab")
    if answer_key_line is None:
        pass
    else:
        if reveal_in_answer_key == 0:
            rep.err(where, "## Answer key must contain :::reveal blocks")
        if answer_key_outside:
            rep.err(where, f"everything under ## Answer key must be inside :::reveal blocks (stray lines: {answer_key_outside[:5]})")
    # sections must appear under the right heading
    sec_of_line = {}
    for idx, (h, ln) in enumerate(h2s):
        end = h2s[idx + 1][1] if idx + 1 < len(h2s) else len(lines) + 1
        sec_of_line[h] = (ln, end)
    if len(drill_markers) > 1:
        rep.err(where, f"at most one ':::drill' line is allowed (found {len(drill_markers)})")
    if has_drill_file and not drill_markers:
        rep.err(where, "drill.json exists, so a ':::drill' line is required under ## Drill")
    if not has_drill_file and drill_markers:
        rep.err(where, "':::drill' is present but drill.json does not exist")
    if drill_markers and "Drill" in sec_of_line:
        a, b = sec_of_line["Drill"]
        for ln in drill_markers:
            if not (a < ln < b):
                rep.err(where, f"line {ln}: ':::drill' must be under ## Drill")
    if "Practice problems" in sec_of_line:
        a, b = sec_of_line["Practice problems"]
        if not any(PROBLEMS_RE.match(l.strip()) and "practice" in l for l in lines[a:b - 1]):
            rep.err(where, "':::problems practice' must be under ## Practice problems")
    if "Lab" in sec_of_line:
        a, b = sec_of_line["Lab"]
        if not any(l.strip().startswith(":::lab ") for l in lines[a:b - 1]):
            rep.err(where, ":::lab must be under ## Lab")
    if placeholders:
        rep.warn(where, f"{placeholders} :::placeholder block(s) (content still missing)")
    return placeholders


# ------------------------------------------------------------- drill.json rules
def _is_num(v) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def check_drill(nn: str, data, rep: Report, seen_drill_ids: set):
    where = f"lesson{nn}/drill.json"
    if not isinstance(data, dict) or not ({"lesson", "items"} <= set(data) <= DRILL_TOP_KEYS):
        rep.err(where, 'top level must have "lesson", "items", and optional "zetamac"')
        return
    if data["lesson"] != lesson_label(nn):
        rep.err(where, f'"lesson" must be {lesson_label(nn)!r}')
    if "zetamac" in data:
        z = data["zetamac"]
        if not isinstance(z, dict) or set(z) != {"fields"} or not isinstance(z["fields"], list):
            rep.err(where, '"zetamac" must be {"fields": [...]}')
        else:
            for idx, f in enumerate(z["fields"], 1):
                if not isinstance(f, dict) or set(f) != {"key", "label"}:
                    rep.err(where, f'zetamac field #{idx} must have exact keys "key" and "label"')
                    continue
                if f["key"] not in ZETAMAC_KEYS:
                    rep.err(where, f'zetamac field #{idx} key must be in {sorted(ZETAMAC_KEYS)}')
                if not isinstance(f["label"], str) or not f["label"].strip():
                    rep.err(where, f'zetamac field #{idx} label must be a non-empty string')
    items = data["items"]
    if not isinstance(items, list) or not items:
        rep.err(where, '"items" must be a non-empty list')
        return
    for idx, it in enumerate(items, 1):
        w = f"{where} item #{idx}"
        if not isinstance(it, dict):
            rep.err(w, "must be an object")
            continue
        kind = it.get("kind")
        if kind not in DRILL_KINDS:
            rep.err(w, f'"kind" must be in {sorted(DRILL_KINDS)}')
            continue
        allowed = DRILL_VALUE_KEYS if kind == "value" else DRILL_INTERVAL_KEYS
        required = {"id", "label", "group", "kind", "prompt", "answer" if kind == "value" else "truth"}
        missing = required - set(it)
        extra = set(it) - allowed
        if missing:
            rep.err(w, f"missing keys {sorted(missing)}")
            continue
        if extra:
            rep.err(w, f"unknown keys {sorted(extra)}")
        iid = it["id"]
        w = f"{where} [{iid}]"
        m = ID_RE.match(str(iid))
        if not m or m.group(1) != nn:
            rep.err(w, f"id must look like l{nn}-short-name")
        if iid in seen_drill_ids:
            rep.err(w, "duplicate drill item id")
        seen_drill_ids.add(iid)
        if it["group"] not in DRILL_GROUPS:
            rep.err(w, f'"group" must be in {sorted(DRILL_GROUPS)}')
        for k in ("label", "prompt", "unit", "note", "placeholder"):
            if k in it and (not isinstance(it[k], str) or not it[k].strip()):
                rep.err(w, f'"{k}" must be a non-empty string')
        if kind == "value":
            if not _is_num(it["answer"]):
                rep.err(w, '"answer" must be a number')
            if "tol" in it and (not _is_num(it["tol"]) or it["tol"] < 0):
                rep.err(w, '"tol" must be a non-negative number')
            if "format" in it and it["format"] not in DRILL_FORMATS:
                rep.err(w, f'"format" must be in {sorted(DRILL_FORMATS)}')
        else:
            if not _is_num(it["truth"]):
                rep.err(w, '"truth" must be a number')


# ---------------------------------------------------------- problems.json rules
def check_problems(nn: str, data, rep: Report, seen_ids: set) -> list:
    where = f"lesson{nn}/problems.json"
    if not isinstance(data, dict) or set(data) != {"lesson", "problems"}:
        rep.err(where, 'top level must be {"lesson": N, "problems": [...]}')
        return []
    if data["lesson"] != lesson_label(nn):
        rep.err(where, f'"lesson" must be {lesson_label(nn)!r}')
    probs = data["problems"]
    if not isinstance(probs, list):
        rep.err(where, '"problems" must be a list')
        return []
    good = []
    for k, p in enumerate(probs):
        w = f"{where} problem #{k + 1}"
        if not isinstance(p, dict):
            rep.err(w, "must be an object")
            continue
        missing = REQUIRED_PROBLEM_KEYS - set(p)
        extra = set(p) - PROBLEM_KEYS
        if missing:
            rep.err(w, f"missing keys {sorted(missing)}")
            continue
        if extra:
            rep.err(w, f"unknown keys {sorted(extra)}")
        pid = p["id"]
        w = f"{where} [{pid}]"
        m = ID_RE.match(str(pid))
        if not m or m.group(1) != nn:
            rep.err(w, f"id must look like l{nn}-short-name (lowercase, digits, hyphens)")
        if pid in seen_ids:
            rep.err(w, "duplicate id")
        seen_ids.add(pid)
        for key in ("title", "spec", "starter"):
            if not isinstance(p[key], str) or not p[key].strip():
                rep.err(w, f'"{key}" must be a non-empty string')
        if p["section"] not in ("practice", "bonus"):
            rep.err(w, '"section" must be "practice" or "bonus"')
        if "hint" in p and (not isinstance(p["hint"], str) or not p["hint"].strip()):
            rep.err(w, '"hint" must be one non-empty string (at most one hint per problem)')
        pk = p.get("packages", [])
        if not isinstance(pk, list) or not set(pk) <= ALLOWED_PACKAGES:
            rep.err(w, f'"packages" must be a list drawn from {sorted(ALLOWED_PACKAGES)}')
        fl = p.get("files", {})
        if not isinstance(fl, dict) or not all(isinstance(a, str) and isinstance(b, str) for a, b in fl.items()):
            rep.err(w, '"files" must map file names to text')
        if "hide_expected" in p and not isinstance(p["hide_expected"], bool):
            rep.err(w, '"hide_expected" must be true or false')
        try:
            compile(p["starter"], "<starter>", "exec")
        except SyntaxError as exc:
            rep.err(w, f"starter code has a syntax error: {exc}")
        tests = p["tests"]
        if not isinstance(tests, list) or not tests:
            rep.err(w, '"tests" must be a non-empty list')
            continue
        ok_tests = True
        for j, t in enumerate(tests):
            tw = f"{w} test #{j + 1}"
            if not isinstance(t, dict):
                rep.err(tw, "must be an object")
                ok_tests = False
                continue
            extra = set(t) - TEST_KEYS
            if extra:
                rep.err(tw, f"unknown keys {sorted(extra)}")
            if not ({"expected", "raises", "stdout"} & set(t)):
                rep.err(tw, 'needs "expected", "raises" or "stdout"')
                ok_tests = False
            if "call" not in t and ({"expected", "raises"} & set(t)):
                rep.err(tw, '"expected"/"raises" need a "call"')
                ok_tests = False
            if "raises" in t and "expected" in t:
                rep.err(tw, 'use "raises" or "expected", not both')
            if "call" in t:
                try:
                    compile(t["call"], "<call>", "eval")
                except SyntaxError as exc:
                    rep.err(tw, f'"call" is not a valid expression: {exc}')
                    ok_tests = False
            if "expected" in t:
                sys.path.insert(0, str(CHECKER_DIR))
                import checker  # noqa: PLC0415

                try:
                    eval(t["expected"], dict(checker.EXPECTED_GLOBALS))
                except Exception as exc:  # noqa: BLE001
                    rep.err(tw, f'"expected" must be a Python literal (or Decimal(...)): {exc}')
                    ok_tests = False
            for key in ("stdout", "raises", "name"):
                if key in t and not isinstance(t[key], str):
                    rep.err(tw, f'"{key}" must be a string')
        if ok_tests:
            good.append(p)
    practice = sum(1 for p in probs if isinstance(p, dict) and p.get("section") == "practice")
    bonus = sum(1 for p in probs if isinstance(p, dict) and p.get("section") == "bonus")
    if not 4 <= practice <= 5:
        rep.err(where, f"needs 4 or 5 practice problems, found {practice}")
    if bonus > 2:
        rep.err(where, f"at most 2 bonus problems, found {bonus}")
    return good


def run_problem_tests(nn: str, problems: list, rep: Report, solutions: Path | None, counts: dict):
    for p in problems:
        w = f"lesson{nn}/problems.json [{p['id']}]"
        res = run_check(p["starter"], p["tests"], p.get("files"), p.get("packages", []))
        if res.get("timeout"):
            rep.err(w, "starter code timed out")
            continue
        if res.get("crash"):
            rep.err(w, f"checker crashed on starter: {res['crash']}")
            continue
        if res["passed"]:
            rep.err(w, "all tests PASS on the starter code; the tests can't tell a stub from a solution")
        for t, r in zip(p["tests"], res["results"]):
            if r["passed"] and not t.get("passes_on_stub"):
                rep.err(w, f"test {r['name']!r} passes on the starter code (fix it, or mark \"passes_on_stub\": true)")
        if solutions:
            sol = solutions / f"lesson{nn}" / f"{p['id']}.py"
            if not sol.exists():
                counts["missing_solution"].append(p["id"])
                continue
            res = run_check(sol.read_text(), p["tests"], p.get("files"), p.get("packages", []))
            if res.get("timeout") or res.get("crash") or not res["passed"]:
                detail = res.get("crash") or ("timeout" if res.get("timeout") else
                                              [(r["name"], r["expected"], r["actual"], r["message"]) for r in res["results"] if not r["passed"]] or res.get("error"))
                rep.err(w, f"private solution FAILS: {detail}")
            else:
                counts["verified"] += 1


# ------------------------------------------------------------------------ main
def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("lessons", nargs="*", type=str.lower, help="only these lessons, e.g. 7 8 4a")
    ap.add_argument("--solutions", type=Path, help="folder with lessonNN/<problem-id>.py private solutions")
    ap.add_argument("--no-run", action="store_true", help="skip running tests (structure checks only)")
    args = ap.parse_args(argv)
    rep = Report()

    try:
        index = json.loads((CONTENT / "index.json").read_text())
    except Exception as exc:  # noqa: BLE001
        print(f"ERROR content/index.json: {exc}")
        return 1
    lessons = index.get("lessons") if isinstance(index, dict) else None
    core = [l.get("n") for l in lessons if "part" not in l] if isinstance(lessons, list) else None
    if not isinstance(lessons, list) or core != list(range(1, TOTAL_LESSONS + 1)):
        rep.err("content/index.json", f'core lessons (no "part") must list n = 1..{TOTAL_LESSONS} in order')
        lessons = lessons if isinstance(lessons, list) else []
    prev = None
    for l in lessons:
        keys = set(l) - {"part"}
        if keys != {"n", "title", "phase", "available"} or not isinstance(l.get("available"), bool) \
                or not isinstance(l.get("title"), str) or not isinstance(l.get("phase"), str):
            rep.err("content/index.json", f"lesson entry {l} must have exactly n, title, phase, available(bool), optional part")
        if "part" in l:
            # A supplement sits right after its core lesson (or an earlier supplement of it): 4, 4a, 4b.
            if not re.fullmatch(r"[a-z]", str(l["part"])) or not prev or prev.get("n") != l.get("n") \
                    or prev.get("part", "") >= l["part"]:
                rep.err("content/index.json", f"supplement {l} must follow lesson {l.get('n')} with parts a, b, … in order")
        prev = l

    seen_ids: set = set()
    seen_drill_ids: set = set()
    seen_quiz_ids: set = set()
    quiz_count = 0
    counts = {"verified": 0, "missing_solution": []}
    placeholder_lessons = []
    checked = 0
    for meta in lessons:
        n = meta.get("n")
        nn = lesson_key(meta)
        folder = CONTENT / f"lesson{nn}"
        if not meta.get("available"):
            continue
        if args.lessons and str(lesson_label(nn)).lower() not in args.lessons:
            # still collect ids for duplicate detection
            pj = folder / "problems.json"
            if pj.exists():
                try:
                    seen_ids.update(p.get("id") for p in json.loads(pj.read_text()).get("problems", []))
                except Exception:  # noqa: BLE001
                    pass
            dj = folder / "drill.json"
            if dj.exists():
                try:
                    seen_drill_ids.update(i.get("id") for i in json.loads(dj.read_text()).get("items", []))
                except Exception:  # noqa: BLE001
                    pass
            continue
        if not folder.is_dir():
            rep.err(f"lesson{nn}", "marked available in index.json but the folder is missing")
            continue
        checked += 1
        try:
            data = json.loads((folder / "problems.json").read_text())
        except FileNotFoundError:
            rep.err(f"lesson{nn}", "problems.json is missing")
            data = None
        except json.JSONDecodeError as exc:
            rep.err(f"lesson{nn}/problems.json", f"invalid JSON: {exc}")
            data = None
        problems = check_problems(nn, data, rep, seen_ids) if data is not None else []
        drill_path = folder / "drill.json"
        has_drill_file = drill_path.exists()
        if has_drill_file:
            try:
                drill_data = json.loads(drill_path.read_text())
            except json.JSONDecodeError as exc:
                rep.err(f"lesson{nn}/drill.json", f"invalid JSON: {exc}")
            else:
                check_drill(nn, drill_data, rep, seen_drill_ids)
        quiz_path = folder / "quiz.json"
        if quiz_path.exists():
            try:
                quiz_count += check_quiz(nn, json.loads(quiz_path.read_text()), rep, seen_quiz_ids, not args.no_run)
            except json.JSONDecodeError as exc:
                rep.err(f"lesson{nn}/quiz.json", f"invalid JSON: {exc}")
        try:
            text = (folder / "lesson.md").read_text()
        except FileNotFoundError:
            rep.err(f"lesson{nn}", "lesson.md is missing")
            continue
        if check_lesson_md(nn, text, meta, data.get("problems", []) if isinstance(data, dict) else [], has_drill_file, rep):
            placeholder_lessons.append(lesson_label(nn))
        if not args.no_run:
            run_problem_tests(nn, problems, rep, args.solutions, counts)

    for folder in sorted(CONTENT.glob("lesson*")):
        m = re.fullmatch(r"lesson(\d\d[a-z]?)", folder.name)
        if not m or not any(lesson_key(l) == m.group(1) and l.get("available") for l in lessons):
            rep.warn(folder.name, "folder exists but is not an available lesson in index.json")

    for w in rep.warnings:
        print("WARN ", w)
    for e in rep.errors:
        print("ERROR", e)
    summary = f"{checked} lesson(s) checked, {len(rep.errors)} error(s), {len(rep.warnings)} warning(s)"
    summary += f"; {quiz_count} quiz question(s)"
    if placeholder_lessons:
        summary += f"; placeholders in lessons {placeholder_lessons}"
    if args.solutions:
        summary += f"; {counts['verified']} problem(s) verified against private solutions"
        if counts["missing_solution"]:
            summary += f"; no solution for {counts['missing_solution']}"
    print(summary)
    return 1 if rep.errors else 0


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "--_child":
        _child(sys.argv[2])
    else:
        sys.exit(main())
