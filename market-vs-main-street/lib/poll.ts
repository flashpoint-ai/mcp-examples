import { cleanReply } from "./reply";
// Asking Main Street. Each step is one Flashpoint MCP call.
//
//   design    -> tool_survey drafts a short survey. People never see the market odds. Draft only.
//   synthetic -> panel runs AI personas matching the audience through it. An early read.
//   results   -> tool_survey returns what people expect, and why, as JSON (see PollResult)
//   real      -> tool_survey QUOTE to ask real people. Quote only. Nothing is charged.
//
// The gap itself (Main Street minus the market) is computed here in code, not by the model.
// Live cost (public wallet prices): 0.50 + up to 0.60 + 0.50 = about 1.60 USDC per market,
// plus 0.50 for the quote. Reading odds is free.

import { getClient, type ToolResult } from "./flashpoint";
import type { Market } from "./markets";

export type PollStep = "design" | "synthetic" | "results" | "real";
export const POLL_STEPS: PollStep[] = ["design", "synthetic", "results", "real"];

export type PollResult = {
  source: "synthetic" | "real";
  n: number;
  /** % who said "yes, it will happen". */
  yesPct: number;
  /** Average of people's own 0-100 chance estimates. This is Main Street's number. */
  avgChance: number;
  /** How sure people are, % "very" or "fairly" sure. */
  confident: number;
  segments: { segment: string; avgChance: number; n: number; note?: string }[];
  reasons: { side: "yes" | "no"; reason: string; pct: number; quote: string }[];
  /** "Would you put $10 on it?" */
  wouldBet: { yes: number; no: number; neither: number };
  /** What would change their mind. */
  mindChangers: string[];
  caveats: string[];
};

export type Gap = {
  market: number;
  mainStreet: number;
  /** Main Street minus market, in points. Positive = people more bullish than the market. */
  points: number;
  verdict: "agree" | "more-bullish" | "more-bearish";
  sentence: string;
  /** Segment furthest from the market. */
  widest?: { segment: string; avgChance: number; points: number };
};

export type GapReport = {
  market: Market;
  audience: string;
  poll: PollResult;
  gap: Gap;
  survey_id?: string;
  updated_at: string;
};

/** Gaps smaller than this are noise for a poll this size. */
export const AGREE_WITHIN = 5;

const round1 = (n: number) => Math.round(n * 10) / 10;

export function computeGap(marketPct: number, poll: Pick<PollResult, "avgChance" | "segments">): Gap {
  const points = round1(poll.avgChance - marketPct);
  const verdict = Math.abs(points) < AGREE_WITHIN ? "agree" : points > 0 ? "more-bullish" : "more-bearish";
  const sentence =
    verdict === "agree"
      ? `Main Street and the market agree (${poll.avgChance}% vs ${marketPct}%).`
      : `Main Street is ${Math.abs(points)} points ${verdict === "more-bullish" ? "more bullish" : "more bearish"} than the market (${poll.avgChance}% vs ${marketPct}%).`;
  const widest = poll.segments
    .map((s) => ({ segment: s.segment, avgChance: s.avgChance, points: round1(s.avgChance - marketPct) }))
    .sort((a, b) => Math.abs(b.points) - Math.abs(a.points))[0];
  return { market: marketPct, mainStreet: poll.avgChance, points, verdict, sentence, widest };
}

export const POLL_SCHEMA_EXAMPLE = `{
  "source": "synthetic", "n": 150,
  "yesPct": 61, "avgChance": 57, "confident": 44,
  "segments": [ { "segment": "...", "avgChance": 64, "n": 52, "note": "..." } ],
  "reasons": [ { "side": "yes", "reason": "...", "pct": 38, "quote": "..." } ],
  "wouldBet": { "yes": 33, "no": 21, "neither": 46 },
  "mindChangers": ["..."],
  "caveats": ["..."]
}`;

export type PollInput = {
  market: Market;
  audience: string;
  syntheticSize?: number;
  realSize?: number;
  conversationId?: string;
  surveyId?: string;
};

export type StepResult = ToolResult & {
  step: PollStep;
  tool: string;
  brief: string;
  mode: "mock" | "live";
  report?: GapReport;
};

