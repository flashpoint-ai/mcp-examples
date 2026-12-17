// Compare a prediction market with what real people expect, from your terminal.
//   npm run gap                                         sample market, demo answers
//   npm run gap -- --source polymarket --id <link or slug> --audience "..."
//   npm run gap -- --source kalshi --id <TICKER> --audience "..."
//   npm run gap -- --odds-only ...                      just read the odds (free)
//   npm run gap -- --json                               print JSON only (for agents and scripts)
// The poll is paid when FLASHPOINT_MODE=live (about 1.60 USDC). Writes gap-report.json.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const args = process.argv.slice(2);
const flag = (k: string) => args.includes(`--${k}`);
const opt = (k: string) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : undefined;
};

const { getMarket, guessSource } = await import("../lib/markets");
const { compare } = await import("../lib/poll");
const { SAMPLE_MARKETS } = await import("../data/markets");

const id = opt("id") ?? SAMPLE_MARKETS[0].id;
const source = (opt("source") ?? guessSource(id)) as "polymarket" | "kalshi" | "sample";
const json = flag("json");
const log = (...a: unknown[]) => !json && console.log(...a);

const market = await getMarket(source, id);
log(`${market.question}\n  Market (${market.source}): ${market.yesPct}% yes${market.note ? `\n  ${market.note}` : ""}`);

const audience = opt("audience") ?? market.audience;
let result;
if (flag("odds-only")) {
  log("\nOdds only. Nothing spent.");
} else if (!audience) {
  log('\nAdd --audience "who to ask" to poll Main Street.');
} else {
  log(`\nAsking Main Street: ${audience}...`);
  result = await compare({ market, audience, syntheticSize: opt("size") ? Number(opt("size")) : undefined });
  const r = result.report;
  if (r) {
    log(`\n${r.gap.sentence}`);
    if (r.gap.widest) log(`Widest gap: ${r.gap.widest.segment} at ${r.gap.widest.avgChance}% (${r.gap.widest.points > 0 ? "+" : ""}${r.gap.widest.points} vs market)`);
    for (const x of r.poll.reasons) log(`  ${x.side.padEnd(3)} ${String(x.pct).padStart(3)}%  ${x.reason}  "${x.quote}"`);
    log(`Would bet $10: ${r.poll.wouldBet.yes}% yes, ${r.poll.wouldBet.no}% no, ${r.poll.wouldBet.neither}% wouldn't`);
    log(`Spent: ${result.costUsdc.toFixed(2)} USDC (${result.steps[0].mode === "mock" ? "demo mode" : "live"})`);
  }
}

const out = { market, report: result?.report, costUsdc: result?.costUsdc ?? 0 };
writeFileSync("gap-report.json", JSON.stringify(out, null, 2));
if (json) console.log(JSON.stringify(out, null, 2));
else log("\nSaved gap-report.json");
