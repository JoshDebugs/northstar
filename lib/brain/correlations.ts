import "server-only";
import { listEntities, listEvents, replaceInsights } from "../db";
import type { Insight, Pillar } from "../types";
import {
  dailySeries,
  DayMetrics,
  habitStats,
  personStats,
  projectStats,
} from "../analytics";
import { pearson, relativeTime, round } from "../utils";

interface Draft {
  kind: Insight["kind"];
  pillar: Pillar;
  title: string;
  body: string;
  evidence: string[];
  confidence: number;
}

/** Pull two aligned numeric series for the same days (drop days missing either). */
function pair(series: DayMetrics[], a: keyof DayMetrics, b: keyof DayMetrics, lag = 0) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i + lag < series.length; i++) {
    const x = series[i][a];
    const y = series[i + lag][b];
    if (typeof x === "number" && typeof y === "number") {
      xs.push(x);
      ys.push(y);
    }
  }
  return { xs, ys, n: xs.length };
}

const direction = (r: number) => (r > 0 ? "rises with" : "drops as");

/** The Correlation Engine — hunts cross-pillar patterns and writes them as insights. */
export function runCorrelations(): Insight[] {
  const events = listEvents();
  const series = dailySeries(events, 45);
  const drafts: Draft[] = [];

  const hypotheses: {
    a: keyof DayMetrics;
    b: keyof DayMetrics;
    lag?: number;
    pillar: Pillar;
    phrase: (r: number) => { title: string; body: string };
  }[] = [
    {
      a: "sleepHours",
      b: "focus",
      lag: 1,
      pillar: "body",
      phrase: (r) => ({
        title: r > 0 ? "Sleep is fueling your focus" : "Sleep and focus are out of sync",
        body: `The day after you sleep more, your focus ${r > 0 ? "climbs" : "drops"}. This is one of your strongest levers.`,
      }),
    },
    {
      a: "sleepHours",
      b: "mood",
      lag: 1,
      pillar: "body",
      phrase: (r) => ({
        title: "Your mood is downstream of your sleep",
        body: `Mood the next day ${direction(r)} your sleep. Protecting bedtime is protecting your headspace.`,
      }),
    },
    {
      a: "workoutMinutes",
      b: "mood",
      lag: 0,
      pillar: "body",
      phrase: () => ({
        title: "Movement reliably lifts your mood",
        body: "On days you move more, your mood is measurably higher — it's working, keep the reps.",
      }),
    },
    {
      a: "sleepHours",
      b: "badHabits",
      lag: 0,
      pillar: "mind",
      phrase: () => ({
        title: "Low sleep is a trigger for your bad habits",
        body: "Your bad-habit days cluster on low-sleep days. The loop starts the night before — fix sleep to break the chain.",
      }),
    },
    {
      a: "caffeine",
      b: "sleepHours",
      lag: 0,
      pillar: "body",
      phrase: () => ({
        title: "Caffeine may be costing you sleep",
        body: "Higher-caffeine days line up with shorter sleep that night. Worth pulling your last cup earlier.",
      }),
    },
    {
      a: "interactions",
      b: "mood",
      lag: 0,
      pillar: "people",
      phrase: (r) => ({
        title: r > 0 ? "People charge you up" : "Heavy social days drain you",
        body:
          r > 0
            ? "Your mood is higher on days with more connection. You're wired for it — don't isolate when you're low."
            : "On days packed with people, your mood dips. You recharge in solitude — protect it.",
      }),
    },
    {
      a: "alcohol",
      b: "energy",
      lag: 1,
      pillar: "body",
      phrase: () => ({
        title: "Alcohol is taxing your next day",
        body: "Energy the day after drinking runs lower. Small input, real cost.",
      }),
    },
    {
      a: "craftMinutes",
      b: "mood",
      lag: 0,
      pillar: "craft",
      phrase: () => ({
        title: "Building makes you happier",
        body: "Days you put real time into your craft show higher mood. Progress is medicine for you.",
      }),
    },
  ];

  for (const h of hypotheses) {
    const { xs, ys, n } = pair(series, h.a, h.b, h.lag ?? 0);
    const r = pearson(xs, ys);
    if (r === null || n < 6) continue;
    if (Math.abs(r) < 0.4) continue;
    const { title, body } = h.phrase(r);
    drafts.push({
      kind: "correlation",
      pillar: h.pillar,
      title,
      body,
      evidence: [
        `Correlation r=${round(r, 2)} across ${n} days${h.lag ? ` (next-day effect)` : ""}.`,
        `${cap(label(h.a))} → ${label(h.b)}.`,
      ],
      confidence: Math.min(0.95, Math.abs(r)),
    });
  }

  // People patterns
  const people = listEntities("person");
  for (const p of personStats(events, people, series)) {
    if (p.interactions >= 3 && p.moodLift !== null) {
      if (p.moodLift >= 1) {
        drafts.push({
          kind: "pattern",
          pillar: "people",
          title: `${p.entity.name} lifts you`,
          body: `Your mood runs noticeably higher on days you see ${p.entity.name}. Make more room for this one.`,
          evidence: [`Mood +${p.moodLift} vs baseline across ${p.interactions} interactions.`],
          confidence: 0.7,
        });
      } else if (p.moodLift <= -1) {
        drafts.push({
          kind: "pattern",
          pillar: "people",
          title: `${p.entity.name} drains you`,
          body: `Your mood dips around time with ${p.entity.name} — every time. Worth examining the dynamic.`,
          evidence: [`Mood ${p.moodLift} vs baseline across ${p.interactions} interactions.`],
          confidence: 0.7,
        });
      }
    }
    // Reconnect nudge for high-value people gone quiet
    if (p.moodLift !== null && p.moodLift > 0.5 && p.lastContact) {
      const days = (Date.now() - new Date(p.lastContact).getTime()) / 86400000;
      if (days >= 18) {
        drafts.push({
          kind: "nudge",
          pillar: "people",
          title: `Reach out to ${p.entity.name}`,
          body: `${p.entity.name} consistently boosts you, and you haven't connected in ${Math.round(days)} days. Send a message.`,
          evidence: [`Last contact ${relativeTime(p.lastContact)}; mood lift +${p.moodLift}.`],
          confidence: 0.6,
        });
      }
    }
  }

  // Project honesty mirror
  const projects = listEntities("project");
  for (const pr of projectStats(events, projects)) {
    if (pr.staleDays !== null && pr.staleDays >= 14 && pr.minutes < 300) {
      drafts.push({
        kind: "pattern",
        pillar: "craft",
        title: `Is "${pr.entity.name}" real, or a fantasy you're holding onto?`,
        body: `You've carried ${pr.entity.name} for a while but logged only ${Math.round(pr.minutes / 60)}h, and nothing in ${pr.staleDays} days. Either schedule real time this week or let it go honestly.`,
        evidence: [`${Math.round(pr.minutes / 60)}h total · ${pr.updates} sessions · idle ${pr.staleDays} days.`],
        confidence: 0.65,
      });
    }
  }

  // Habit → good-day
  const habits = listEntities("habit");
  const moodByDay = new Map(series.map((d) => [d.day, d.mood]));
  const baseMood = avgN(series.map((d) => d.mood));
  for (const h of habitStats(events, habits)) {
    if (h.last30 < 4) continue;
    const doneDays = new Set(
      events
        .filter((e) => e.type === "habit" && e.entityIds.includes(h.entity.id))
        .map((e) => e.ts.slice(0, 10)),
    );
    const moodsDone = avgN(series.filter((d) => doneDays.has(d.day)).map((d) => d.mood));
    if (moodsDone !== null && baseMood !== null && moodsDone - baseMood >= 0.8) {
      drafts.push({
        kind: "pattern",
        pillar: "mind",
        title: `"${h.entity.name}" is one of your keystone habits`,
        body: `Days you do ${h.entity.name}, your mood is meaningfully higher. This habit is pulling more weight than it looks.`,
        evidence: [`Mood +${round(moodsDone - baseMood, 1)} on ${h.entity.name} days.`],
        confidence: 0.7,
      });
    }
  }

  const insights: Insight[] = drafts
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 12)
    .map((d) => ({
      ...d,
      id: globalThis.crypto.randomUUID(),
      ts: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    }));

  replaceInsights(["correlation", "pattern", "nudge"], insights);
  return insights;
}

function avgN(xs: (number | null)[]): number | null {
  const v = xs.filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function label(k: keyof DayMetrics): string {
  const m: Partial<Record<keyof DayMetrics, string>> = {
    sleepHours: "sleep",
    workoutMinutes: "movement",
    badHabits: "bad habits",
    caffeine: "caffeine",
    craftMinutes: "deep work",
    interactions: "social contact",
  };
  return m[k] || String(k);
}
