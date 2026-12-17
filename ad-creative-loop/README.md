# Ad Creative Loop

**An agent writes ads, tests them with your audience, keeps the winner and tries again.** Each round, it fixes what held people back last time, and re-tests the last winner as a control so you can see the ads actually getting better. All through the [Flashpoint MCP](https://docs.flashpoint.ai).

It opens in **demo mode**: made-up data, no wallet, no network calls, no spend. You can deploy it and watch three rounds run in under a minute.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fflashpoint-ai%2Fmcp-examples%2Ftree%2Fmain%2Fad-creative-loop&project-name=ad-creative-loop&repository-name=ad-creative-loop)

> Demo data uses a fictional cold brew subscription, "Northpine". None of it is a real company, product or campaign.

---

## Deploy in one click

1. Click **Deploy with Vercel** above.
2. Pick a name and click **Deploy**. You don't need to set any variables.
3. Open your new URL and click **Run the whole loop**.

> Deployed demos send a `noindex` header (see `vercel.json`) so search engines skip them. Delete that file if you want yours indexed.

## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
npm run dev     # the web app at http://localhost:3000
npm run loop    # or run the loop in your terminal
npm test        # checks the whole loop in demo mode, no spend
```

`npm run loop` prints a leaderboard for each round and saves the result to `ad-loop-result.json`. It's the quickest way to use the loop from Claude Code, Cursor or a script.

## What one round does

| Step | What happens | MCP tool | Live cost (USDC) |
| --- | --- | --- | --- |
| 1. Write | Drafts new ads. Round 1 tries different angles. Later rounds start from the last winner and fix what held people back. | `chat` | 0.01 |
| 2. Design | Builds a short ad test: rate each ad on its own, then pick one. Draft only. | `tool_survey` | 0.50 |
| 3. Early read | AI personas matching your audience take the test in minutes | `panel` | up to 0.60 |
| 4. Score | Would-click, appeal and first choice per ad, what people liked, what held them back, and quotes, as JSON | `tool_survey` | 0.50 |

About **1.61 USDC per round**, so about 4.85 for 3 rounds. Prices are the public per-call prices for wallet agents in [llms.txt](https://flashpoint.ai/llms.txt).

From round 2 on, last round's winner is tested again as a **control**. If no new ad beats it, the app says so and the old winner stays in front. This keeps the loop honest when results are noisy.

The app always picks the winner from the scores itself (`lib/loop.ts`), so the leaderboard and the winner always agree.

## After the last round (optional)

| Step | What happens | MCP tool |
| --- | --- | --- |
| Confirm with real people | Quote to run the last ad test with real people from your audience. Quote only. | `tool_survey` |
| Plan a real ad test | A small Meta test of the top 2 ads, with budget and how to read it. Plan only. | `chat` |

Nothing is launched, published or charged by either step.

## Environment variables

None are needed for demo mode. See `.env.example` for the full list.

| Variable | What it does |
| --- | --- |
| `FLASHPOINT_MODE` | `mock` (default) or `live` |
| `WALLET_PRIVATE_KEY` | Live mode only. A test wallet with a little USDC on Base. |
| `LOOP_MAX_USDC` | The loop stops before any round that would take total spend past this. Default 5. |
| `MAX_USDC_PER_CALL`, `MAX_USDC_PER_SESSION` | Hard caps on the wallet itself. |

## Go live safely

1. Create a fresh wallet just for this app and put a small amount of USDC on Base in it.
2. In Vercel, open **Settings > Environment Variables** and add `FLASHPOINT_MODE` = `live`, `WALLET_PRIVATE_KEY` (mark it sensitive), and the caps.
3. Redeploy. Or put the same values in `.env.local` and use `npm run loop`.

The app signs in with the wallet and pays per call with [x402](https://docs.flashpoint.ai/authentication). It never launches ads, confirms a quote or recruits real people for you: those need your go-ahead inside Flashpoint.

**Protect a live deployment.** Anyone who can open the URL can spend from the wallet up to your caps. Turn on Vercel's Deployment Protection, or keep live mode on your own computer.

## Make it yours

- **Your product and audience:** change them in the app, or set new defaults in `data/sample.ts`.
- **Your rules:** the "Rules for the writer" field goes into every writing prompt. Use it for tone, banned claims and must-use words.
- **More or fewer rounds:** 1 to 6 rounds, 2 to 6 ads per round.

## API

| Endpoint | Returns |
| --- | --- |
| `POST /api/round` | Runs the next round. Body: `{ brief, history, conversationId? }`. Returns the round, every call and its brief, and the cost. |
| `POST /api/extra/real` or `/api/extra/ads` | The optional quote or ad test plan. |
| `GET /api/feed` | Demo mode: the sample loop's rounds and winner as JSON. In live mode, store your own run's JSON instead. |

## Project layout

```
app/
  page.tsx            the one-page UI
  loop-view.tsx       round leaderboards, the climb chart and the winner's history
  api/round/          runs one round
  api/extra/[kind]/   the optional real-people quote and ad test plan
  api/feed/           demo loop as JSON
lib/
  flashpoint.ts       MCP client: mock mode, or live with wallet sign-in + x402 and spend caps
  loop.ts             the prompts, parsing and round logic
  mock.ts             demo answers (made-up data)
data/sample.ts        sample brief
scripts/loop.ts       run the loop in your terminal (npm run loop)
scripts/self-test.ts  runs the whole loop in demo mode (npm test)
```

## Known gaps

- Text ads only for now. Picture ads would need image questions in the test.
- The `chat` and `panel` argument names (`brief`; `action: "create_and_run"`, `size`, `survey_id`) come from the docs, not a live run yet. Check the MCP's `tools/list` before your first live run.
- Synthetic panels can answer differently when a question is reworded. The control ad helps you spot noise, but confirm the final winner with real people before you spend on ads.

Issues and pull requests are welcome.

## License

[MIT](LICENSE)
