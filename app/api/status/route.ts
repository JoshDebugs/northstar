import { NextResponse } from "next/server";
import { brainStatus } from "@/lib/brain";
import { isSeeded, listEntities, listEvents } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    brain: brainStatus(),
    seeded: isSeeded(),
    counts: { events: listEvents().length, entities: listEntities().length },
  });
}
