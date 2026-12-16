// The concept-check flow. Each step is one Flashpoint MCP call (local taste is a few).
//
//   local     -> planning: demographics for each city, then a quick synthetic local
//                panel on music, vibe, what draws them in and how they feel about
//                in-store events. Feeds the concept test.
//   design    -> tool_survey drafts a concept test with picture questions (nothing is sent)
//   synthetic -> panel builds AI personas that match the audience and runs them through
//                the draft. Minutes, no recruiting. An early read, not the final answer.
//   results   -> tool_survey scores each concept and returns a chart-ready scorecard
//   real      -> tool_survey QUOTE to confirm the winner with real shoppers in the tour
//                markets (Prolific or Dynata). Quote only. Nothing is charged.
//   ads       -> chat (Flashpoint's research manager) plans a small Meta ad test of the
//                top 2 concepts to measure what people actually click. Plan and quote only.
//   deck      -> presentation turns the scorecard into slides for the client pitch
//
// Live cost: about 0.50 USDC per survey step, up to 0.60 for the synthetic run,
// 0.25 for the deck and 0.01 for chat.

import { getClient, type ToolResult } from "./flashpoint";
import type { Concept } from "@/data/concepts";
import { extractScorecard, stripScorecard, SCORECARD_SCHEMA_EXAMPLE, type Scorecard } from "./scorecard";
import { extractLocal, stripJson, LOCAL_SCHEMA_EXAMPLE, type LocalTaste } from "./local";

export type StudyStep = "local" | "design" | "synthetic" | "results" | "real" | "ads" | "deck";
export const STUDY_STEPS: StudyStep[] = ["local", "design", "synthetic", "results", "real", "ads", "deck"];

export type StudyInput = {
  brand: string;
  objective: string;
  audience: string;
  /** Markets on the tour, comma separated. */
  cities?: string;
  budgetNote?: string;
  concepts: Concept[];
  /** Synthetic personas to run, up to 200. */
  syntheticSize?: number;
  /** Real respondents to quote for the confirm step. */
  realSize?: number;
  conversationId?: string;
  surveyId?: string;
  /** Scorecard from the results step, used by ads and deck. */
  scorecard?: Scorecard;
  /** Local taste from the planning step, used to tailor the concept test. */
  localTaste?: LocalTaste;
};

export type StepResult = ToolResult & {
  step: StudyStep;
  tool: string;
  brief: string;
  mode: "mock" | "live";
  scorecard?: Scorecard;
  localTaste?: LocalTaste;
};

export const DEFAULT_CITIES = "Denver, Houston, Phoenix, Minneapolis";
export const citiesOf = (input: StudyInput) =>
  (input.cities?.trim() || DEFAULT_CITIES).split(",").map((c) => c.trim()).filter(Boolean).slice(0, 6);

const localSummary = (l?: LocalTaste) =>
  l
    ? l.cities
        .map((c) => `${c.city}: music ${c.music.slice(0, 2).map((m) => `${m.label} ${m.pct}%`).join(", ")}; vibe ${c.vibe[0]?.label ?? "?"}; top draw ${c.draws[0]?.label ?? "?"}`)
        .join("\n")
    : "";

const env = (k: string) => process.env[k]?.trim() ?? "";

