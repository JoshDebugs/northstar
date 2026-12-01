import { NextResponse } from "next/server";
import { resetAndSeed } from "@/lib/seed";

export const runtime = "nodejs";

export async function POST() {
  const stats = resetAndSeed();
  return NextResponse.json({ ok: true, ...stats });
}
