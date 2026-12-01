import { NextResponse } from "next/server";
import { generateBriefing } from "@/lib/brain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const briefing = await generateBriefing();
  return NextResponse.json(briefing);
}
