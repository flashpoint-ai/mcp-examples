import { NextResponse } from "next/server";
import { getMode } from "@/lib/flashpoint";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ mode: getMode(), maxPerSession: Number(process.env.MAX_USDC_PER_SESSION ?? 5), loopCap: Number(process.env.LOOP_MAX_USDC ?? 5) });
}
