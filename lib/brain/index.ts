import "server-only";
import { addEvent, upsertEntity } from "../db";
import type { LifeEvent } from "../types";
import { eventPillar } from "../utils";
import { parseCapture } from "./parser";
import { hasKey, DEFAULT_MODEL } from "./claude";

export { hasKey } from "./claude";
export { generateBriefing } from "./briefing";
export { askAdvisor } from "./advisor";
export { runCorrelations } from "./correlations";

export function brainStatus() {
  return { online: hasKey(), model: hasKey() ? DEFAULT_MODEL : null };
}

export interface CaptureResult {
  events: LifeEvent[];
  engine: "claude" | "heuristic";
}

/** The core loop: messy text in → structured, linked events out. */
export async function runCapture(raw: string, ts?: string): Promise<CaptureResult> {
  const { drafts, engine } = await parseCapture(raw);
  const events: LifeEvent[] = [];

  for (const d of drafts) {
    const entityIds: string[] = [];
    for (const ref of d.entities) {
      const ent = upsertEntity(ref.kind, ref.name);
      entityIds.push(ent.id);
    }
    const ev = addEvent({
      ts: ts ?? new Date().toISOString(),
      pillar: d.pillar ?? eventPillar(d.type),
      type: d.type,
      rawText: d.rawText || raw,
      structured: d.structured ?? {},
      entityIds,
      sentiment: d.sentiment,
      source: engine === "claude" ? "ai" : "manual",
    });
    events.push(ev);
  }

  return { events, engine };
}
