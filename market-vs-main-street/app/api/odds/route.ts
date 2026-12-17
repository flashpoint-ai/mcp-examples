import { NextResponse } from "next/server";
import { getMarket, guessSource, type MarketSource } from "@/lib/markets";

// Free: reads public market data. No Flashpoint call.
//   GET /api/odds?source=polymarket&id=<slug or link>
//   GET /api/odds?source=kalshi&id=<ticker>
//   GET /api/odds?source=sample&id=sample-gas
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const id = q.get("id")?.trim() ?? "";
  const source = (q.get("source") as MarketSource | null) ?? (id ? guessSource(id) : "sample");
  try {
    return NextResponse.json(await getMarket(source, id));
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}
