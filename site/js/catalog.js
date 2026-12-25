// Loads every available lesson's problems.json once, for the review queue and the home board.
const pad = (n) => String(n).padStart(2, "0");
export const lessonKey = (l) => pad(l.n) + (l.part || "");
export const lessonLabel = (l) => `${l.n}${(l.part || "").toUpperCase()}`;

const caches = new Map();
export function loadCatalog(base, index) {
  const cacheKey = base + '|' + index.lessons.filter(l=>l.available).map(lessonKey).join(',');
  if (caches.has(cacheKey)) return caches.get(cacheKey);
  const cache = Promise.all(
    index.lessons
      .filter((l) => l.available)
      .map(async (l) => {
        const key = lessonKey(l);
        try {
          const [r, qr] = await Promise.all([
            fetch(`${base}content/lesson${key}/problems.json`, { cache: "no-cache" }),
            fetch(`${base}content/lesson${key}/quiz.json`, { cache: "no-cache" }),
          ]);
          const data = r.ok ? await r.json() : { problems: [] };
          const quiz = qr.ok ? await qr.json() : { questions: [] };
          return { lesson: l, key, problems: data.problems || [], questions: quiz.questions || [] };
        } catch {
          return { lesson: l, key, problems: [], questions: [] };
        }
      }),
  ).then((rows) => {
    const byId = new Map();
    const quizById = new Map();
    for (const row of rows) {
      for (const p of row.problems) byId.set(p.id, { problem: p, lesson: row.lesson, key: row.key });
      for (const q of row.questions) quizById.set(q.id, { question: q, lesson: row.lesson, key: row.key });
    }
    return { rows, byId, quizById };
  });
  caches.set(cacheKey,cache);
  return cache;
}
