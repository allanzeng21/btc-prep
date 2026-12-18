// Loads every available lesson's problems.json once, for the review queue and the home board.
const pad = (n) => String(n).padStart(2, "0");
export const lessonKey = (l) => pad(l.n) + (l.part || "");
export const lessonLabel = (l) => `${l.n}${(l.part || "").toUpperCase()}`;

let cache = null;
export function loadCatalog(base, index) {
  if (cache) return cache;
  cache = Promise.all(
    index.lessons
      .filter((l) => l.available)
      .map(async (l) => {
        const key = lessonKey(l);
        try {
          const r = await fetch(`${base}content/lesson${key}/problems.json`, { cache: "no-cache" });
          const data = r.ok ? await r.json() : { problems: [] };
          return { lesson: l, key, problems: data.problems || [] };
        } catch {
          return { lesson: l, key, problems: [] };
        }
      }),
  ).then((rows) => {
    const byId = new Map();
    for (const row of rows) for (const p of row.problems) byId.set(p.id, { problem: p, lesson: row.lesson, key: row.key });
    return { rows, byId };
  });
  return cache;
}
