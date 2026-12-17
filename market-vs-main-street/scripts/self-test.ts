// Checks the odds parsers (with recorded API answers), the gap math and the
// Flashpoint flow in demo mode. No network, no spend.
//   npm test
process.env.FLASHPOINT_MODE = "mock";
process.env.MOCK_DELAY_MS = "0";

import { fetchKalshi, fetchPolymarket, getMarket, guessSource, polymarketSlug } from "../lib/markets";
import { buildBrief, compare, computeGap, extractPoll } from "../lib/poll";
import { SAMPLE_MARKETS } from "../data/markets";

let failures = 0;
const check = (ok: boolean, msg: string) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${msg}`);
  if (!ok) failures++;
};

// 1. Polymarket: outcomes and prices arrive as JSON text (shape checked Dec 16, 2026).
const polyMarket = {
  question: "Will it rain on launch day?",
  slug: "will-it-rain-on-launch-day",
  outcomes: '["Yes", "No"]',
  outcomePrices: '["0.485", "0.515"]',
  volume: "1520334.12",
  volumeNum: 1520334.12,
  endDate: "2027-01-31T00:00:00Z",
  oneDayPriceChange: -0.012,
  closed: false,
  events: [{ slug: "launch-weather", title: "Launch weather" }],
};
const polyFetch = (async (input: string | URL) => {
  const url = new URL(String(input));
  if (url.pathname === "/markets") return Response.json(url.searchParams.get("slug") === polyMarket.slug ? [polyMarket] : []);
  if (url.pathname === "/events")
    return Response.json([
      {
        title: "Launch weather",
        markets: [
          { ...polyMarket, slug: "quiet", volumeNum: 10, outcomePrices: '["0.1", "0.9"]' },
          { ...polyMarket, slug: "busy", volumeNum: 9000, outcomePrices: '["0.62", "0.38"]' },
          { ...polyMarket, slug: "old", volumeNum: 99999, closed: true },
        ],
      },
    ]);
  return new Response("not found", { status: 404 });
}) as typeof fetch;

const p = await fetchPolymarket(polyMarket.slug, { fetchImpl: polyFetch });
check(p.yesPct === 48.5 && p.change24h === -1.2, `Polymarket: reads the Yes price from JSON text (${p.yesPct}%, ${p.change24h} today)`);
check(p.url === "https://polymarket.com/event/launch-weather", "Polymarket: links to the event page");
const ev = await fetchPolymarket("https://polymarket.com/event/launch-weather", { fetchImpl: polyFetch });
check(ev.yesPct === 62 && /3 markets|2 markets/.test(ev.note ?? ""), `Polymarket: an event link picks its busiest open market (${ev.yesPct}%)`);
check(polymarketSlug("https://polymarket.com/event/launch-weather/will-it-rain-on-launch-day?tid=1") === "will-it-rain-on-launch-day", "Polymarket: a market link resolves to its slug");

// 2. Kalshi: prices are dollar strings (shape checked Dec 16, 2026).
const kalshiFetch = (async (input: string | URL) => {
  const url = new URL(String(input));
  if (url.pathname.endsWith("/markets") && url.searchParams.get("event_ticker") === "KXDEMO-27")
    return Response.json({ markets: [{ ticker: "KXDEMO-27-A", title: "Demo event", yes_sub_title: "Above 3", last_price_dollars: "0.3400", volume_fp: "10" }, { ticker: "KXDEMO-27-C", title: "Demo event", yes_sub_title: "Above 4", last_price_dollars: "0.1200", volume_fp: "900" }] });
  if (url.pathname.endsWith("/markets")) return Response.json({ markets: [] });
  const t = url.pathname.split("/markets/")[1];
  const base = { event_ticker: "KXDEMO-27", title: "Demo event", status: "active", close_time: "2027-03-31T14:00:00Z", volume_fp: "48210.00" };
  if (t === "KXDEMO-27-A") return Response.json({ market: { ...base, ticker: t, yes_sub_title: "Above 3", last_price_dollars: "0.3400", previous_price_dollars: "0.3100", yes_bid_dollars: "0.3300", yes_ask_dollars: "0.3500" } });
  if (t === "KXDEMO-27-B") return Response.json({ market: { ...base, ticker: t, last_price_dollars: "0.0000", yes_bid_dollars: "0.2000", yes_ask_dollars: "0.2600" } });
  return new Response("{}", { status: 404 });
}) as typeof fetch;
const k = await fetchKalshi("kxdemo-27-a", { fetchImpl: kalshiFetch });
check(k.yesPct === 34 && k.change24h === 3, `Kalshi: last price as the chance (${k.yesPct}%, +${k.change24h} today)`);
const kb = await fetchKalshi("KXDEMO-27-B", { fetchImpl: kalshiFetch });
check(kb.yesPct === 23, `Kalshi: no trades yet uses the middle of bid and ask (${kb.yesPct}%)`);
let missing = "";
try {
  await fetchKalshi("NOPE", { fetchImpl: kalshiFetch });
} catch (e) {
  missing = String(e);
}
check(/no market/.test(missing), "Kalshi: an unknown ticker gives a clear error");
const kev = await fetchKalshi("https://kalshi.com/markets/kxdemo/demo-event/kxdemo-27", { fetchImpl: kalshiFetch });
check(kev.id === "KXDEMO-27-C" && kev.yesPct === 12, `Kalshi: an event link picks its busiest open market (${kev.id})`);
check(guessSource("https://polymarket.com/event/x") === "polymarket" && guessSource("KXDEMO-27-A") === "kalshi" && guessSource("sample-gas") === "sample", "guesses the source from what was pasted");

// 3. Gap math happens in code.
const g = computeGap(34, { avgChance: 57, segments: [{ segment: "A", avgChance: 40, n: 10 }, { segment: "B", avgChance: 78, n: 10 }] });
check(g.points === 23 && g.verdict === "more-bullish" && g.widest?.segment === "B", `gap: +23 points, more bullish, widest group B (${g.sentence})`);
check(computeGap(50, { avgChance: 47, segments: [] }).verdict === "agree", "gap: under 5 points counts as agreement");
check(computeGap(58, { avgChance: 39, segments: [] }).verdict === "more-bearish", "gap: below the market is more bearish");
check(extractPoll("no json here") === undefined, "a reply without JSON gives no poll (and no made-up gap)");

// 4. Flashpoint flow (demo mode) on every sample market.
for (const m of SAMPLE_MARKETS) {
  const x = await compare({ market: await getMarket("sample", m.id), audience: m.audience! });
  const r = x.report;
  check(
    x.costUsdc === 0 && x.steps.length === 4 && !!r && r.gap.market === m.yesPct && r.gap.points === Math.round((r.poll.avgChance - m.yesPct) * 10) / 10,
    `${m.id}: 4 steps, no spend, ${r?.gap.sentence}`,
  );
}

// 5. Safety in the briefs.
const input = { market: SAMPLE_MARKETS[0], audience: "drivers" };
const design = buildBrief("design", input);
check(/DRAFT/.test(design) && /never show respondents any odds/.test(design), "design step is a draft and never shows people the odds");
check(!design.includes(`${SAMPLE_MARKETS[0].yesPct}%`), "the market's number is not in the survey brief");
const real = buildBrief("real", input);
check(/QUOTE ONLY/.test(real) && /Do NOT confirm/.test(real), "real-people step is quote only");

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
