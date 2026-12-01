import type { Entity, LifeEvent } from "./types";
import { dayKey, lastNDays, pearson, round } from "./utils";

/**
 * Aggregations over the raw event stream. These are the shared substrate for
 * both the dashboards and the Brain. Structured-field conventions live here:
 *  sleep   -> { hours, quality(1-10), wakeups }
 *  meal    -> { items[], calories, protein, caffeineMg, alcoholUnits, water }
 *  workout -> { kind, minutes, intensity }
 *  checkin -> { mood, energy, focus, stress, motivation }
 *  mood/energy/focus -> single-metric variants of the above
 *  interaction -> { withName, topic, vibe(-2..2), minutes }
 *  project_update -> { project, minutes, status }
 */

export interface DayMetrics {
  day: string;
  sleepHours: number | null;
  sleepQuality: number | null;
  mood: number | null;
  energy: number | null;
  focus: number | null;
  stress: number | null;
  workoutMinutes: number;
  caffeine: number;
  alcohol: number;
  water: number;
  calories: number | null;
  meals: number;
  badHabits: number;
  goodHabits: number;
  interactions: number;
  craftMinutes: number;
  journalSentiment: number | null;
  hasData: boolean;
}

const num = (v: unknown): number | null =>
  typeof v === "number" && !Number.isNaN(v) ? v : null;

function avg(nums: (number | null)[]): number | null {
  const vals = nums.filter((n): n is number => n !== null);
  if (!vals.length) return null;
  return round(vals.reduce((a, b) => a + b, 0) / vals.length, 1);
}

export function dailySeries(events: LifeEvent[], days = 30): DayMetrics[] {
  const keys = lastNDays(days);
  const byDay = new Map<string, LifeEvent[]>();
  keys.forEach((k) => byDay.set(k, []));
  for (const e of events) {
    const k = dayKey(e.ts);
    if (byDay.has(k)) byDay.get(k)!.push(e);
  }

  return keys.map((day) => {
    const evs = byDay.get(day)!;
    const s = (type: string) => evs.filter((e) => e.type === type);
    const pick = (types: string[], field: string) =>
      avg(
        evs
          .filter((e) => types.includes(e.type))
          .map((e) => num((e.structured as Record<string, unknown>)[field])),
      );
    const sumField = (type: string, field: string) =>
      s(type).reduce(
        (acc, e) => acc + (num((e.structured as Record<string, unknown>)[field]) ?? 0),
        0,
      );

    const sleep = s("sleep");
    const m: DayMetrics = {
      day,
      sleepHours: sleep.length ? num(sleep[0].structured.hours) : null,
      sleepQuality: sleep.length ? num(sleep[0].structured.quality) : null,
      mood: pick(["checkin", "mood"], "mood"),
      energy: pick(["checkin", "energy"], "energy"),
      focus: pick(["checkin", "focus"], "focus"),
      stress: pick(["checkin", "mood"], "stress"),
      workoutMinutes: sumField("workout", "minutes"),
      caffeine: sumField("meal", "caffeineMg"),
      alcohol: sumField("meal", "alcoholUnits"),
      water: sumField("meal", "water") + sumField("water", "glasses"),
      calories: s("meal").length ? sumField("meal", "calories") : null,
      meals: s("meal").length,
      badHabits: s("bad_habit").reduce(
        (a, e) => a + (num(e.structured.count) ?? 1),
        0,
      ),
      goodHabits: s("habit").length,
      interactions: s("interaction").length,
      craftMinutes:
        sumField("project_update", "minutes") + sumField("goal_progress", "minutes"),
      journalSentiment: avg(s("journal").map((e) => num(e.sentiment))),
      hasData: evs.length > 0,
    };
    return m;
  });
}

/* ----- readiness: a single 0-100 score from sleep + energy + recent strain ----- */
export function readinessScore(series: DayMetrics[]): number {
  const today = series[series.length - 1];
  const sleep = today?.sleepHours ?? lastNonNull(series, "sleepHours") ?? 7;
  const energy = today?.energy ?? lastNonNull(series, "energy") ?? 6;
  const quality = today?.sleepQuality ?? 6;
  const sleepScore = Math.min(100, (sleep / 8) * 100);
  const score = sleepScore * 0.45 + (quality / 10) * 100 * 0.2 + (energy / 10) * 100 * 0.35;
  return Math.round(Math.max(15, Math.min(100, score)));
}

export function lastNonNull(series: DayMetrics[], key: keyof DayMetrics): number | null {
  for (let i = series.length - 1; i >= 0; i--) {
    const v = series[i][key];
    if (typeof v === "number") return v;
  }
  return null;
}

export interface Trend {
  current: number | null;
  previous: number | null;
  delta: number | null;
  avg: number | null;
}
export function trend(series: DayMetrics[], key: keyof DayMetrics): Trend {
  const vals = series.map((d) => d[key]).filter((v): v is number => typeof v === "number");
  const recent = vals.slice(-7);
  const prior = vals.slice(-14, -7);
  const a = (xs: number[]) => (xs.length ? xs.reduce((p, c) => p + c, 0) / xs.length : null);
  const current = a(recent);
  const previous = a(prior);
  return {
    current: current === null ? null : round(current, 1),
    previous: previous === null ? null : round(previous, 1),
    delta: current !== null && previous !== null ? round(current - previous, 1) : null,
    avg: a(vals) === null ? null : round(a(vals)!, 1),
  };
}

