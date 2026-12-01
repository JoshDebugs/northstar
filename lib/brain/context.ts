import "server-only";
import { listEntities, listEvents, getSettings } from "../db";
import {
  dailySeries,
  habitStats,
  inferOcean,
  personStats,
  projectStats,
  readinessScore,
  trend,
} from "../analytics";
import { relativeTime } from "../utils";

/** A compact, human-readable digest of the user's life used to ground the LLM. */
export function buildContext(days = 30): string {
  const events = listEvents({ since: daysAgoISO(days + 2) });
  const all = listEvents();
  const settings = getSettings();
  const series = dailySeries(all, days);
  const people = listEntities("person");
  const projects = listEntities("project");
  const habits = listEntities("habit");
  const goals = listEntities("goal");

  const L: string[] = [];
  L.push(`USER: ${settings.userName || "the user"}`);
  L.push(`AI TONE: ${toneWord(settings.tone)} (${settings.tone}/100, 100 = brutally honest)`);
  if (settings.ocean) {
    const o = settings.ocean;
    L.push(`PERSONALITY (Big Five 0-100): Openness ${o.o}, Conscientiousness ${o.c}, Extraversion ${o.e}, Agreeableness ${o.a}, Neuroticism ${o.n}`);
  } else {
    const o = inferOcean(all, [...people, ...projects, ...habits]);
    L.push(`PERSONALITY (inferred from behavior): Openness ${o.o}, Conscientiousness ${o.c}, Extraversion ${o.e}, Neuroticism ${o.n}`);
  }
  if (settings.values.length) L.push(`STATED VALUES: ${settings.values.join(", ")}`);

  L.push("");
  L.push(`LAST ${days} DAYS — readiness today ~${readinessScore(series)}/100.`);
  const metrics: [string, keyof (typeof series)[number], string][] = [
    ["Sleep", "sleepHours", "h"],
    ["Mood", "mood", "/10"],
    ["Energy", "energy", "/10"],
    ["Focus", "focus", "/10"],
    ["Workout", "workoutMinutes", "min/day"],
    ["Bad habits", "badHabits", "/day"],
  ];
  for (const [label, key, unit] of metrics) {
    const t = trend(series, key);
    if (t.avg === null) continue;
    const arrow = t.delta === null ? "" : t.delta > 0.2 ? " ↑" : t.delta < -0.2 ? " ↓" : " →";
    L.push(`  ${label}: avg ${t.avg}${unit} (7-day ${t.current ?? "?"}${arrow} vs prior ${t.previous ?? "?"})`);
  }

  if (habits.length) {
    L.push("");
    L.push("HABITS:");
    for (const h of habitStats(all, habits)) {
      L.push(`  - ${h.entity.name}: ${h.streak}-day streak, ${h.last30}/30 days`);
    }
  }

  if (people.length) {
    L.push("");
    L.push("PEOPLE (mood lift = avg mood on days seen vs your baseline):");
    for (const p of personStats(all, people, series).slice(0, 8)) {
      const lift = p.moodLift === null ? "?" : (p.moodLift > 0 ? "+" : "") + p.moodLift;
      L.push(
        `  - ${p.entity.name}: ${p.interactions}x, last ${p.lastContact ? relativeTime(p.lastContact) : "never"}, mood lift ${lift}`,
      );
    }
  }

  if (projects.length) {
    L.push("");
    L.push("PROJECTS:");
    for (const p of projectStats(all, projects)) {
      L.push(
        `  - ${p.entity.name}: ${Math.round(p.minutes / 60)}h logged across ${p.updates} sessions, last touched ${p.lastTouched ? relativeTime(p.lastTouched) : "never"}${p.staleDays && p.staleDays > 10 ? ` (STALE ${p.staleDays}d)` : ""}`,
      );
    }
  }

  if (goals.length) {
    L.push("");
    L.push("GOALS:");
    for (const g of goals) {
      L.push(`  - [${(g.attributes.horizon as string) || "goal"}] ${g.name}${g.attributes.due ? ` (due ${g.attributes.due})` : ""}`);
    }
  }

  const recent = events.slice(0, 24);
  if (recent.length) {
    L.push("");
    L.push("RECENT CAPTURES (newest first):");
    for (const e of recent) {
      L.push(`  ${relativeTime(e.ts)} [${e.pillar}/${e.type}] ${e.rawText.slice(0, 120)}`);
    }
  }

  return L.join("\n");
}

export function toneWord(tone: number): string {
  if (tone < 25) return "gentle and encouraging";
  if (tone < 50) return "warm but honest";
  if (tone < 75) return "direct and candid";
  return "blunt and brutally honest";
}

export function toneInstruction(tone: number): string {
  if (tone < 25)
    return "Be a kind, encouraging coach. Soften hard truths. Never make them feel guilty.";
  if (tone < 50) return "Be warm but honest. Name problems gently, always with a path forward.";
  if (tone < 75)
    return "Be direct and candid, like a sharp chief of staff. Don't sugarcoat, but stay on their side.";
  return "Be blunt and brutally honest, like a brilliant friend who refuses to let you lie to yourself. Call out self-deception directly. Still constructive — never cruel.";
}

function daysAgoISO(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}
