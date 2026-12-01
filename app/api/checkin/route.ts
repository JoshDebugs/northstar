import { NextRequest, NextResponse } from "next/server";
import { addEvent } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const now = new Date().toISOString();
  const events = [];
  const mood = Number(b.mood);
  events.push(
    addEvent({
      ts: now,
      pillar: "meta",
      type: "checkin",
      rawText: `Check-in · mood ${b.mood}, energy ${b.energy}, focus ${b.focus}`,
      structured: {
        mood: num(b.mood),
        energy: num(b.energy),
        focus: num(b.focus),
        stress: num(b.stress),
      },
      entityIds: [],
      source: "checkin",
      sentiment: Number.isFinite(mood) ? (mood - 5.5) / 4 : undefined,
    }),
  );
  if (b.sleepHours) {
    events.push(
      addEvent({
        ts: now,
        pillar: "body",
        type: "sleep",
        rawText: `slept ${b.sleepHours}h`,
        structured: { hours: num(b.sleepHours), quality: num(b.sleepQuality) ?? 6 },
        entityIds: [],
        source: "checkin",
      }),
    );
  }
  return NextResponse.json({ ok: true, events });
}

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};
