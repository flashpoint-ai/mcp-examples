import { cleanReply } from "./reply";
// The concept scorecard: chart-ready JSON the agent is asked to end its
// results reply with. Any dashboard can store and draw it without parsing prose.

export type ConceptScore = {
  id: string;
  name: string;
  /** % rating the concept 4 or 5 out of 5 on appeal. */
  appeal: number;
  /** % who would definitely or probably stop by. */
  wouldVisit: number;
  /** % who would definitely or probably buy in the next 30 days after visiting. */
  purchaseIntent: number;
  /** % rating it new and different (top 2 box). */
  uniqueness: number;
  /** Head-to-head preference score, 0 to 100 (image comparison / MaxDiff). */
  preference: number;
  /** % picking it as their single favorite. */
  firstChoice: number;
  /** How people feel about it, from the open-ended answers: % positive, neutral, negative. */
  sentiment?: { positive: number; neutral: number; negative: number };
  /** The words people used most to describe how it made them feel. */
  feelings?: string[];
};

export type SourceResult = {
  source: "synthetic" | "real";
  label: string;
  n: number;
  concepts: ConceptScore[];
};

export type Scorecard = {
  survey_id?: string;
  updated_at: string;
  objective: string;
  audience: string;
  winner: { id: string; name: string; why: string };
  results: SourceResult[];
  /** Winner by segment, so the pitch can say who it works for. */
  segments: { segment: string; n: number; winnerId: string; note: string }[];
  /** Open-ended "why" answers grouped into themes, each with a quote. */
  themes: { conceptId: string; theme: string; mentions: number; tone: "positive" | "negative"; quote: string }[];
  /** Fixes that would make the winner stronger before the pitch. */
  improvements: string[];
  /** One line the team can say in the client pitch. */
  pitchLine: string;
  caveats: string[];
};

export const SCORECARD_SCHEMA_EXAMPLE = `{
  "winner": { "id": "A", "name": "...", "why": "One sentence with numbers." },
  "results": [
    { "source": "synthetic", "label": "Synthetic target shoppers", "n": 150,
      "concepts": [ { "id": "A", "name": "...", "appeal": 64, "wouldVisit": 58, "purchaseIntent": 47,
                      "uniqueness": 41, "preference": 61, "firstChoice": 44,
                      "sentiment": { "positive": 62, "neutral": 24, "negative": 14 }, "feelings": ["easy", "generous"] } ] }
  ],
  "segments": [ { "segment": "Parents with kids at home", "n": 52, "winnerId": "B", "note": "..." } ],
  "themes": [ { "conceptId": "A", "theme": "...", "mentions": 31, "tone": "positive", "quote": "..." } ],
  "improvements": ["..."],
  "pitchLine": "...",
  "caveats": ["..."]
}`;

const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v);

/** Pulls the last ```json block from an agent reply and checks its shape. */
export function extractScorecard(text: string, extra: { surveyId?: string; objective: string; audience: string }): Scorecard | undefined {
  text = cleanReply(text);
  const blocks = [...text.matchAll(/```json\s*([\s\S]*?)```/g)];
  const raw = blocks.at(-1)?.[1];
  if (!raw) return undefined;
  try {
    const j = JSON.parse(raw) as Partial<Scorecard>;
    if (!j.winner?.id || !Array.isArray(j.results) || !j.results.length) return undefined;
    for (const r of j.results) {
      if (!Array.isArray(r.concepts) || !r.concepts.every((c) => c.id && isNum(c.appeal) && isNum(c.preference))) return undefined;
    }
    return {
      survey_id: extra.surveyId,
      updated_at: new Date().toISOString(),
      objective: extra.objective,
      audience: extra.audience,
      winner: j.winner,
      results: j.results,
      segments: j.segments ?? [],
      themes: j.themes ?? [],
      improvements: j.improvements ?? [],
      pitchLine: j.pitchLine ?? "",
      caveats: j.caveats ?? [],
    };
  } catch {
    return undefined;
  }
}

export function stripScorecard(text: string): string {
  return text.replace(/```json[\s\S]*?```\s*$/, "").trim();
}
