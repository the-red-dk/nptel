export const scoreBands = ["70–<80%", "80–<90%", "90–<95%", "95–100%"];

export function bandCounts(scores: number[]) {
  const counts = [0, 0, 0, 0];
  for (const score of scores) {
    if (score >= 70 && score <= 100) counts[score >= 95 ? 3 : score >= 90 ? 2 : score >= 80 ? 1 : 0]++;
  }
  return counts;
}

// Keep only aggregate figures. NPTEL also includes names and photos in this HTML.
export function parseResults(html: string, id: string) {
  const canonical = html.match(/rel="canonical" href="https?:\/\/[^/]+\/courses\/(\d+)"/)?.[1];
  if (canonical !== id) throw new Error("Unexpected course");
  const rating = html.match(/aria-label="Rated ([\d.]+) out of 5"/)?.[1];
  const ratings = html.match(/>([\d,]+) ratings? from past learners</)?.[1];
  const figures = html.match(/<dl class="term-figs" aria-label="Statistics for ([^"]+)">([\s\S]*?)<\/dl>/);
  const term = figures?.[1];
  const metrics: Record<string, number> = {};
  for (const match of (figures?.[2] ?? "").matchAll(/<dt>([^<]+)<\/dt><dd class="num">([\d,.]+)<\/dd>/g)) {
    const value = Number(match[2].replaceAll(",", ""));
    if (Number.isFinite(value)) metrics[match[1]] = value;
  }
  const list = html.match(/<h2 id="toppers">Toppers list<\/h2>\s*<span>([^<]+)<\/span>[\s\S]*?<ul class="toppers">([\s\S]*?)<\/ul>/);
  const scores = Array.from((list?.[2] ?? "").matchAll(/<span class="score num">([\d.]+)%<\/span>/g), m => Number(m[1]));
  const complete = list && list[1] === term && scores.length > 0 && scores.length === metrics.Toppers
    && scores.every(score => score >= 0 && score <= 100);
  return { term, metrics, rating, ratings, counts: complete ? bandCounts(scores) : null };
}
