import { NextResponse } from "next/server";
import { runStep, STUDY_STEPS, type StudyInput, type StudyStep } from "@/lib/study";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ step: string }> }) {
  const { step } = await ctx.params;
  if (!STUDY_STEPS.includes(step as StudyStep)) {
    return NextResponse.json({ error: `Unknown step "${step}".` }, { status: 404 });
  }
  try {
    const input = (await req.json()) as StudyInput;
    return NextResponse.json(await runStep(step as StudyStep, input));
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}
