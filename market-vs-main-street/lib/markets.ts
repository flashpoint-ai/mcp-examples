// Prediction-market odds, from free public APIs. No key, no spend.
//
//   Polymarket: https://gamma-api.polymarket.com/markets?slug=...
//   Kalshi:     https://api.elections.kalshi.com/trade-api/v2/markets/{ticker}
//
// Both answer without auth for market data. Every market ends up in one shape
// (Market below), so the poll and the gap math never care where odds came from.

import { SAMPLE_MARKETS } from "../data/markets";

export type MarketSource = "polymarket" | "kalshi" | "sample";

export type Market = {
  source: MarketSource;
  /** Polymarket slug, Kalshi ticker or sample id. */
  id: string;
  /** The yes/no question the market settles. */
  question: string;
  /** Market's chance of YES, 0 to 100. */
  yesPct: number;
  /** Change in the last 24 hours, in points, when the source gives it. */
  change24h?: number;
  /** Total traded, in USD (Polymarket) or contracts (Kalshi). */
  volume?: number;
  endDate?: string;
  url?: string;
  /** Who Flashpoint should ask. Samples carry one; for live markets you type it. */
  audience?: string;
  /** Anything the reader should know. */
  note?: string;
};

export type FetchOpts = { fetchImpl?: typeof fetch };

const POLY = "https://gamma-api.polymarket.com";
const KALSHI = process.env.KALSHI_API_BASE?.trim() || "https://api.elections.kalshi.com/trade-api/v2";

const userAgent = () => process.env.SOURCE_USER_AGENT?.trim() || "market-vs-main-street/0.1 (+https://github.com/flashpoint-ai/mcp-examples)";

async function getJson(url: string, opts: FetchOpts): Promise<unknown> {
  const res = await (opts.fetchImpl ?? fetch)(url, { headers: { accept: "application/json", "user-agent": userAgent() } });
  if (res.status === 429) throw new Error(`Rate limited by ${new URL(url).host}. Wait a bit and try again.`);
  if (res.status === 404) throw new Error(`${new URL(url).host} has no market with that id.`);
  if (!res.ok) throw new Error(`${new URL(url).host} answered HTTP ${res.status}.`);
  return res.json();
}

const num = (v: unknown): number | undefined => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
};
const pct = (p: number) => Math.round(p * 1000) / 10; // 0.4851 -> 48.5

