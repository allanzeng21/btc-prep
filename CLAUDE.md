# Learning Lab — agent context

## Purpose
This is the personal self-paced Learning Lab, separate from the Personal Command Center. Its primary active workspace is **Quant Lab**, aimed at quantitative trading rather than research. The other course workspaces (DATA C8, MATH 54, ECON 101A, CDSS 60) are starter shells for the semester. The Green Book/probability workspace is deferred.

Repository: allanzeng21/learning-lab. Published site: https://allanzeng21.github.io/learning-lab/. Quant Lab: `#/quant`. Do not create a duplicate site.

## Learning design
- Prioritize Python syntax and function recall, indexing/slicing, dictionaries, nested records, aggregation, debugging. Learners may understand logic without recalling syntax; teach the exact missed step, give analogous examples and staged hints, then ask for a fresh attempt.
- Aim for roughly 70% coding and 30% concepts. Do not require algorithms or every Python feature before NumPy/pandas.
- Main route: Python fluency sprint → NumPy/pandas and market data → backtesting → trading systems/matching engine → execution, market making and risk → arbitrage/derivatives. Regression and ML are later electives.
- No mandatory daily schedule, Zetamac, probability drills, BTC competition-specific framing, paid APIs, broker login, live orders, or real-money trading. Use synthetic or suitable historical data. Keep the Python editor and Quant tools scoped to Quant Lab. Preserve other workspaces.

## Architecture
- Static GitHub Pages site under `site/`; ES modules, hash router, Pyodide browser worker. No backend or paid model API.
- `site/js/app.js`: ordered path, Quant dashboard, routes, tabs. `site/js/learning.js`: separate course workspaces. `site/js/lesson.js`: lesson renderer and auto-checked problem cards.
- `site/content/index.json`: stable 50 lesson IDs; `site/CONTENT_FORMAT.md`: required Markdown/JSON schema. Never renumber IDs or problem IDs. Exercises have starter code, hints, tests, not public solutions.
- `site/js/progress.js`: version-1 localStorage state (`btcprep:v1`), import/export, reset. Preserve backward compatibility and unrelated workspace state.
- `site/js/reference.js`: 65 reference entries; `site/js/recall.js`: 76 self-rated recall cards with spaced scheduling, including 11 scenario cards.
- `site/js/debug-coach.js`: deterministic error classification and copyable tutor brief; `site/js/coding-coach.js`: adaptive practice using reached lesson problem IDs, plus four optional NumPy/pandas bridge problems. No automatic external AI calls. Coding checks are not evidence of fully independent mastery.
- `site/js/panel-windows.js`: draggable/resizable lesson and editor panels; preserve this workflow.
- Published course is 50 lessons, 45 active, with 21–24 and 40 deferred. Existing progress may differ per browser; never assume it has been reset.

## Verification and next work
- Read the current repository before modifying; maintain existing navigation and user progress. Test normal routes, keyboard and mobile layouts, lesson checks, import of old version-1 exports, recall timing, and isolation of course workspaces.
- Run `uv run python site/tools/validate_content.py` and `uv run python site/tools/validate_guidance.py`. The latter includes bridge fixture checks with native NumPy/pandas plus JS regression tests for state and worker recovery. GitHub Actions deploys Pages on main, then runs an isolated Chromium smoke test against the published site. Inspect each workflow job, including browser smoke, before claiming completion.
- Next priorities: interactive order book with price-time priority and partial fills, deterministic backtesting sandbox with transaction costs and no look-ahead, lesson-specific tutor context (copy/export rather than requiring paid APIs), then course-specific tools once course materials are supplied. Keep simulation separate from real capital.
