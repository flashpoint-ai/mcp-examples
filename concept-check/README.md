# Concept Check

**Live demo:** [concept-check-public.vercel.app](https://concept-check-public.vercel.app) (demo mode, made-up data, no spend)

**Test event concepts with your target shoppers before you pitch them.** An agent reads what each market likes, tests 2 to 4 concepts, and tells you which one wins and why, all through the [Flashpoint MCP](https://docs.flashpoint.ai).

It opens in **demo mode**: made-up data, no wallet, no network calls, no spend. You can deploy it and click through the whole flow in about two minutes.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fflashpoint-ai%2Fmcp-examples%2Ftree%2Fmain%2Fconcept-check&project-name=concept-check&repository-name=concept-check)

**Add the Flashpoint MCP to Claude Code:**

```bash
claude mcp add --transport http flashpoint https://api.flashpoint.ai/mcp
```

> Demo data uses a fictional snack brand, "Crunchwell", and four example markets. None of it is a real brand, client, retailer or campaign.

---

## Contents

- [Deploy in one click](#deploy-in-one-click)
- [Run it on your computer](#run-it-on-your-computer)
- [What it does](#what-it-does)
- [How each step maps to an MCP tool](#how-each-step-maps-to-an-mcp-tool)
- [Environment variables](#environment-variables)
- [Go live safely](#go-live-safely)
- [Make it yours](#make-it-yours)
- [The JSON feed](#the-json-feed)
- [Project layout](#project-layout)
- [Known gaps](#known-gaps)

---

## Deploy in one click

1. Click **Deploy with Vercel** above.
2. Pick a name and click **Deploy**. You don't need to set any variables.
3. Open your new URL and click **Run the whole demo**.

That's it. The app runs in demo mode until you choose to go live.


## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and click **Run the whole demo**.

To check the whole flow from the command line (demo mode, no spend):

```bash
npm test
```

No `.env.local` is needed for demo mode. Copy `.env.example` to `.env.local` only when you want to change a setting.

## What it does

| Question | What you get |
| --- | --- |
| What does each market want? | Who lives there, the music and vibe they'd stop for, what draws them in, and how they feel about in-store brand events, city by city. |
| How do people feel about each concept? | Positive, neutral and negative sentiment from people's own words, plus the feeling words they pick. This leads the scorecard. |
| Which concept wins? | Each concept is shown as a picture, rated (appeal, would stop by, would buy, new and different), then compared head to head. |
| Who does it work for? | The winner by segment, for example shoppers with kids vs. quick-trip shoppers. |
| Why? | Open-ended answers grouped into positive and negative themes, each with a quote. |
| How do we make it stronger? | Concrete fixes for the winner, often borrowed from the runner-up. |
| What do we say in the pitch? | One pitch line, a 4-slide deck and the scorecard as JSON. |

Synthetic results are a fast early read for choosing and fixing concepts. Confirm with real people before you quote numbers to a client. The app labels every result with its source.

## How each step maps to an MCP tool

Each step in the app is one call (or a few) to a Flashpoint MCP tool. The prompts live in `lib/study.ts`, so you can read exactly what the agent is asked.

| # | Step | MCP tool | What happens | Sends or charges anything? |
| --- | --- | --- | --- | --- |
| 1 | Read the local taste | `demographics` + `panel` | Demographics per market, then a short synthetic pulse on music, vibe, draws and sentiment | No real people |
| 2 | Design the concept test | `tool_survey` | Drafts a test with picture questions (image carousel, image comparison) and a "why" question | Draft only |
| 3 | Early read | `panel` | 20 to 200 synthetic shoppers matched to your audience take the test in minutes | No real people |
| 4 | Score the concepts | `tool_survey` | Sentiment, winner, scores, segments, themes with quotes, fixes, pitch line, JSON | Read only |
| 5 | Confirm with real shoppers | `tool_survey` | A quote for real people in your markets | Quote only |
| 6 | Ad test (optional) | `chat` | A plan for a small Meta ad test of the top 2 concepts | Plan only |
| 7 | Pitch slides (optional) | `presentation` | A 4-slide editable PowerPoint from the scorecard | No |

In live mode each call is paid per use in USDC. Check current prices in the [Flashpoint docs](https://docs.flashpoint.ai) or [llms.txt](https://flashpoint.ai/llms.txt). The defaults in `lib/flashpoint.ts` are only used to enforce your spend caps.

## Environment variables

All of them are optional. With none set, the app runs in demo mode.

| Variable | Default | What it does |
| --- | --- | --- |
| `FLASHPOINT_MODE` | `mock` | `mock` = made-up data, no network, no spend. `live` = real calls to the Flashpoint MCP. |
| `WALLET_PRIVATE_KEY` | empty | Live mode only. A wallet holding a small test balance of USDC on Base. Set it as a secret in Vercel or in `.env.local`. Never commit it. |
| `MAX_USDC_PER_CALL` | `1` | Live mode spend cap per tool call. |
| `MAX_USDC_PER_SESSION` | `5` | Live mode spend cap per server session. |
| `CONCEPT_IMAGE_BASE_URL` | empty | Public URL where your concept pictures are hosted, usually your Vercel URL. Picture questions need a reachable image for every option. |
| `FEED_TOKEN` | empty | Live mode only. Bearer token that protects `GET /api/feed`. |
| `FEED_SURVEY_ID` | empty | Live mode only. The survey the feed reads. |
| `FEED_CONVERSATION_ID` | empty | Live mode only. The conversation the feed reads. |
| `FLASHPOINT_MCP_URL` | `https://api.flashpoint.ai/mcp` | Override the MCP endpoint. |
| `FLASHPOINT_API_BASE` | `https://api.flashpoint.ai` | Override the API base used for wallet sign-in. |
| `NEXT_PUBLIC_THEME` | empty | Optional custom look. See [Make it yours](#make-it-yours). |
| `NEXT_PUBLIC_THEME_LOGO` | empty | Set to `1` to show `logo.svg` from your theme folder. |

## Go live safely

1. Create a fresh wallet just for this app and put a small amount of USDC on Base in it.
2. In Vercel, open **Settings > Environment Variables** and add:
   - `FLASHPOINT_MODE` = `live`
   - `WALLET_PRIVATE_KEY` = your test wallet's key (mark it sensitive)
   - `MAX_USDC_PER_CALL` and `MAX_USDC_PER_SESSION` = limits you're comfortable with
   - `CONCEPT_IMAGE_BASE_URL` = your deployment URL
3. Redeploy.

The app signs in with the wallet and pays per call with [x402](https://docs.flashpoint.ai/authentication). It stops when a cap is reached. It never confirms a quote, launches ads or recruits real people for you: those need your go-ahead inside Flashpoint.

**Protect a live deployment.** Anyone who can open the URL can spend from the wallet up to your caps. Turn on Vercel's Deployment Protection, or keep live mode on your own computer.

## Make it yours

- **Your concepts:** edit `data/concepts.ts` and replace the pictures in `public/concepts/`. PNG or JPG is the safest format for survey picture questions.
- **Your brief and markets:** change them in the app, or set new defaults in `data/concepts.ts` and `lib/study.ts` (`DEFAULT_CITIES`).
- **A whole new use case:** add a scenario (brief, concepts, wording, live-mode questions and demo answers; shape in `lib/scenario.ts`) and list it in `lib/scenarios.ts`. Open it with `?scenario=<id>`.
- **Your look:** set `NEXT_PUBLIC_THEME=<name>` and add `public/themes/<name>/theme.css` (and optionally `logo.svg` with `NEXT_PUBLIC_THEME_LOGO=1`). The `public/themes/` folder is git-ignored, so a client's brand never lands in your repo. CSS variables to override are at the top of `app/globals.css`.

## The JSON feed

| Endpoint | Returns |
| --- | --- |
| `GET /api/feed` | The latest concept scorecard as chart-ready JSON. Shape: `lib/scorecard.ts`. |
| `GET /api/feed?kind=local` | The local taste read per market (demo mode). Shape: `lib/local.ts`. |
| `POST /api/study/<step>` | Runs one step (`local`, `design`, `synthetic`, `results`, `real`, `ads`, `deck`). |

In live mode, call the feed with `Authorization: Bearer <FEED_TOKEN>`. Each call is a paid `tool_survey` read.

## Project layout

```
app/
  page.tsx            the one-page UI
  api/study/[step]/   runs one step of the flow
  api/feed/           scorecard and local taste as JSON
lib/
  flashpoint.ts       MCP client: mock mode, or live with wallet sign-in + x402 and spend caps
  study.ts            the prompt for each step
  mock.ts             demo answers for the default example (made-up data)
  scenario.ts         what a scenario holds
  scenarios.ts        the list of scenarios the app can switch between
  scorecard.ts        scorecard JSON shape and parser
  local.ts            local taste JSON shape and parser
data/concepts.ts      sample brief and concepts
public/concepts/      sample concept pictures
scripts/self-test.ts  runs the full flow in demo mode for every scenario (npm test)
```

## Known gaps

- The exact argument names for `demographics` (`location`) and `panel` (`action: "create_and_run"`, `size`, `survey_id`) come from the docs, not a live run yet. Check the MCP's `tools/list` before your first live run.
- It's not yet confirmed whether `tool_survey` accepts outside image URLs as `media_url`, or only images uploaded in the Flashpoint builder. If not, attach the pictures in the builder before fielding.

Issues and pull requests are welcome.

## License

[MIT](LICENSE)
