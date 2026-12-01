import { NextRequest, NextResponse } from "next/server";
import { addEvent } from "@/lib/db";
import { eventPillar } from "@/lib/utils";
import type { EventType } from "@/lib/types";

export const runtime = "nodejs";

/** Generic structured logger for quick-add forms (habit ticks, manual entries). */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  if (!b.type) return NextResponse.json({ error: "type required" }, { status: 400 });
  const type = b.type as EventType;
  const ev = addEvent({
    ts: b.ts ?? new Date().toISOString(),
    pillar: b.pillar ?? eventPillar(type),
    type,
    rawText: b.rawText ?? "",
    structured: b.structured ?? {},
    entityIds: Array.isArray(b.entityIds) ? b.entityIds : [],
    sentiment: b.sentiment,
    source: "manual",
  });
  return NextResponse.json({ ok: true, event: ev });
}
