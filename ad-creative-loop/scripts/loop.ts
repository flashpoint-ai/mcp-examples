// Run the ad loop from your terminal. Demo mode by default.
//   npm run loop
//   FLASHPOINT_MODE=live npm run loop   (reads WALLET_PRIVATE_KEY and caps from .env.local)
// Writes the rounds as JSON to ad-loop-result.json.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

// Load .env.local without extra packages.
if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const { runRound, ROUND_COST } = await import("../lib/loop");
const { SAMPLE } = await import("../data/sample");
type RoundResult = Awaited<ReturnType<typeof runRound>>["result"];

const history: RoundResult[] = [];
let conversationId: string | undefined;
let spent = 0;
console.log(`${SAMPLE.brand}: ${SAMPLE.rounds} rounds, ${SAMPLE.perRound} ads each (about ${ROUND_COST.toFixed(2)} USDC a round when live)\n`);

for (let i = 0; i < SAMPLE.rounds; i++) {
  let out;
  try {
    out = await runRound(SAMPLE, history, { conversationId });
  } catch (err) {
    console.log(`Stopped: ${err instanceof Error ? err.message : String(err)}`);
    break;
  }
  const r = out.result;
  history.push(r);
  conversationId = out.conversationId;
  spent += out.costUsdc;
  console.log(`Round ${r.round}${out.mode === "live" ? `  (${out.costUsdc.toFixed(2)} USDC)` : "  (demo)"}`);
  for (const s of [...r.scores].sort((a, b) => b.wouldClick - a.wouldClick)) {
    const ad = r.ads.find((a) => a.id === s.id)!;
    const bar = "#".repeat(Math.round(s.wouldClick / 4));
    console.log(`  ${s.id === r.winnerId ? ">" : " "} ${s.id.padEnd(5)} ${String(s.wouldClick).padStart(3)}% ${bar.padEnd(25)} "${ad.headline}"${ad.isControl ? "  [control]" : ""}`);
  }
  if (r.objections.length) console.log(`  Held back: ${r.objections.join("; ")}`);
  console.log("");
}

const last = history.at(-1);
if (last) {
  const w = last.ads.find((a) => a.id === last.winnerId)!;
  console.log(`Winner: "${w.headline}" ${w.body}`);
  console.log(`Total spent: ${spent.toFixed(2)} USDC`);
  writeFileSync("ad-loop-result.json", JSON.stringify({ brand: SAMPLE.brand, winner: w, rounds: history }, null, 2));
  console.log("Saved ad-loop-result.json");
}
