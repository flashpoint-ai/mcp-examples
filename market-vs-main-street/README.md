# Market vs Main Street

**Live demo:** [market-vs-main-street.vercel.app](https://market-vs-main-street.vercel.app) (demo mode, made-up data, no spend)

**Traders put a price on what will happen. Real people tell you what they expect, and why. The gap is the story.** Market vs Main Street pulls live odds from a prediction market (Polymarket or Kalshi), then asks people who match your audience the same question through the [Flashpoint MCP](https://docs.flashpoint.ai), and shows where they disagree.

Reading odds is free. Flashpoint is only called when you ask Main Street.

It opens in **demo mode**: made-up markets and answers, no wallet, no network calls, no spend. Pick **Polymarket** or **Kalshi** as the source to pull real odds (still no spend).

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fflashpoint-ai%2Fmcp-examples%2Ftree%2Fmain%2Fmarket-vs-main-street&project-name=market-vs-main-street&repository-name=market-vs-main-street)

**Add the Flashpoint MCP to Claude Code:**

```bash
claude mcp add --transport http flashpoint https://api.flashpoint.ai/mcp
```

> The three sample markets and their odds are made up. **Not financial advice, and not a trading tool.** The point is what people believe and why.

---

## Why this is useful

A market price tells you what traders think. It doesn't tell you what customers, voters, drivers or developers expect, or why. That gap matters if you:

- write about a forecast and want the human side ("traders say 34%, drivers say 57%, here's why"),
- plan around an event and need to know what your own customers expect, not just the odds,
- build an agent that watches markets and wants a reason, not just a number.

## Deploy in one click

1. Click **Deploy with Vercel** above.
2. Pick a name and click **Deploy**. You don't need to set any variables.
3. Open your new URL and click **Run the whole demo**.


## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
npm run dev       # the web app at http://localhost:3000
npm run gap       # the same comparison in your terminal
npm test          # odds parsers, gap math and the Flashpoint flow, no network, no spend
```

## Use it from an agent

```bash
# Free: the odds for any market, as JSON (GET)
curl "https://your-app.vercel.app/api/odds?source=polymarket&id=<market link or slug>"
curl "https://your-app.vercel.app/api/odds?source=kalshi&id=<ticker>"

# From the terminal: odds plus Main Street, JSON out
npm run gap -- --source polymarket --id <market link or slug> --audience "US adults who drive weekly" --json
npm run gap -- --source kalshi --id <ticker> --odds-only      # free, no poll
```

`npm run gap` saves the full report (market, poll and gap) to `gap-report.json`.

## The odds sources

| Source | What you paste | Key needed | Notes |
| --- | --- | --- | --- |
| [Polymarket](https://docs.polymarket.com) | A market or event link, or its slug | No | An event link with several markets picks the busiest open one. |
| [Kalshi](https://docs.kalshi.com) | A market ticker, or an event link | No (for market data) | Uses the last trade; with no trades yet, the middle of bid and ask. |

Both end up in one shape (`Market` in `lib/markets.ts`), so adding another market (Manifold, a sportsbook line, an analyst forecast) means writing one small fetcher.

## Asking Main Street

| Step | What happens | MCP tool | Live cost (USDC) |
| --- | --- | --- | --- |
| 1. Draft | A short survey: will it happen, your own chance (0 to 100), how sure, why, would you put $10 on it, what would change your mind. **People never see the odds.** Draft only. | `tool_survey` | 0.50 |
| 2. Early read | AI personas matching your audience answer in minutes | `panel` | up to 0.60 |
| 3. Compare | Main Street's number, splits by group, reasons on each side, as JSON | `tool_survey` | 0.50 |
| 4. Ask real people | Quote to run the same survey with real people. Quote only. | `tool_survey` | 0.50 |

About **1.60 USDC per market**, plus 0.50 for the quote. Prices are the public per-call prices for wallet agents in [llms.txt](https://flashpoint.ai/llms.txt). Every brief is shown in the app under **Agent reply > Brief sent to Flashpoint**.

**The gap is plain math, not AI:** Main Street's average estimate minus the market's chance, in `computeGap` (`lib/poll.ts`). Under 5 points counts as agreement. The model never sees the market's number, so it can't anchor on it.

## Environment variables

None are needed for demo mode. See `.env.example` for the full list.

| Variable | What it does |
| --- | --- |
| `FLASHPOINT_MODE` | `mock` (default) or `live` |
| `WALLET_PRIVATE_KEY` | Live mode only. A test wallet with a little USDC on Base. |
| `MAX_USDC_PER_CALL`, `MAX_USDC_PER_SESSION` | Spend caps for live mode. |
| `KALSHI_API_BASE` | Optional. Kalshi's public API base. |
| `SOURCE_USER_AGENT` | Optional. Names your app to the APIs. |

## Go live safely

1. Create a fresh wallet just for this app and put a small amount of USDC on Base in it.
2. In Vercel, open **Settings > Environment Variables** and add `FLASHPOINT_MODE` = `live`, `WALLET_PRIVATE_KEY` (mark it sensitive), and the caps.
3. Redeploy.

The app signs in with the wallet and pays per call with [x402](https://docs.flashpoint.ai/authentication). It never confirms a quote or recruits real people for you.

**Protect a live deployment.** Anyone who can open the URL can spend from the wallet up to your caps. Turn on Vercel's Deployment Protection, or keep live mode on your own computer.

## Project layout

```
app/
  page.tsx               the one-page UI
  gap-view.tsx           odds card and the gap view
  api/odds/              free odds (GET, JSON)
  api/poll/[step]/       one Flashpoint step
lib/
  markets.ts             Polymarket and Kalshi fetchers, one Market shape
  poll.ts                the prompts, the poll JSON and the gap math
  flashpoint.ts          MCP client: mock mode, or live with wallet sign-in + x402 and spend caps
  mock.ts                demo answers (made-up data)
data/markets.ts          the made-up sample markets
scripts/gap.ts           terminal command (npm run gap)
scripts/self-test.ts     npm test
```

## Known gaps

- The `panel` argument names (`action: "create_and_run"`, `size`, `survey_id`) come from the docs, not a live run yet. Check the MCP's `tools/list` before your first live run.
- Prediction markets are not available everywhere. Reading public odds is fine; this app never places a trade.
- Kalshi volume is in contracts, Polymarket volume in USD.

Issues and pull requests are welcome.

## License

[MIT](LICENSE)
