# Flashpoint MCP examples

Small example apps built on the [Flashpoint](https://flashpoint.ai) MCP. Each app lives in its own repo, deploys to Vercel in one click, and opens in **demo mode**: made-up data, no wallet, no keys and no spend.

This repo is the index and the guide to using the MCP.

## Examples

| App | What it does | Repo |
| --- | --- | --- |
| **Desk to Field** | Enter a company or industry. Claude does the desk research (competitor sites, pricing, earnings calls, reviews, forums) and finds the hypotheses worth testing. Then a survey checks each one with real people. | [flashpoint-ai/desk-to-field](https://github.com/flashpoint-ai/desk-to-field) · [Live demo](https://desk-to-field.vercel.app) |
| **Concept Check** | Test creative or campaign concepts with real target shoppers before you pitch or launch. See how each market reacts and get a scorecard. | [flashpoint-ai/concept-check](https://github.com/flashpoint-ai/concept-check) · [Live demo](https://concept-check-public.vercel.app) |
| **Price Check** | Test 1 to 4 prices or tiers with target buyers before you launch. Get the price range people accept, the tier they'd pick, and why. | [flashpoint-ai/price-check](https://github.com/flashpoint-ai/price-check) · [Live demo](https://price-check-gold.vercel.app) |
| **Market vs Main Street** | Pull prediction-market odds from Polymarket or Kalshi, ask real people the same question, and see where they disagree and why. Reading odds is free. Not financial advice. | [flashpoint-ai/market-vs-main-street](https://github.com/flashpoint-ai/market-vs-main-street) · [Live demo](https://market-vs-main-street.vercel.app) |
| **Channel Check** | Enter a ticker. It pulls the latest SEC filings into a short data pack and lists what management claimed about customers, with every quote checked against the filing. Then a survey asks real customers whether they see the same thing, and you get a one-page quarterly update. Filings are free. Not investment advice. | [flashpoint-ai/channel-check](https://github.com/flashpoint-ai/channel-check) · [Live demo](https://channel-check-peach.vercel.app) |

## New to the Flashpoint MCP?

Add it to Claude Code with one line:

```bash
claude mcp add --transport http flashpoint https://api.flashpoint.ai/mcp
```

Read **[Using the Flashpoint MCP](./docs/MCP.md)** for setup, sign-in, the tools, payment, and which example fits your use case.

## Get started

1. Open an app's repo above and click **Deploy with Vercel** in its README.
2. Click through the demo. No setup needed.
3. When you're ready for real results, follow the "Go live" steps in that app's README.

## Resources

- [Using the Flashpoint MCP](./docs/MCP.md): setup, sign-in, tools, pricing and payment
- [Flashpoint docs](https://docs.flashpoint.ai)
- [Authentication and wallet setup](https://docs.flashpoint.ai/authentication)
- MCP endpoint: `https://api.flashpoint.ai/mcp`
- [Full docs for AI agents (llms-full.txt)](https://docs.flashpoint.ai/llms-full.txt)
- [Changelog](https://app.flashpoint.ai/changelog.txt)

## License

MIT. Each app repo has its own LICENSE file.
