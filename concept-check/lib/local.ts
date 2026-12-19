import { cleanReply } from "./reply";
// Local taste: the planning-phase read on each city before concepts are locked.
// What music, vibe and kind of event shoppers in each market want, how they feel
// about in-store events, and what that means for the concepts.

export type Share = { label: string; pct: number };

export type CityTaste = {
  city: string;
  /** From the demographics tool. */
  people: { medianAge: number; householdsWithKids: number; note: string };
  music: Share[];
  vibe: Share[];
  /** What would make them stop at an in-store pop-up. */
  draws: Share[];
  /** How they feel about in-store brand events, % of respondents. */
  sentiment: { positive: number; neutral: number; negative: number };
  feelings: string[];
  quote: string;
  n: number;
};

export type LocalTaste = {
  updated_at: string;
  source: "synthetic" | "real";
  cities: CityTaste[];
  /** What the city differences mean for the concepts and the tour. */
  implications: string[];
  caveats: string[];
};

export const LOCAL_SCHEMA_EXAMPLE = `{
  "source": "synthetic",
  "cities": [
    { "city": "Phoenix", "n": 50,
      "people": { "medianAge": 33, "householdsWithKids": 36, "note": "One line from the demographics data." },
      "music": [ { "label": "Country", "pct": 34 } ],
      "vibe": [ { "label": "High energy, loud", "pct": 41 } ],
      "draws": [ { "label": "Free full-size product", "pct": 52 } ],
      "sentiment": { "positive": 58, "neutral": 27, "negative": 15 },
      "feelings": ["fun", "pushy"],
      "quote": "One short quote." }
  ],
  "implications": ["..."],
  "caveats": ["..."]
}`;

const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v);

export function extractLocal(text: string): LocalTaste | undefined {
  text = cleanReply(text);
  const raw = [...text.matchAll(/```json\s*([\s\S]*?)```/g)].at(-1)?.[1];
  if (!raw) return undefined;
  try {
    const j = JSON.parse(raw) as Partial<LocalTaste>;
    if (!Array.isArray(j.cities) || !j.cities.length) return undefined;
    if (!j.cities.every((c) => c.city && Array.isArray(c.music) && c.sentiment && isNum(c.sentiment.positive))) return undefined;
    return {
      updated_at: new Date().toISOString(),
      source: j.source === "real" ? "real" : "synthetic",
      cities: j.cities,
      implications: j.implications ?? [],
      caveats: j.caveats ?? [],
    };
  } catch {
    return undefined;
  }
}

export const stripJson = (text: string) => text.replace(/```json[\s\S]*?```\s*$/, "").trim();
