import { NextResponse } from "next/server";
import { runStep, POLL_STEPS, type PollInput, type PollStep } from "@/lib/poll";

// Paid in live mode (about 1.60 USDC for a full comparison). Free in demo mode.
export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ step: string }> }) {
  const { step } = await ctx.params;
  if (!POLL_STEPS.includes(step as PollStep)) return NextResponse.json({ error: `Unknown step "${step}".` }, { status: 404 });
  try {
    return NextResponse.json(await runStep(step as PollStep, (await req.json()) as PollInput));
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}
