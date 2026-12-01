import { NextRequest, NextResponse } from "next/server";
import { getSettings, updateSettings } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ settings: getSettings() });
}

export async function PATCH(req: NextRequest) {
  const patch = await req.json().catch(() => ({}));
  return NextResponse.json({ ok: true, settings: updateSettings(patch) });
}
