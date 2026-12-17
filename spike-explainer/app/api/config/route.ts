import { NextResponse } from "next/server";
import { getMode } from "@/lib/flashpoint";
import { defaultLive } from "@/lib/watch";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ mode: getMode(), liveData: defaultLive(), maxPerSession: Number(process.env.MAX_USDC_PER_SESSION ?? 5) });
}
