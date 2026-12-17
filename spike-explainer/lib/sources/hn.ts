// Hacker News stories per day that mention the search words. Free, no key.
// https://hn.algolia.com/api
import { emptyDays, getJson, toPoints, type FetchOpts, type Series } from "./types";

export async function fetchHn(query: string, opts: FetchOpts): Promise<Series> {
  const days = emptyDays(opts.days, opts.now);
  const start = [...days.keys()][0];
  const since = Math.floor(new Date(`${start}T00:00:00Z`).getTime() / 1000);
  const url =
    `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(query)}` +
    `&tags=story&numericFilters=created_at_i>=${since}&hitsPerPage=1000&attributesToRetrieve=created_at_i,points`;
  const body = (await getJson(url, opts)) as { hits?: { created_at_i?: number }[] };
  for (const h of body.hits ?? []) {
    if (!h.created_at_i) continue;
    const d = new Date(h.created_at_i * 1000).toISOString().slice(0, 10);
    if (days.has(d)) days.set(d, days.get(d)! + 1);
  }
  return {
    source: "hn",
    label: `Hacker News stories about "${query}"`,
    unit: "stories",
    points: toPoints(days),
    link: `https://hn.algolia.com/?dateRange=pastMonth&query=${encodeURIComponent(query)}&sort=byDate&type=story`,
  };
}
