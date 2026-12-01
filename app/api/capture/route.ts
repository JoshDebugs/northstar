import { NextRequest, NextResponse } from "next/server";
import { runCapture } from "@/lib/brain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const text = (body.text ?? "").toString();
  if (!text.trim()) return NextResponse.json({ error: "text required" }, { status: 400 });
  const result = await runCapture(text, body.ts);
  return NextResponse.json(result);
}
