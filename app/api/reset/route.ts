import { NextRequest, NextResponse } from "next/server";
import { wipeAll } from "@/lib/db";
import { generateSeed } from "@/lib/seed";

export const runtime = "nodejs";

/** The kill switch. Wipes everything. Optionally reseeds demo data. */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  wipeAll();
  if (b.reseed) {
    const stats = generateSeed();
    return NextResponse.json({ ok: true, reseeded: stats });
  }
  return NextResponse.json({ ok: true });
}
