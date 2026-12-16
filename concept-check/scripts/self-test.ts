// Runs the whole flow in mock mode and checks the scorecard. No network, no spend.
//   npm test
process.env.FLASHPOINT_MODE = "mock";
process.env.MOCK_DELAY_MS = "0";

import { runStep, STUDY_STEPS, buildBrief, type StudyInput } from "../lib/study";
import { SAMPLE_BRIEF, SAMPLE_CONCEPTS } from "../data/concepts";

let failures = 0;
const check = (ok: boolean, msg: string) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${msg}`);
  if (!ok) failures++;
};

const input: StudyInput = { ...SAMPLE_BRIEF, concepts: SAMPLE_CONCEPTS, syntheticSize: 150 };

for (const step of STUDY_STEPS) {
  const r = await runStep(step, input);
  check(r.mode === "mock" && r.costUsdc === 0, `${step}: mock, no spend (${r.tool})`);
  input.conversationId = r.conversationId;
  input.surveyId = r.surveyId;
  if (r.scorecard) input.scorecard = r.scorecard;
  if (r.localTaste) input.localTaste = r.localTaste;
}

const l = input.localTaste;
check(l?.cities.length === 4, "local taste covers all 4 markets");
check(!!l && l.cities.every((c) => c.music.length > 0 && c.sentiment.positive + c.sentiment.neutral + c.sentiment.negative === 100), "each market has music and sentiment that adds to 100");
check(/Houston: music/.test(buildBrief("design", input)), "concept test brief uses the local taste");

const s = input.scorecard;
check(!!s && s.results[0].concepts.every((c) => !!c.sentiment), "every concept has sentiment");
check(!!s, "results step returned a scorecard");
check(s?.results[0].concepts.length === 3, "scorecard has 3 concepts");
check(!!s && s.results[0].concepts.some((c) => c.id === s.winner.id), "winner is one of the concepts");
check((s?.themes.length ?? 0) > 0 && (s?.segments.length ?? 0) > 0, "themes and segments present");
check(/QUOTE ONLY/.test(buildBrief("real", input)) && /Do NOT confirm/.test(buildBrief("real", input)), "real-shopper step is quote only");
check(/Do NOT launch/.test(buildBrief("ads", input)), "ad step never launches");
check(/DRAFT/.test(buildBrief("design", input)), "design step stays a draft");
check(/Concept A \(Build-Your-Own Crunch Bar\) and Concept B/.test(buildBrief("ads", input)), "ad test uses the top 2 concepts");

let threw = false;
try {
  await runStep("design", { ...input, concepts: SAMPLE_CONCEPTS.slice(0, 1) });
} catch {
  threw = true;
}
check(threw, "needs at least 2 concepts");

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