/* ----- habit streaks ----- */
export interface HabitStat {
  entity: Entity;
  streak: number;
  last30: number;
  lastDone: string | null;
}
export function habitStats(events: LifeEvent[], habits: Entity[]): HabitStat[] {
  const keys = lastNDays(30);
  return habits.map((h) => {
    const logged = new Set(
      events
        .filter((e) => e.type === "habit" && e.entityIds.includes(h.id))
        .map((e) => dayKey(e.ts)),
    );
    let streak = 0;
    for (let i = keys.length - 1; i >= 0; i--) {
      if (logged.has(keys[i])) streak++;
      else break;
    }
    const last30 = keys.filter((k) => logged.has(k)).length;
    const ev = events
      .filter((e) => e.type === "habit" && e.entityIds.includes(h.id))
      .sort((a, b) => (a.ts < b.ts ? 1 : -1))[0];
    return { entity: h, streak, last30, lastDone: ev?.ts ?? null };
  });
}

/* ----- social energy: how a person correlates with your mood that day ----- */
export interface PersonStat {
  entity: Entity;
  interactions: number;
  lastContact: string | null;
  avgVibe: number | null; // from logged vibe
  moodLift: number | null; // mood on days you saw them vs baseline
}
export function personStats(
  events: LifeEvent[],
  people: Entity[],
  series: DayMetrics[],
): PersonStat[] {
  const moodByDay = new Map(series.map((d) => [d.day, d.mood]));
  const baseline = (() => {
    const vals = series.map((d) => d.mood).filter((v): v is number => v !== null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  })();

  return people
    .map((p) => {
      const evs = events.filter(
        (e) => e.type === "interaction" && e.entityIds.includes(p.id),
      );
      const daysSeen = [...new Set(evs.map((e) => dayKey(e.ts)))];
      const moodsOnDays = daysSeen
        .map((d) => moodByDay.get(d) ?? null)
        .filter((v): v is number => v !== null);
      const vibes = evs
        .map((e) => (typeof e.structured.vibe === "number" ? (e.structured.vibe as number) : null))
        .filter((v): v is number => v !== null);
      const avgMoodSeen = moodsOnDays.length
        ? moodsOnDays.reduce((a, b) => a + b, 0) / moodsOnDays.length
        : null;
      return {
        entity: p,
        interactions: evs.length,
        lastContact: evs.sort((a, b) => (a.ts < b.ts ? 1 : -1))[0]?.ts ?? null,
        avgVibe: vibes.length ? round(vibes.reduce((a, b) => a + b, 0) / vibes.length, 1) : null,
        moodLift:
          avgMoodSeen !== null && baseline !== null ? round(avgMoodSeen - baseline, 1) : null,
      };
    })
    .sort((a, b) => b.interactions - a.interactions);
}

/* ----- project momentum ----- */
export interface ProjectStat {
  entity: Entity;
  updates: number;
  minutes: number;
  lastTouched: string | null;
  staleDays: number | null;
}
export function projectStats(events: LifeEvent[], projects: Entity[]): ProjectStat[] {
  return projects
    .map((p) => {
      const evs = events.filter(
        (e) =>
          (e.type === "project_update" || e.type === "idea") && e.entityIds.includes(p.id),
      );
      const minutes = evs.reduce(
        (a, e) => a + (typeof e.structured.minutes === "number" ? (e.structured.minutes as number) : 0),
        0,
      );
      const last = evs.sort((a, b) => (a.ts < b.ts ? 1 : -1))[0]?.ts ?? null;
      const staleDays = last
        ? Math.round((Date.now() - new Date(last).getTime()) / 86400000)
        : null;
      return { entity: p, updates: evs.length, minutes, lastTouched: last, staleDays };
    })
    .sort((a, b) => b.minutes - a.minutes);
}

/* ----- crude OCEAN inference from behavior (blends with quiz if present) ----- */
export function inferOcean(events: LifeEvent[], entities: Entity[]) {
  const ideas = events.filter((e) => e.type === "idea").length;
  const journals = events.filter((e) => e.type === "journal").length;
  const habits = events.filter((e) => e.type === "habit").length;
  const bad = events.filter((e) => e.type === "bad_habit").length;
  const social = events.filter((e) => e.type === "interaction").length;
  const negSentiment = events
    .filter((e) => typeof e.sentiment === "number" && (e.sentiment as number) < -0.2)
    .length;
  const total = Math.max(1, events.length);
  const scale = (n: number, k: number) => Math.round(Math.min(100, 30 + (n / k) * 60));
  return {
    o: scale(ideas + journals, total * 0.4),
    c: Math.round(Math.min(100, 30 + (habits / Math.max(1, habits + bad)) * 70)),
    e: scale(social, total * 0.3),
    a: 55,
    n: Math.round(Math.min(100, 25 + (negSentiment / total) * 90)),
  };
}
