// Runs the whole loop in mock mode and checks each round. No network, no spend.
//   npm test
process.env.FLASHPOINT_MODE = "mock";
process.env.MOCK_DELAY_MS = "0";

import { runRound, canAfford, parseScores, writeBrief, designBrief, extraBrief, ROUND_COST, type RoundResult, type Ad } from "../lib/loop";
import { SAMPLE } from "../data/sample";

let failures = 0;
const check = (ok: boolean, msg: string) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${msg}`);
  if (!ok) failures++;
};

const history: RoundResult[] = [];
let conversationId: string | undefined;
for (let i = 0; i < SAMPLE.rounds; i++) {
  const r = await runRound(SAMPLE, history, { conversationId });
  check(r.mode === "mock" && r.costUsdc === 0, `round ${r.result.round}: mock, no spend (${r.calls.map((c) => c.tool).join(", ")})`);
  check(r.result.ads.length === SAMPLE.perRound, `round ${r.result.round}: ${SAMPLE.perRound} ads tested`);
  history.push(r.result);
  conversationId = r.conversationId;
}

const [r1, r2, r3] = history;
check(!r1.ads.some((a) => a.isControl), "round 1 has no control");
check(r2.ads[0].isControl === true && r2.ads[0].id === r1.winnerId, "round 2 re-tests round 1's winner as the control");
check(r3.ads[0].isControl === true && r3.ads[0].id === r2.winnerId, "round 3 re-tests round 2's winner as the control");
check(r2.beatControl === true && r3.beatControl === true, "new ads beat the control in rounds 2 and 3");
const best = (r: RoundResult) => Math.max(...r.scores.map((s) => s.wouldClick));
check(best(r1) < best(r2) && best(r2) < best(r3), `would-click climbs: ${best(r1)}% > ${best(r2)}% > ${best(r3)}%`);
check(new Set(history.flatMap((r) => r.ads.filter((a) => !a.isControl).map((a) => a.id))).size === 10, "every new ad gets its own id");
check(/What held them back: a subscription feels like a trap/.test(writeBrief(SAMPLE, 2, 3, r1)), "round 2 writer gets round 1's objections");
check(/DRAFT/.test(designBrief(SAMPLE, 1, r1.ads)), "ad test stays a draft");
check(/Do not run, publish or buy/.test(writeBrief(SAMPLE, 1, 4)), "writer never runs ads");
const w = r3.ads.find((a) => a.id === r3.winnerId)!;
check(/QUOTE ONLY/.test(extraBrief("real", SAMPLE, w)) && /Do NOT confirm/.test(extraBrief("real", SAMPLE, w)), "real-people step is quote only");
check(/Do NOT launch/.test(extraBrief("ads", SAMPLE, w)), "ad test plan never launches");

// The winner is always the top would-click score, even if the agent names another.
const ads: Ad[] = [{ id: "R1-A", round: 1, headline: "a", body: "" }, { id: "R1-B", round: 1, headline: "b", body: "" }];
const fake = "```json\n" + JSON.stringify({ winnerId: "R1-A", scores: [{ id: "R1-A", wouldClick: 20, appeal: 30, firstChoice: 40 }, { id: "R1-B", wouldClick: 35, appeal: 40, firstChoice: 60 }] }) + "\n```";
check(parseScores(fake, ads)?.winnerId === "R1-B", "winner is recomputed from the scores");
check(parseScores("no json", ads) === undefined, "reply without JSON gives no scores");

// Spend cap: a round is only allowed if it fits under the cap.
check(canAfford(0, 5, "live") && canAfford(ROUND_COST * 2, 5, "live") && !canAfford(ROUND_COST * 3, 5, "live"), "cap of 5 USDC allows 3 rounds, not 4");
check(canAfford(100, 0, "mock"), "demo mode is never capped");

let threw = false;
try {
  await runRound(SAMPLE, history);
} catch {
  threw = true;
}
check(threw, "stops after the last round");

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
