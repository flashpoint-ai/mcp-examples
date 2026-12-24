# Using the Flashpoint MCP

<!-- tagline:start (edit docs/tagline.md in flashpoint-ai/mcp-examples) -->
**[Flashpoint MCP](https://docs.flashpoint.ai):** Survey real people from any AI agent, and pay per call in USDC.

```bash
claude mcp add --transport http flashpoint https://api.flashpoint.ai/mcp
```
<!-- tagline:end -->

Flashpoint lets an AI agent ask real people (and synthetic panels) questions and get answers back as data: surveys, AI-moderated interviews, demographics and decks. This guide covers how to connect, sign in, pick a tool and pay. It isn't tied to any one example app.

- MCP endpoint: `https://api.flashpoint.ai/mcp`
- Full reference for agents: [llms-full.txt](https://docs.flashpoint.ai/llms-full.txt)
- Auth details: [docs.flashpoint.ai/authentication](https://docs.flashpoint.ai/authentication)

## 1. Connect

**Claude Code, Cursor or any MCP client**

In Claude Code, run the install line at the top of this page, then run `/mcp` and sign in. In other clients, add `https://api.flashpoint.ai/mcp` as an HTTP MCP server.

**Claude (desktop or claude.ai)**

Go to **Settings > Connectors**, add a custom connector, paste `https://api.flashpoint.ai/mcp`, and sign in.

ChatGPT connectors use the same URL and sign-in.

## 2. Sign in

There are two ways in. Pick the one that matches who is calling.

| | People (you, in a chat client) | Agents (code, no person present) |
| --- | --- | --- |
| How | Browser sign-in (OAuth), then pick your team | Sign a message with a wallet (EIP-191) |
| Token lasts | 24 hours, then sign in again | 1 hour, then sign again |
| Billing | Covered by your team's subscription | Pay per call with x402 (USDC on Base) |

**Wallet sign-in, step by step**

1. `POST /auth/wallet/challenge` returns `{ nonce, message_to_sign, expires_at }`.
2. Sign `message_to_sign` with `personal_sign`.
3. `POST /auth/wallet/token` with `{ address, nonce, signature }` returns a JWT.
4. Send it as `Authorization: Bearer <token>` on calls to `/mcp`.

No API key or account setup is needed. A user and team are created for the wallet the first time it signs in. Every example in this repo has a working version of this in `lib/flashpoint.ts`.

## 3. Tools

| Tool | What it does | USDC per call (wallet agents) |
| --- | --- | --- |
| `chat` | Plans a multi-step job, picks the tools, runs them and explains the result | 0.01 |
| `demographics` | Population stats for any location (US Census plus international) | 0.05 |
| `tool_survey` | Build, edit, launch, recruit for and analyze a survey, then export it | 0.50 |
| `tool_qual` | AI-moderated interviews: discussion guide, audience, fielding, themed results | 0.50 |
| `panel` | Synthetic panels of AI personas, or real paid respondents | 0.10 to 0.60, see below |
| `presentation` | A .pptx deck with editable charts | 0.25 |
| `payment_confirmation` | Pays for a real-respondent panel after you confirm the quote (wallet only) | The quoted amount |

`panel` actions: `synth_create` 0.50 (build a synthetic panel), `synth_run` 0.10 (run an existing synthetic panel through a survey), `synth_create_and_run` 0.60 (both in one call), `recruit` (real people from Prolific, Dynata or Cint) 0.50 plus the quoted respondent cost. These were renamed in December 2026 from `create`, `run` and `create_and_run`, so update older code.

Team tools like `company_context`, `shopify_stores` and `send_feedback` are free. Don't use the old names `get_demographics`, `create_panel` or `surveys_agent` in new code.

Prices come from [llms.txt](https://flashpoint.ai/llms.txt). Check there for the current list.

## 4. Paying with x402

Wallet agents pay per call with [x402](https://www.x402.org). There's no account balance and no invoice.

- Currency: USDC on Base (`eip155:8453`), 6 decimals, so `50000` = 0.05 USDC.
- The server answers a paid call with HTTP 402 and the price. Your client signs a USDC transfer and retries. Libraries like `@x402/fetch` do this for you.
- You pay only after a successful result. Failed calls aren't charged.

**Real people cost more, and you always see a quote first.**

1. `tool_survey` writes the survey.
2. `panel(action="recruit", survey_id=..., provider="prolific")` returns a quote.
3. Reply "confirm" in the same conversation. You get a payment intent.
4. `payment_confirmation(intent_id=...)` charges the quoted amount, and the panel launches.

Stop before step 3 and nothing beyond the small per-call fees is spent.

**Keep spend safe.** Use a fresh wallet with a small balance, and set caps. The examples here read `MAX_USDC_PER_CALL` and `MAX_USDC_PER_SESSION`, and they never confirm a quote for you.

## 5. What people build with it

| Use case | What you ask | Example |
| --- | --- | --- |
| **Price testing** | Which price or tier will buyers accept, and why? | [Price Check](https://github.com/flashpoint-ai/price-check) |
| **Test concepts, names or ads** | Which concept, name or ad wins with your audience? | [Concept Check](https://github.com/flashpoint-ai/concept-check) |
| **Survey real people** | What do customers, fans or voters actually expect, and why? | [Concept Check](https://github.com/flashpoint-ai/concept-check), [Market vs Main Street](https://github.com/flashpoint-ai/market-vs-main-street) |
| **Check desk research with people** | An AI agent researched a market. Which of its conclusions are actually true? | [Desk to Field](https://github.com/flashpoint-ai/desk-to-field) |
| **Check what a company claims** | Management says customers love it. Do they? | [Channel Check](https://github.com/flashpoint-ai/channel-check) |
| **Find local gaps** | What do people here want that no nearby place offers? | [Local Check](https://github.com/flashpoint-ai/local-check) |
| **Find answers people trust** | Which answer to a common search do people trust, and from whom? | [Search Question Check](https://github.com/flashpoint-ai/search-question-check) |
| **Plan an A/B test** | There are too many versions to test. Which few should run, and which ideas should people weigh in on first? | [A/B Test Calculator](https://github.com/flashpoint-ai/ab-test-calculator) |
| **Back up a sales brief** | What do this prospect's customers actually think? | [Prospect Brief](https://github.com/flashpoint-ai/prospect-brief) |
| **Follow up on reviews** | Reviewers complain about this. Does everyone else feel it too? | [Review Miner](https://github.com/flashpoint-ai/review-miner) |
| **Find out why something spiked** | Interest jumped yesterday. What made people look, and will it last? | [Spike Explainer](https://github.com/flashpoint-ai/spike-explainer) |
| **Improve an ad** | Which ad would people click, what holds them back, and does the next version fix it? | [Ad Creative Loop](https://github.com/flashpoint-ai/ad-creative-loop) |
| **Pay-per-call agents (x402)** | Let an agent buy answers on its own, with no account or API key | `lib/flashpoint.ts` in any example, run with `FLASHPOINT_MODE=live` |

Every example opens in demo mode first: made-up data, no wallet, no spend.
