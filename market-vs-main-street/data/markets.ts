// Made-up markets for the demo. The odds are invented, not copied from any
// exchange, so the demo works with no network. Use live mode for real odds.
import type { Market } from "../lib/markets";

export const SAMPLE_MARKETS: Market[] = [
  {
    source: "sample",
    id: "sample-gas",
    question: "Will the US average price of regular gas be above $3.50 a gallon on March 31, 2027?",
    yesPct: 34,
    change24h: -2,
    volume: 1_240_000,
    endDate: "2027-03-31",
    audience: "US adults who drive at least once a week",
    note: "Sample market with made-up odds.",
  },
  {
    source: "sample",
    id: "sample-office",
    question: "Will most Fortune 100 companies require 4 or more office days a week by July 2027?",
    yesPct: 58,
    change24h: 3,
    volume: 410_000,
    endDate: "2027-07-01",
    audience: "Full-time office workers at companies with 1,000+ employees",
    note: "Sample market with made-up odds.",
  },
  {
    source: "sample",
    id: "sample-ai-coding",
    question: "Will more than half of professional developers use an AI coding agent every day by the end of 2027?",
    yesPct: 47,
    change24h: 1,
    volume: 690_000,
    endDate: "2027-12-31",
    audience: "Professional software developers in the US and Europe",
    note: "Sample market with made-up odds.",
  },
];
