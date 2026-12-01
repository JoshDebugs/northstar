import { NextRequest, NextResponse } from "next/server";
import { dismissInsight, listInsights } from "@/lib/db";
import { runCorrelations } from "@/lib/brain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ insights: listInsights() });
}

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  if (b.action === "dismiss" && b.id) {
    dismissInsight(b.id);
    return NextResponse.json({ ok: true });
  }
  // default: re-run the correlation engine
  const insights = runCorrelations();
  return NextResponse.json({ ok: true, insights });
}
