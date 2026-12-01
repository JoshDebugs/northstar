import { NextRequest, NextResponse } from "next/server";
import { listEvents } from "@/lib/db";
import type { EventType, Pillar } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const events = listEvents({
    pillar: (sp.get("pillar") as Pillar) || undefined,
    type: (sp.get("type") as EventType) || undefined,
    entityId: sp.get("entityId") || undefined,
    limit: sp.get("limit") ? Number(sp.get("limit")) : undefined,
  });
  return NextResponse.json({ events });
}
