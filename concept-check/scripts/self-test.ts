// Runs the whole flow in mock mode and checks the scorecard. No network, no spend.
//   npm test
process.env.FLASHPOINT_MODE = "mock";
process.env.MOCK_DELAY_MS = "0";

import { runStep, STUDY_STEPS, buildBrief, type StudyInput } from "../lib/study";
import { SAMPLE_BRIEF, SAMPLE_CONCEPTS } from "../data/concepts";
import { SCENARIOS, DEFAULT_SCENARIO } from "../lib/scenarios";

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

// Every scenario runs the whole flow in demo mode too.
for (const sc of SCENARIOS.filter((x) => x.id !== DEFAULT_SCENARIO.id)) {
  const si: StudyInput = { scenario: sc.id, ...sc.brief, cities: sc.cities, concepts: sc.concepts };
  for (const step of STUDY_STEPS) {
    const r = await runStep(step, si);
    if (r.costUsdc !== 0) check(false, `${sc.id} ${step}: no spend`);
    si.conversationId = r.conversationId;
    si.surveyId = r.surveyId;
    if (r.scorecard) si.scorecard = r.scorecard;
    if (r.localTaste) si.localTaste = r.localTaste;
  }
  const lt = si.localTaste;
  const cities = sc.cities.split(",").map((c) => c.trim());
  check(!!lt && lt.cities.map((c) => c.city).join() === cities.join(), `${sc.id}: local read covers its ${cities.length} cities`);
  check(!!lt && lt.cities.every((c) => c.sentiment.positive + c.sentiment.neutral + c.sentiment.negative === 100), `${sc.id}: city sentiment adds to 100`);
  const card = si.scorecard;
  check(!!card && card.results[0].concepts.every((c) => !c.sentiment || c.sentiment.positive + c.sentiment.neutral + c.sentiment.negative === 100), `${sc.id}: concept sentiment adds to 100`);
  check(!!card && card.results[0].concepts.map((c) => c.id).join() === sc.concepts.map((c) => c.id).join(), `${sc.id}: scorecard matches its concepts`);
  check(!!card && card.themes.every((t) => sc.concepts.some((c) => c.id === t.conceptId)), `${sc.id}: themes point at real concepts`);
  check(buildBrief("design", si).includes(sc.words.concepts) && !/pop-up/i.test(buildBrief("local", si)), `${sc.id}: briefs use its own words`);
  check(/Do NOT launch/.test(buildBrief("ads", si)) && /Do NOT confirm/.test(buildBrief("real", si)), `${sc.id}: still plan and quote only`);
}

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
