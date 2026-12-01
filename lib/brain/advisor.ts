import "server-only";
import { getSettings, listEntities, listEvents } from "../db";
import {
  dailySeries,
  personStats,
  projectStats,
  readinessScore,
  trend,
} from "../analytics";
import { relativeTime, round } from "../utils";
import { buildContext, toneInstruction } from "./context";
import { chat, hasKey, type ChatTurn } from "./claude";

export interface AdvisorReply {
  content: string;
  citations: string[];
  engine: "claude" | "heuristic";
}

export async function askAdvisor(
  question: string,
  history: ChatTurn[] = [],
): Promise<AdvisorReply> {
  const settings = getSettings();

  if (hasKey()) {
    try {
      const context = buildContext(45);
      const system = `You are NorthStar, the user's personal life OS and advisor. You have watched their entire life and remember everything. You are part therapist, part chief of staff, part brutally honest best friend. ${toneInstruction(settings.tone)}

CRITICAL RULES:
- Answer ONLY from the data provided about them. Never use population averages or generic advice.
- Always cite your evidence inline ("over the last 30 days you...", "your 3 most productive days all..."). Insight without their own data feels like a horoscope; insight with it feels like magic.
- If the data can't answer the question, say so plainly and tell them what to start logging.
- Be specific and concrete. Short paragraphs. End with the single most useful next step when relevant.

Here is everything you know about them:

${context}`;
      const messages: ChatTurn[] = [...history.slice(-8), { role: "user", content: question }];
      const content = await chat({ system, messages, maxTokens: 900, temperature: 0.7 });
      return { content, citations: [], engine: "claude" };
    } catch {
      // fall through to heuristic
    }
  }

  return { content: heuristicAdvisor(question), citations: [], engine: "heuristic" };
}

/** A genuinely useful offline answer: routes the question to real stats from the lake. */
function heuristicAdvisor(question: string): string {
  const q = question.toLowerCase();
  const all = listEvents();
  const series = dailySeries(all, 30);
  const lines: string[] = [];

  const ask = (...keys: string[]) => keys.some((k) => q.includes(k));

  if (ask("sleep", "tired", "rest", "energy")) {
    const t = trend(series, "sleepHours");
    const e = trend(series, "energy");
    if (t.avg !== null)
      lines.push(
        `Over the last 30 days you've averaged ${t.avg}h of sleep${t.delta !== null ? ` (${t.delta >= 0 ? "up" : "down"} ${Math.abs(t.delta)}h this week)` : ""}. Your energy is averaging ${e.avg ?? "?"}/10.`,
      );
  }
  if (ask("mood", "feel", "off", "down", "anxious", "happy")) {
    const m = trend(series, "mood");
    if (m.avg !== null)
      lines.push(
        `Your mood is averaging ${m.avg}/10${m.delta !== null && m.delta < -0.3 ? " and trending down this week — worth paying attention to" : m.delta && m.delta > 0.3 ? " and climbing" : ""}.`,
      );
  }
  if (ask("people", "friend", "social", "lonely", "who")) {
    const ps = personStats(all, listEntities("person"), series);
    const best = ps.filter((p) => p.moodLift !== null).sort((a, b) => (b.moodLift! - a.moodLift!))[0];
    if (best)
      lines.push(
        `${best.entity.name} is your biggest lift (mood ${best.moodLift! >= 0 ? "+" : ""}${best.moodLift} on days you connect). You last spoke ${best.lastContact ? relativeTime(best.lastContact) : "a while ago"}.`,
      );
  }
  if (ask("goal", "track", "5-year", "5 year", "future", "on track")) {
    const goals = listEntities("goal");
    const ps = projectStats(all, listEntities("project"));
    if (goals.length) lines.push(`You have ${goals.length} goal(s) on file: ${goals.slice(0, 3).map((g) => g.name).join("; ")}.`);
    const stale = ps.find((p) => p.staleDays !== null && p.staleDays > 10);
    if (stale)
      lines.push(
        `Honest flag: "${stale.entity.name}" has only ${Math.round(stale.minutes / 60)}h logged and hasn't moved in ${stale.staleDays} days. Real, or a fantasy you're holding onto?`,
      );
  }
  if (ask("habit", "focus", "productive", "best day")) {
    const w = trend(series, "workoutMinutes");
    const f = trend(series, "focus");
    if (f.avg !== null) lines.push(`Focus is averaging ${f.avg}/10; you log ~${Math.round(w.avg ?? 0)} min of movement a day.`);
  }

  if (lines.length === 0) {
    lines.push(
      `I read from your own history, not generic advice. Right now I have ${all.length} logged events to work with. Ask me about your sleep, mood, focus, people, habits, or goals — or capture more so the picture sharpens.`,
    );
  } else {
    lines.push("");
    lines.push("(Offline read from your data. Add an ANTHROPIC_API_KEY to unlock the full advisor.)");
  }
  return lines.join("\n");
}
