# Why the site works the way it does

The December 2026 revamp borrowed specific patterns from learning products with a track record. This file records what each source does, what we took from it, and what we deliberately left out, so later changes keep the reasoning.

## What we took

| Pattern | Where it comes from | What it looks like here |
|---|---|---|
| **Spaced review of solved problems** | Execute Program re-asks its code examples after growing delays, and keeps few review levels because programming topics reinforce each other. | `#/review`. Each practice problem you pass comes back after 1, 3, 7, 16, 35, then 90 days. If you solve it on the first Check without the hint, it moves out a level. If not, it comes back tomorrow. Sessions are 6 problems. (`js/review.js`, `progress.reviews`) |
| **A daily loop on the home page** | Execute Program asks for "a few lessons every day". Duolingo and GitHub show streaks and calendars. | A "Today" strip: reviews due (with a minute estimate), a study streak, and a 16-week activity calendar. Any pass, review, drill or completed lesson counts as activity. |
| **Mastery at a glance** | Khan Academy-style progress squares. | Each lesson square on the board fills from the bottom as its practice problems pass. |
| **Short sections and a visible map of the lesson** | Kaggle Learn splits each topic into a tutorial plus exercises with checking and hints. Brilliant sequences each lesson from the simplest case up. | A sticky section rail (Plan · Drill · Concept · Example · Practice n/5 · Lab · Check · Bonus · Answers) with scroll-spy, and the practice count updating live. |
| **Resume where you left off** | Every good reader app (Kindle, course platforms). | The site remembers your scroll position per lesson and offers a "Resume" chip for 10 seconds. It never jumps without asking. |
| **Asides that stand out** | Josh Comeau's courses mix prose with callouts and widgets instead of walls of text. | Paragraphs that start with **Goal:**, **Common mistakes**, **Comes back later**, or a **key idea** render as colored callouts. No content changes needed. |
| **Predict before you run; graduated hints** | CS 61A's "What would Python display?" questions; Kaggle's and Real Python's hints that go from a nudge to more specific. | Already in the content format: predict problems (`hide_expected`), one hint per problem, 2–3 hints per lab. Review attempts that open the hint don't count as first-try. |
| **Supplements instead of renumbering** | Exercism's concept tree lets new concept exercises slot in without breaking a learner's path. | Lessons like `4A` sit between core lessons. Saved progress, problem ids and URLs don't change. |

| **A practice room with a mistake log** | The EPS 7 practice site: a settings panel (scope, focus, question count), one question at a time with A–E options, instant right/wrong feedback with the explanation and a link back to the topic, "Flag for review", a mistake log you redo, and a question bank filtered by done / not done / mistakes / flagged. | `#/practice`, `#/mistakes`, `#/bank` (`js/quiz.js`). Questions live in each lesson's `quiz.json`, and the validator runs every code snippet to prove the marked answer is what Python actually does. Keyboard: 1–5 or A–E to answer, Enter for next, F to flag. |
| **An academic look** | Same site: a course hero with a serif title, a stats strip with a progress bar, primary calls to action, tabs across the top, and a system/light/dark toggle. | Newsreader serif for titles and questions; the home hero shows lessons, problems and quiz questions with progress; a light "paper and Berkeley blue" theme. Code stays dark in both themes. |

## What we left out, and why

- **Locking lessons until reviews are done** (Execute Program). It forces solid recall, but with a fixed competition date (Feb 27, 2027), a hard gate could stall the schedule. The review count shows on the nav instead.
- **Parsons (mixed-up code) problems** (Runestone). They're good for beginners, but they need a new problem type and new content in all 44 lessons. They could be added later as an optional problem `kind`.
- **Step-by-step execution visualizer** (Python Tutor). Lesson 4B teaches trace tables by hand, and the competition rewards doing that on paper.
- **Accounts or a server.** Everything stays in `localStorage`, with Export/Import in the sidebar. Reviews, activity and scroll positions are part of the export.

## Sources

- Execute Program, [Spaced Repetition](https://www.executeprogram.com/spaced-repetition), and Andy Matuschak's [notes on Execute Program](https://notes.andymatuschak.org/Execute_Program)
- Kaggle [learntools](https://github.com/Kaggle/learntools) (exercise checking and hints for Kaggle Learn)
- Brilliant, [How Brilliant teaches math](https://brilliant.org/resources/choosing-brilliant/how-brilliant-teaches-math/)
- Exercism, [Concept Exercises](https://exercism.io/docs/building/tracks/concept-exercises)
- CS 61A labs, e.g. [Lab 2: What would Python print?](https://inst.eecs.berkeley.edu/~cs61a/fa12/labs/lab02/lab02.php)
- EPS 7 climate practice site (a student-built review site for Berkeley's EPS 7), used as the visual and quiz baseline
- Josh W. Comeau, [course platform notes](https://www.joshwcomeau.com/email/jor-launch-004-faq-primary)
