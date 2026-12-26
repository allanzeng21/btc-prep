"""Check the runnable examples in the lesson guidance (not exercise solutions)."""
from pathlib import Path
import json
import subprocess
import sys

source = Path(__file__).resolve().parents[1] / "js" / "guidance.js"
raw = source.read_text(encoding="utf-8").split("export const lessonGuides = ", 1)[1].strip().removesuffix(";")
guides = json.loads(raw)
errors = []
for lesson, data in guides.items():
    code, expected = data[2:4]
    try:
        result = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, timeout=20)
        if result.returncode or result.stdout.rstrip() != expected.rstrip():
            errors.append(f"{lesson}: {result.stderr.strip() or repr(result.stdout)}; expected {expected!r}")
    except subprocess.TimeoutExpired:
        errors.append(f"{lesson}: example timed out")
print(f"Checked {len(guides)} guided examples; {len(errors)} error(s)")
for error in errors:
    print("ERROR", error)
if not errors:
    root = source.parents[2]
    for executable, script in [(sys.executable, "verify_learning_lab.py"), ("node", "verify_learning_lab.mjs")]:
        test = subprocess.run([executable, str(root / "tests" / script)], timeout=90)
        if test.returncode:
            errors.append(f"{script}: exit {test.returncode}")
raise SystemExit(bool(errors))
