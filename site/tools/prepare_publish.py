"""Exclude retired warm-ups from public Pages artifacts; source history stays intact."""
from pathlib import Path
import re

site = Path(__file__).resolve().parents[1]
for path in (site / "content").glob("lesson*/lesson.md"):
    md = path.read_text(encoding="utf-8")
    md = re.sub(r"^## Drill[ \t]*\n[\s\S]*?(?=^## |\Z)", "", md, flags=re.M)
    md = re.sub(r"^\|\s*Drill\s*\|[^\n]*\n", "", md, flags=re.M)
    md = re.sub(r"^:::reveal[ \t]+Drill answers[^\n]*\n[\s\S]*?^:::[ \t]*$", "", md, flags=re.M | re.I)
    path.write_text(md, encoding="utf-8")
for path in (site / "content").glob("lesson*/drill.json"):
    path.unlink()
for path in ["drills.csv", "js/drills.js", "js/drill-panel.js"]:
    (site / path).unlink(missing_ok=True)
