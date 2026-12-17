# Spike Explainer

**Charts show that interest jumped. Real people tell you why, and whether it will last.** Spike Explainer watches free public data (GitHub stars, Hacker News, worldwide news coverage, Wikipedia views) for sudden jumps. When something spikes, it asks people who match your audience what made them look, through the [Flashpoint MCP](https://docs.flashpoint.ai).

The spike check is free. Flashpoint is only called when there's something to explain.

It opens in **demo mode**: made-up numbers, no wallet, no network calls, no spend. Tick **Use live data** to pull real numbers from the free APIs (still no spend).

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fflashpoint-ai%2Fmcp-examples%2Ftree%2Fmain%2Fspike-explainer&project-name=spike-explainer&repository-name=spike-explainer)

> Demo data uses a made-up open-source project, "Driftwood". It is not a real product.

---

## Deploy in one click

1. Click **Deploy with Vercel** above.
2. Pick a name and click **Deploy**. You don't need to set any variables.
3. Open your new URL and click **Run the whole demo**.

> Deployed demos send a `noindex` header (see `vercel.json`) so search engines skip them. Delete that file if you want yours indexed.

## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
npm run dev       # the web app at http://localhost:3000
npm run watch     # the same check in your terminal
npm test          # spike math, source parsers and the Flashpoint flow, no network, no spend
```

## Use it from an agent

The spike check is a plain JSON endpoint and a terminal command, so an agent in Claude Code, Cursor or your own stack can poll it and only pay for Flashpoint when something happens.

```bash
# Free: is anything spiking? (GET, JSON)
curl "https://your-app.vercel.app/api/spikes?topic=Bun&hn=bun&wikipedia=Bun%20(software)&live=1"

# Same thing from the terminal, plus "ask people why" when there's a spike
npm run watch -- --live --topic "Bun" --hn "bun" --wikipedia "Bun (software)" --explain --json
```

`npm run watch` saves the full report to `spike-report.json`. Run it on a schedule (cron, a GitHub Action, Vercel Cron) to watch a topic every morning.

## The sources

| Source | What it counts per day | Key needed | Limits |
| --- | --- | --- | --- |
| GitHub | New stars on a repo | No (optional `GITHUB_TOKEN`) | 60 calls an hour without a token. Repos over 40,000 stars can't be counted by day. |
| Hacker News | Stories that mention your words | No | Generous ([HN Search API](https://hn.algolia.com/api)) |
| News (GDELT) | Worldwide news articles that match your words | No | One call every 5 seconds. Busy times can return "rate limited". |
| Wikipedia | Views of an English article, people only | No | Send a User-Agent that names your app (`SOURCE_USER_AGENT`) |

Each source is one small file in `lib/sources/` that returns one number per day. Adding a source (Reddit, Bluesky, App Store charts, YouTube) means writing one fetcher with the same shape.

**What counts as a spike:** yesterday is at least 3 times a normal day (the median of the earlier days), and the jump is big enough to matter for that source. Two Hacker News stories after a run of zeros is noise, not a spike. It's plain math in `lib/spike.ts`, no AI, so the same numbers always give the same answer. Change the threshold with `SPIKE_THRESHOLD`.

## Asking people why

| Step | What happens | MCP tool | Live cost (USDC) |
| --- | --- | --- | --- |
| 1. Draft | A short survey: did you notice it, where, why you looked, how you feel, what you'll do next, will you care in 3 months. Draft only. | `tool_survey` | 0.50 |
| 2. Early read | AI personas matching your audience answer in minutes | `panel` | up to 0.60 |
| 3. Explain | Why it spiked, who noticed, where, sentiment, lasting or fad, and what to do this week, as JSON | `tool_survey` | 0.50 |
| 4. Ask real people | Quote to run the same survey with real people, with how fast results come back. Quote only. | `tool_survey` | 0.50 |

About **1.60 USDC per spike explained**, plus 0.50 for the quote. Prices are the public per-call prices for wallet agents in [llms.txt](https://flashpoint.ai/llms.txt). Every brief is shown in the app under **Agent reply > Brief sent to Flashpoint**.

## Environment variables

None are needed for demo mode. See `.env.example` for the full list.

| Variable | What it does |
| --- | --- |
| `DATA_MODE` | `sample` (default) or `live` for the free APIs. The checkbox in the app overrides it per check. |
| `GITHUB_TOKEN` | Optional. Raises GitHub's limit to 5,000 calls an hour. |
| `SOURCE_USER_AGENT` | Optional. Names your app to Wikimedia and GDELT. |
| `SPIKE_THRESHOLD` | How many times a normal day counts as a spike. Default 3. |
| `FLASHPOINT_MODE` | `mock` (default) or `live` |
| `WALLET_PRIVATE_KEY` | Live mode only. A test wallet with a little USDC on Base. |
| `MAX_USDC_PER_CALL`, `MAX_USDC_PER_SESSION` | Spend caps for live mode. |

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
  spike-view.tsx         source charts and the explanation
  api/spikes/            free spike check (GET or POST, JSON)
  api/explain/[step]/    one Flashpoint step
lib/
  sources/               one fetcher per source, plus made-up sample data
  spike.ts               spike math
  watch.ts               fetch every source and check it
  explain.ts             the prompts and the explanation JSON
  flashpoint.ts          MCP client: mock mode, or live with wallet sign-in + x402 and spend caps
  mock.ts                demo answers (made-up data)
data/watch.ts            the sample watch
scripts/watch.ts         terminal command (npm run watch)
scripts/self-test.ts     npm test
```

## Known gaps

- The `panel` argument names (`action: "create_and_run"`, `size`, `survey_id`) come from the docs, not a live run yet. Check the MCP's `tools/list` before your first live run.
- Spikes are checked on whole days (UTC). A spike that starts this morning shows up tomorrow.

Issues and pull requests are welcome.

## License

[MIT](LICENSE)