/** Full image URL for a concept, or "" if it can't be reached from outside. */
export function imageUrl(c: Concept): string {
  if (/^https:\/\//.test(c.image)) return c.image;
  const base = env("CONCEPT_IMAGE_BASE_URL").replace(/\/$/, "");
  return base ? `${base}${c.image.startsWith("/") ? "" : "/"}${c.image}` : "";
}

function conceptList(concepts: Concept[]): string {
  return concepts
    .map((c) => {
      const url = imageUrl(c);
      return [
        `Concept ${c.id}: ${c.name}. ${c.oneLiner}`,
        c.details ? `  Details: ${c.details}` : "",
        url ? `  Image (media_url): ${url}` : `  Image: none yet, leave the image slot for upload in the builder`,
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");
}

const top2 = (s?: Scorecard) => {
  const r = s?.results.at(-1);
  if (!r) return "the top 2 concepts";
  const ids = [...r.concepts].sort((a, b) => b.preference - a.preference).slice(0, 2);
  return ids.map((c) => `Concept ${c.id} (${c.name})`).join(" and ");
};

export function buildBrief(step: StudyStep, input: StudyInput): string {
  const syn = Math.min(200, input.syntheticSize ?? 150);
  const real = input.realSize ?? 200;
  switch (step) {
    case "local":
      return [
        `Planning research before we design any event concepts. Brand: ${input.brand}.`,
        `Audience: ${input.audience}`,
        `Markets: ${citiesOf(input).join(", ")}`,
        `Create a synthetic panel of about 50 personas per market matching the audience and the demographics of each market, and ask them a short local taste pulse (no more than 7 questions):`,
        `- what music they'd want to hear at an in-store pop-up (pick up to 2 genres),`,
        `- what vibe they'd stop for (for example high energy, chill, hands-on, family friendly),`,
        `- what would make them stop (free product, a game, a local guest, a deal, nothing),`,
        `- how they feel about brands running events in stores, in their own words (open end), coded positive, neutral or negative,`,
        `- best day and time to catch them.`,
        `Tag everything synthetic. Do not recruit real people.`,
        `Summarize the differences between markets and what they mean for an in-store pop-up concept.`,
        "End with one ```json code block in exactly this shape (percentages 0 to 100):",
        LOCAL_SCHEMA_EXAMPLE,
      ].join("\n");
    case "design":
      return [
        `Brand: ${input.brand}`,
        `Objective: ${input.objective}`,
        `Audience: ${input.audience}`,
        input.budgetNote ? `Note: ${input.budgetNote}` : "",
        input.localTaste ? `What we learned about each market (use it for the screener, to localize music or vibe in the concept descriptions, and to split results by city):\n${localSummary(input.localTaste)}` : "",
        `We are choosing between ${input.concepts.length} event concepts before we pitch one to the client:`,
        conceptList(input.concepts),
        ``,
        `Design a concept test of at most 12 questions. Keep it a DRAFT. Do not publish, recruit or send anything.`,
        `- Screen for the audience above (category purchase frequency, city, age).`,
        `- Monadic block per concept, order randomized: show the concept image with its one-liner, then rate appeal (1 to 5), would you stop by (5-point), purchase intent after visiting (5-point), new and different (1 to 5), one open-ended "how does this make you feel, and why?", and a pick-up-to-3 list of feeling words (for example fun, easy, generous, pushy, crowded, boring).`,
        `- Then an image comparison (MaxDiff, subtype image_compare, 2 per set) across all concepts, and an image carousel asking for their single favorite.`,
        `- End with household (kids at home or not) and shopping-trip type, so we can split results by segment.`,
        `Run surveycheck and publish readiness. Reply with the question list and the survey_id.`,
      ]
        .filter((l) => l !== "")
        .join("\n");
    case "synthetic":
      return [
        `Create a synthetic panel of ${syn} personas matching: ${input.audience}.`,
        `Spread them evenly across the cities named, with a realistic mix of households with and without kids.`,
        `Run them through survey ${input.surveyId ?? "(the draft from this conversation)"}. Tag responses as synthetic. Do not recruit real people.`,
      ].join("\n");
    case "results":
      return [
        `Analyze the concept test responses so far (synthetic, plus real if any were fielded, reported separately).`,
        `Objective: ${input.objective}`,
        `Lead with sentiment: for each concept, code the open-ended answers as positive, neutral or negative (as %), and list the feeling words people chose most.`,
        `Then for each concept give appeal, would-visit, purchase intent and uniqueness as top-2-box %, the head-to-head preference score (0 to 100), and first-choice %.`,
        `Name the winner and why in one sentence with numbers. Show where the winner changes by segment (kids at home, city), and say if sentiment and scores disagree.`,
        `Group the open-ended answers into positive and negative themes per concept with one short quote each.`,
        `List 2 to 4 changes that would make the winner stronger, and one line we can say in the client pitch.`,
        `Flag anything synthetic results can't tell us, and anything with too few responses to trust.`,
        "End with one ```json code block a dashboard can chart, in exactly this shape (percentages as 0 to 100):",
        SCORECARD_SCHEMA_EXAMPLE,
      ].join("\n");
    case "real":
      return [
        `Before we pitch, we want to confirm the winner with real people.`,
        `Audience: ${real} real respondents matching: ${input.audience}. Balance across the cities named.`,
        `Get a price QUOTE ONLY to recruit them (Prolific or Dynata, whichever fits) for this same survey, with feasibility and field time.`,
        `Do NOT confirm, check out or charge anything.`,
      ].join("\n");
    case "ads":
      return [
        `Plan a small market experiment on Meta Ads to test ${top2(input.scorecard)} as ads before we pitch.`,
        `Audience: ${input.audience}. Goal: which concept earns more clicks to an "RSVP for the pop-up" page, per dollar.`,
        `Build 2 ad variants per concept from these descriptions:`,
        conceptList(input.concepts),
        `Pre-test the variants on synthetic personas, then give me the launch plan, a suggested budget and duration, and how we'd read the result.`,
        `Do NOT launch, publish or spend anything. Plan and quote only.`,
      ].join("\n");
    case "deck": {
      const data = input.scorecard ? JSON.stringify(input.scorecard) : "(use the results from this conversation)";
      return [
        `Make a short PowerPoint (4 slides) for a client pitch from this concept test.`,
        `1) What we tested and with whom. 2) Scorecard chart: preference and purchase intent by concept. 3) Why the winner wins, with 2 quotes. 4) What we'll change before launch.`,
        `Say clearly which numbers are synthetic and which are real respondents. Keep the brand neutral.`,
        `Data: ${data}`,
      ].join("\n");
    }
  }
}

const TOOL_FOR: Record<StudyStep, string> = {
  local: "panel",
  design: "tool_survey",
  synthetic: "panel",
  results: "tool_survey",
  real: "tool_survey",
  ads: "chat",
  deck: "presentation",
};

export async function runStep(step: StudyStep, input: StudyInput): Promise<StepResult> {
  if (!input.objective?.trim()) throw new Error("Add an objective first.");
  if ((input.concepts?.length ?? 0) < 2) throw new Error("Add at least 2 concepts.");
  if (input.concepts.length > 4) throw new Error("Test 4 concepts or fewer, so each gets enough answers.");
  if (step !== "design" && step !== "local" && !input.conversationId) throw new Error("Run the design step first.");
  if (step === "deck" && !input.scorecard) throw new Error("Get results first.");

  const client = await getClient();
  const brief = buildBrief(step, input);
  const tool = TOOL_FOR[step];

  if (step === "local") return runLocal(input, brief, client);

  const args: Record<string, unknown> =
    tool === "panel"
      ? { action: "create_and_run", brief, size: Math.min(200, input.syntheticSize ?? 150), survey_id: input.surveyId }
      : tool === "presentation"
        ? { brief }
        : {
            brief,
            ...(input.conversationId && tool === "tool_survey" ? { conversation_id: input.conversationId } : {}),
            ...(input.surveyId && tool === "tool_survey" ? { survey_id: input.surveyId } : {}),
          };

  const res = await client.callTool(tool, args);
  const surveyId = (tool === "tool_survey" && res.surveyId) || input.surveyId;
  const scorecard =
    step === "results"
      ? extractScorecard(res.text, { surveyId, objective: input.objective, audience: input.audience })
      : undefined;

  return {
    ...res,
    text: scorecard ? stripScorecard(res.text) : res.text,
    // Only the surveys agent threads the study conversation.
    conversationId: tool === "tool_survey" ? (res.conversationId ?? input.conversationId) : input.conversationId,
    surveyId,
    step,
    tool,
    brief,
    mode: client.mode,
    scorecard,
  };
}

// Planning step: demographics for each market (0.05 USDC each), then one synthetic
// local panel. The demographics feed the panel brief so personas match each market.
async function runLocal(input: StudyInput, brief: string, client: Awaited<ReturnType<typeof getClient>>): Promise<StepResult> {
  const cities = citiesOf(input);
  const demo = await Promise.all(cities.map((c) => client.callTool("demographics", { location: c })));
  const demoText = demo.map((d, i) => `${cities[i]}: ${d.text.split("\n")[0]}`).join("\n");
  const fullBrief = `${brief}\n\nDemographics per market (from the demographics tool):\n${demoText}`;
  const res = await client.callTool("panel", { action: "create_and_run", brief: fullBrief, size: Math.min(200, 50 * cities.length) });
  const localTaste = extractLocal(res.text);
  const costUsdc = Number((demo.reduce((a, d) => a + d.costUsdc, 0) + res.costUsdc).toFixed(4));
  return {
    ...res,
    text: localTaste ? stripJson(res.text) : res.text,
    costUsdc,
    conversationId: input.conversationId,
    surveyId: input.surveyId,
    step: "local",
    tool: "demographics + panel",
    brief: fullBrief,
    mode: client.mode,
    localTaste,
  };
}
