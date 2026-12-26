"""CI checks for the bridge exercise definitions using the actual Python checker.
No learner solution code is stored. Independently verify the published expected
values with NumPy/pandas, and check that the incomplete starters fail.
"""
from pathlib import Path
import ast
import json
import sys

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "site" / "py"))
from checker import _values_equal, check_code

raw = (ROOT / "site/js/coding-coach.js").read_text(encoding="utf-8").split("const BRIDGE=", 1)[1]
problems, _ = json.JSONDecoder().raw_decode(raw.lstrip())
assert len(problems) == 4 and len({p["id"] for p in problems}) == 4

def oracle(problem_id, values):
    # Independent library operations to verify fixtures, not exercise solutions.
    if problem_id == "bridge-np-diffs":
        return np.diff(values).tolist()
    if problem_id == "bridge-np-mask":
        return np.compress(np.greater(values, 0), values).tolist()
    if problem_id == "bridge-pd-group":
        frame = pd.DataFrame.from_records(values, columns=["symbol", "pnl"])
        grouped = frame.groupby("symbol").agg({"pnl": "sum"})
        return dict(zip(grouped.index.tolist(), grouped["pnl"].tolist()))
    if problem_id == "bridge-pd-returns":
        series = pd.Series(values, dtype=float)
        return (series / series.shift(1) - 1).dropna().tolist()
    raise AssertionError(problem_id)

count = 0
for problem in problems:
    starter = check_code(problem["starter"], problem["tests"])
    assert len(starter["results"]) == len(problem["tests"])
    assert not starter["error"], (problem["id"], starter["error"])
    assert not any(t["passed"] for t in starter["results"]), problem["id"]
    for test in problem["tests"]:
        call = ast.parse(test["call"], mode="eval").body
        values = ast.literal_eval(call.args[0])
        actual = oracle(problem["id"], values)
        expected = ast.literal_eval(test["expected"])
        assert _values_equal(actual, expected, test.get("tol", 1e-9)), (problem["id"], values, actual, expected)
        count += 1

# Verify the actual Python checker on successful and failing code independently.
assert check_code("def sample(x):\n    return x * 2\n", [{"call": "sample(3)", "expected": "6"}])["passed"]
failure = check_code("def sample(x):\n    return len(x)\n", [{"call": "sample(3)", "expected": "6"}])
assert not failure["passed"] and "TypeError" in failure["results"][0]["actual"]
print(f"Verified {len(problems)} bridge starters, {count} NumPy/pandas fixture results, and actual Python checker paths.")
