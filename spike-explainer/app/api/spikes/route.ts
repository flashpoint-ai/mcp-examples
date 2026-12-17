import { NextResponse } from "next/server";
import { checkWatch, watchFromParams } from "@/lib/watch";
import { SAMPLE_WATCH } from "@/data/watch";
import type { Watch } from "@/lib/sources/types";

// Free: only calls the public data APIs (or sample data). No Flashpoint calls, no spend.
//   GET  /api/spikes?topic=...&github=owner/repo&hn=...&news=...&wikipedia=...&live=1
//   POST /api/spikes  { watch, live }
export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function handle(watch: Watch, live?: boolean) {
  try {
    return NextResponse.json(await checkWatch(watch, { live }));
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  return handle(watchFromParams(p, SAMPLE_WATCH), p.has("live") ? p.get("live") !== "0" : undefined);
}

export async function POST(req: Request) {
  const body = (await req.json()) as { watch: Watch; live?: boolean };
  return handle(body.watch, body.live);
}
