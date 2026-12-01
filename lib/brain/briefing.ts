import "server-only";
import { getSettings, listEntities, listEvents, listInsights } from "../db";
import {
  dailySeries,
  habitStats,
  projectStats,
  readinessScore,
} from "../analytics";
import { dayKey, relativeTime } from "../utils";
import { buildContext, toneInstruction } from "./context";
import { complete, hasKey } from "./claude";

export interface Priority {
  text: string;
  pillar: string;
  reason?: string;
}

export interface Briefing {
  date: string;
  readiness: number;
  headline: string;
  lines: string[];
  priorities: Priority[];
  insight: string | null;
  engine: "claude" | "heuristic";
}

function buildPriorities(): Priority[] {
  const events = listEvents();
  const out: Priority[] = [];

  // Goals with due dates first
  for (const g of listEntities("goal")) {
    if (g.attributes.horizon === "short" || g.attributes.due) {
      out.push({ text: g.name, pillar: "craft", reason: "active goal" });
    }
  }
  // Stale-but-real projects
  for (const p of projectStats(events, listEntities("project"))) {
    if (p.staleDays !== null && p.staleDays >= 3 && p.staleDays < 30 && p.minutes > 120) {
      out.push({
        text: `Move "${p.entity.name}" forward`,
        pillar: "craft",
        reason: `idle ${p.staleDays}d`,
      });
    }
  }
  // Habits not yet done today
  const today = dayKey();
  for (const h of habitStats(events, listEntities("habit"))) {
    const doneToday = events.some(
      (e) => e.type === "habit" && e.entityIds.includes(h.entity.id) && dayKey(e.ts) === today,
    );
    if (!doneToday && h.last30 >= 6) {
      out.push({ text: h.entity.name, pillar: "mind", reason: `${h.streak}d streak on the line` });
    }
  }
  return out.slice(0, 3);
}

export async function generateBriefing(): Promise<Briefing> {
  const settings = getSettings();
  const all = listEvents();
  const series = dailySeries(all, 30);
  const readiness = readinessScore(series);
  const priorities = buildPriorities();
  const topInsight = listInsights().find((i) => i.kind === "correlation" || i.kind === "pattern");

  const today = series[series.length - 1];
  const sleep = today?.sleepHours ?? null;

  // Heuristic baseline (also the fallback)
  const lines: string[] = [];
  if (sleep !== null) {
    lines.push(
      sleep >= 7.5
        ? `You slept ${sleep}h — you're charged. Spend it on what matters.`
        : sleep >= 6
          ? `You got ${sleep}h. Decent, not full. Front-load the hard work before the dip.`
          : `Only ${sleep}h of sleep. Readiness is low — protect your focus and don't overcommit today.`,
    );
  } else {
    lines.push("No sleep logged yet — drop a quick note on how you rested.");
  }
  if (priorities.length) {
    lines.push(`Top of the list: ${priorities.map((p) => p.text).join(" · ")}.`);
  }
  if (topInsight) lines.push(topInsight.body);

  const heuristicHeadline =
    readiness >= 75 ? "You're running hot today." : readiness >= 50 ? "Steady. Build momentum." : "Low battery — be deliberate.";

  if (!hasKey()) {
    return {
      date: dayKey(),
      readiness,
      headline: heuristicHeadline,
      lines,
      priorities,
      insight: topInsight?.body ?? null,
      engine: "heuristic",
    };
  }

  // Claude-written briefing, grounded in the digest, in the user's chosen tone
  try {
    const context = buildContext(21);
    const system = `You are NorthStar, the user's personal life OS — a blend of chief of staff, sharp friend, and coach who has watched their whole life and remembers everything. ${toneInstruction(settings.tone)}
Write their morning briefing. Rules:
- Speak directly to them ("you"). No preamble, no "Good morning" header.
- 3 to 5 short punchy sentences, each on its own line.
- Ground every claim in their actual data. Cite it lightly ("over the last week...", "your 3 best days...").
- One line should surface a non-obvious pattern. One should name today's single most important focus.
- Never invent numbers not implied by the data.`;
    const prompt = `Here is everything about them:\n\n${context}\n\nReadiness today is ${readiness}/100. Write the briefing now.`;
    const text = await complete({ system, prompt, maxTokens: 400, temperature: 0.7 });
    const aiLines = text
      .split("\n")
      .map((l) => l.replace(/^[-•*]\s*/, "").trim())
      .filter(Boolean);
    return {
      date: dayKey(),
      readiness,
      headline: heuristicHeadline,
      lines: aiLines.length ? aiLines : lines,
      priorities,
      insight: topInsight?.body ?? null,
      engine: "claude",
    };
  } catch {
    return {
      date: dayKey(),
      readiness,
      headline: heuristicHeadline,
      lines,
      priorities,
      insight: topInsight?.body ?? null,
      engine: "heuristic",
    };
  }
}