/** Accepts a slug or a full polymarket.com URL ("/event/x" or "/market/x"). */
export function polymarketSlug(input: string): string {
  const s = input.trim();
  const m = s.match(/polymarket\.com\/(?:[a-z-]+\/)?(?:event|market)\/([^/?#]+)(?:\/([^/?#]+))?/i);
  return m ? (m[2] ?? m[1]) : s.replace(/^\/+|\/+$/g, "");
}

type PolyMarket = {
  question?: string;
  slug?: string;
  outcomes?: string | string[];
  outcomePrices?: string | string[];
  volume?: string | number;
  volumeNum?: number;
  endDate?: string;
  oneDayPriceChange?: number;
  lastTradePrice?: number;
  closed?: boolean;
  events?: { slug?: string; title?: string }[];
};

/** Polymarket stores outcomes and prices as JSON text: "[\"Yes\", \"No\"]". */
const list = (v: string | string[] | undefined): string[] => {
  if (Array.isArray(v)) return v;
  try {
    const j = JSON.parse(v ?? "[]");
    return Array.isArray(j) ? j.map(String) : [];
  } catch {
    return [];
  }
};

export function fromPolymarket(m: PolyMarket): Market {
  const outcomes = list(m.outcomes);
  const prices = list(m.outcomePrices).map(Number);
  const yes = outcomes.findIndex((o) => /^yes$/i.test(o));
  const p = prices[yes >= 0 ? yes : 0];
  if (!Number.isFinite(p)) throw new Error("Polymarket answered without a price for this market.");
  const change = num(m.oneDayPriceChange);
  const eventSlug = m.events?.[0]?.slug;
  return {
    source: "polymarket",
    id: m.slug ?? "",
    question: m.question ?? m.slug ?? "Polymarket market",
    yesPct: pct(p),
    change24h: change !== undefined ? pct(change) : undefined,
    volume: num(m.volumeNum) ?? num(m.volume),
    endDate: m.endDate,
    url: eventSlug ? `https://polymarket.com/event/${eventSlug}` : undefined,
    note: yes < 0 ? `Not a yes/no market. Showing the chance of "${outcomes[0]}".` : m.closed ? "This market is closed." : undefined,
  };
}

export async function fetchPolymarket(input: string, opts: FetchOpts = {}): Promise<Market> {
  const slug = polymarketSlug(input);
  if (!slug) throw new Error("Give a Polymarket market slug or link.");
  const byMarket = (await getJson(`${POLY}/markets?slug=${encodeURIComponent(slug)}`, opts)) as PolyMarket[];
  if (Array.isArray(byMarket) && byMarket[0]) return fromPolymarket(byMarket[0]);
  // An event link holds several markets. Take the busiest open one.
  const events = (await getJson(`${POLY}/events?slug=${encodeURIComponent(slug)}`, opts)) as { title?: string; markets?: PolyMarket[] }[];
  const markets = (Array.isArray(events) ? (events[0]?.markets ?? []) : []).filter((m) => !m.closed);
  if (!markets.length) throw new Error(`Polymarket has no open market called "${slug}".`);
  markets.sort((a, b) => (num(b.volumeNum) ?? num(b.volume) ?? 0) - (num(a.volumeNum) ?? num(a.volume) ?? 0));
  const m = fromPolymarket({ ...markets[0], events: [{ slug }] });
  return markets.length > 1 ? { ...m, note: `This event has ${markets.length} markets. Showing the busiest one; paste a market link to pick another.` } : m;
}

type KalshiMarket = {
  ticker?: string;
  event_ticker?: string;
  title?: string;
  yes_sub_title?: string;
  status?: string;
  close_time?: string;
  last_price_dollars?: string;
  previous_price_dollars?: string;
  yes_bid_dollars?: string;
  yes_ask_dollars?: string;
  volume_fp?: string | number;
};

export function fromKalshi(m: KalshiMarket): Market {
  const last = num(m.last_price_dollars) ?? 0;
  const bid = num(m.yes_bid_dollars);
  const ask = num(m.yes_ask_dollars);
  // Prefer the last trade; with no trades yet, use the middle of the order book.
  const p = last > 0 ? last : bid !== undefined && ask !== undefined && ask > 0 ? (bid + ask) / 2 : undefined;
  if (p === undefined) throw new Error("Kalshi has no trades or quotes for this market yet.");
  const prev = num(m.previous_price_dollars);
  const question = [m.title, m.yes_sub_title && m.title && !m.title.includes(m.yes_sub_title) ? `(${m.yes_sub_title})` : ""].filter(Boolean).join(" ") || m.yes_sub_title || m.ticker || "Kalshi market";
  return {
    source: "kalshi",
    id: m.ticker ?? "",
    question,
    yesPct: pct(p),
    change24h: prev !== undefined && prev > 0 && last > 0 ? pct(last - prev) : undefined,
    volume: num(m.volume_fp),
    endDate: m.close_time,
    url: m.event_ticker ? `https://kalshi.com/markets/${m.event_ticker.toLowerCase()}` : undefined,
    note: m.status && !["open", "active"].includes(m.status) ? `This market is ${m.status}.` : undefined,
  };
}

/** Accepts a ticker or a kalshi.com link (its last part is a market or event ticker). */
export const kalshiTicker = (input: string) => (input.trim().split(/[?#]/)[0].split("/").filter(Boolean).at(-1) ?? "").toUpperCase();

export async function fetchKalshi(input: string, opts: FetchOpts = {}): Promise<Market> {
  const t = kalshiTicker(input);
  if (!t) throw new Error("Give a Kalshi market ticker.");
  try {
    const body = (await getJson(`${KALSHI}/markets/${encodeURIComponent(t)}`, opts)) as { market?: KalshiMarket };
    if (body?.market) return fromKalshi(body.market);
  } catch (err) {
    if (!/no market/.test(String(err))) throw err;
  }
  // Maybe an event ticker: take its busiest open market.
  const ev = (await getJson(`${KALSHI}/markets?event_ticker=${encodeURIComponent(t)}&status=open&limit=100`, opts)) as { markets?: KalshiMarket[] };
  const markets = ev?.markets ?? [];
  if (!markets.length) throw new Error(`Kalshi has no market "${t}".`);
  markets.sort((a, b) => (num(b.volume_fp) ?? 0) - (num(a.volume_fp) ?? 0));
  const m = fromKalshi(markets[0]);
  return markets.length > 1 ? { ...m, note: `This event has ${markets.length} markets. Showing the busiest one (${m.id}); paste its market ticker to pick another.` } : m;
}

export async function getMarket(source: MarketSource, id: string, opts: FetchOpts = {}): Promise<Market> {
  if (source === "sample") {
    const m = SAMPLE_MARKETS.find((s) => s.id === id) ?? SAMPLE_MARKETS[0];
    return { ...m };
  }
  if (source === "polymarket") return fetchPolymarket(id, opts);
  if (source === "kalshi") return fetchKalshi(id, opts);
  throw new Error(`Unknown source "${source}". Use polymarket, kalshi or sample.`);
}

/** Guess the source from what someone pasted. */
export function guessSource(input: string): MarketSource {
  if (/polymarket\.com/i.test(input)) return "polymarket";
  if (/kalshi\.com/i.test(input) || /^[A-Z0-9]+-[A-Z0-9.-]+$/.test(input.trim())) return "kalshi";
  if (SAMPLE_MARKETS.some((m) => m.id === input.trim())) return "sample";
  return "polymarket";
}
