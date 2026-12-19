import { NextResponse } from "next/server";
import { runStep } from "@/lib/study";
import { getMode } from "@/lib/flashpoint";
import { getScenario } from "@/lib/scenarios";

// GET /api/feed?kind=local: the local taste read per market (demo mode only here;
// in live mode run the planning step and store its JSON).
// GET /api/feed: the latest concept scorecard as chart-ready JSON, for any
// dashboard or planning tool to store and draw. Live mode costs about 0.50 USDC
// per call, so it needs FEED_TOKEN as a bearer token plus the study's ids.

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const live = getMode() === "live";
  const token = process.env.FEED_TOKEN?.trim();
  if (live) {
    if (!token) return NextResponse.json({ error: "Set FEED_TOKEN to enable the live feed." }, { status: 503 });
    if (req.headers.get("authorization") !== `Bearer ${token}`) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const params = new URL(req.url).searchParams;
  // ?scenario=<name> picks a scenario from lib/scenarios.ts (demo data only).
  const sc = getScenario(params.get("scenario"));
  const base = { scenario: sc.id, ...sc.brief, cities: sc.cities, concepts: sc.concepts };
  if (params.get("kind") === "local") {
    if (live) return NextResponse.json({ error: "In live mode, store the JSON from the local taste step." }, { status: 501 });
    const r = await runStep("local", base);
    return NextResponse.json({ ...r.localTaste, mode: r.mode });
  }
  const surveyId = process.env.FEED_SURVEY_ID?.trim() || (live ? "" : "srv_demo_feed");
  const conversationId = process.env.FEED_CONVERSATION_ID?.trim() || (live ? "" : "conv_demo_feed");
  if (!surveyId || !conversationId) return NextResponse.json({ error: "Set FEED_SURVEY_ID and FEED_CONVERSATION_ID." }, { status: 503 });

  try {
    const r = await runStep("results", { ...base, surveyId, conversationId });
    if (!r.scorecard) return NextResponse.json({ error: "The agent reply had no scorecard.", text: r.text }, { status: 502 });
    return NextResponse.json({ ...r.scorecard, mode: r.mode, cost_usdc: r.costUsdc });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