export function buildBrief(step: PollStep, input: PollInput): string {
  const { market, audience } = input;
  const syn = Math.min(200, input.syntheticSize ?? 150);
  switch (step) {
    case "design":
      return [
        `Market vs Main Street. We want to know what ordinary people expect about this, in their own words:`,
        `"${market.question}"`,
        `Audience to ask: ${audience}`,
        ``,
        `Design a short survey (at most 9 questions). Keep it a DRAFT. Do not publish, recruit or send anything.`,
        `IMPORTANT: never show respondents any odds, prices or forecasts. We want their own view, not an echo of the market.`,
        `- Screen for the audience above.`,
        `- Do you think this will happen? (yes, no, not sure)`,
        `- In your own estimate, what is the chance it happens? (0 to 100 slider)`,
        `- How sure are you? (5-point, very sure to just guessing)`,
        `- Why do you think that? (open end)`,
        `- Would you put $10 of your own money on it happening? (yes, no, wouldn't bet either way). Hypothetical, no money changes hands.`,
        `- What would change your mind? (open end)`,
        `- End with age band, region and one question on how close they are to the topic, so we can split results.`,
        `Run surveycheck and publish readiness. Reply with the question list and the survey_id.`,
      ].join("\n");
    case "synthetic":
      return [
        `Create a synthetic panel of ${syn} personas matching: ${audience}.`,
        `Run them through survey ${input.surveyId ?? "(the draft from this conversation)"}. Tag responses as synthetic. Do not recruit real people.`,
      ].join("\n");
    case "results":
      return [
        `Analyze the Main Street survey so far (synthetic, plus real if any were fielded, reported separately).`,
        `Question: "${market.question}"`,
        `Report % who said yes, the average of their own 0-100 chance estimates, and % very or fairly sure.`,
        `Split the average chance by the 2 to 4 groups that differ most (with n each, and a short note on why they differ).`,
        `Give the top reasons on each side, with % and one short quote each, the $10 bet split, and the most common things that would change their mind.`,
        `Do not compare with any market or forecast. We do that ourselves.`,
        `Flag anything synthetic results can't tell us, and any group with too few responses to trust.`,
        "End with one ```json code block in exactly this shape (percentages 0 to 100):",
        POLL_SCHEMA_EXAMPLE,
      ].join("\n");
    case "real":
      return [
        `We want real people's answers before we publish this comparison.`,
        `Audience: ${input.realSize ?? 300} real respondents matching: ${audience}.`,
        `Get a price QUOTE ONLY to recruit them (Prolific or Dynata, whichever fits) for this same survey, with feasibility and field time.`,
        `Do NOT confirm, check out or charge anything.`,
      ].join("\n");
  }
}

const TOOL_FOR: Record<PollStep, string> = { design: "tool_survey", synthetic: "panel", results: "tool_survey", real: "tool_survey" };

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export function extractPoll(text: string): PollResult | undefined {
  text = cleanReply(text);
  const raw = [...text.matchAll(/```json\s*([\s\S]*?)```/g)].at(-1)?.[1];
  if (!raw) return undefined;
  try {
    const j = JSON.parse(raw) as Partial<PollResult>;
    if (!isNum(j.avgChance) || !isNum(j.yesPct)) return undefined;
    return {
      source: j.source === "real" ? "real" : "synthetic",
      n: isNum(j.n) ? j.n : 0,
      yesPct: j.yesPct,
      avgChance: j.avgChance,
      confident: isNum(j.confident) ? j.confident : 0,
      segments: (j.segments ?? []).filter((s) => s?.segment && isNum(s.avgChance)),
      reasons: (j.reasons ?? []).filter((r) => r?.reason && isNum(r.pct)).map((r) => ({ ...r, side: r.side === "no" ? "no" : "yes" })),
      wouldBet: j.wouldBet ?? { yes: 0, no: 0, neither: 0 },
      mindChangers: j.mindChangers ?? [],
      caveats: j.caveats ?? [],
    };
  } catch {
    return undefined;
  }
}

export const stripJson = (text: string) => text.replace(/```json[\s\S]*?```\s*$/, "").trim();

export async function runStep(step: PollStep, input: PollInput): Promise<StepResult> {
  if (!input.market?.question?.trim()) throw new Error("Pick a market first.");
  if (!input.audience?.trim()) throw new Error("Say who to ask.");
  if (step !== "design" && !input.conversationId) throw new Error("Run the design step first.");

  const client = await getClient();
  const brief = buildBrief(step, input);
  const tool = TOOL_FOR[step];
  const args: Record<string, unknown> =
    tool === "panel"
      ? { action: "create_and_run", name: "Market vs Main Street synthetic panel", num_respondents: Math.min(200, input.syntheticSize ?? 150), research_objective: brief, survey_id: input.surveyId }
      : { brief, ...(input.conversationId ? { conversation_id: input.conversationId } : {}), ...(input.surveyId ? { survey_id: input.surveyId } : {}) };

  const res = await client.callTool(tool, args);
  const surveyId = (tool === "tool_survey" && res.surveyId) || input.surveyId;
  const poll = step === "results" ? extractPoll(res.text) : undefined;
  const report: GapReport | undefined = poll && {
    market: input.market,
    audience: input.audience,
    poll,
    gap: computeGap(input.market.yesPct, poll),
    survey_id: surveyId,
    updated_at: new Date().toISOString(),
  };
  return {
    ...res,
    text: poll ? stripJson(res.text) : res.text,
    conversationId: tool === "tool_survey" ? (res.conversationId ?? input.conversationId) : input.conversationId,
    surveyId,
    step,
    tool,
    brief,
    mode: client.mode,
    report,
  };
}

/** Runs all four steps in order. Used by the terminal command and agents. */
export async function compare(input: PollInput): Promise<{ steps: StepResult[]; report?: GapReport; costUsdc: number }> {
  const steps: StepResult[] = [];
  let state = { ...input };
  for (const step of POLL_STEPS) {
    const r = await runStep(step, state);
    steps.push(r);
    state = { ...state, conversationId: r.conversationId, surveyId: r.surveyId };
  }
  return {
    steps,
    report: steps.find((s) => s.report)?.report,
    costUsdc: Number(steps.reduce((a, s) => a + s.costUsdc, 0).toFixed(4)),
  };
}
