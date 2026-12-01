import "server-only";
import { replaceAll, wipeAll } from "./db";
import { runCorrelations } from "./brain/correlations";
import { DBShape, DEFAULT_SETTINGS, Entity, LifeEvent } from "./types";

const uid = () => globalThis.crypto.randomUUID();
const rnd = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const r1 = (n: number) => Math.round(n * 10) / 10;

function at(daysAgo: number, hour: number, min = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
}

/**
 * Generates ~35 days of realistic, internally-correlated life data so every
 * surface (dashboards, correlation engine, briefing, advisor) has signal.
 * Baked-in truths the Brain should rediscover:
 *   • more sleep → better next-day focus & mood
 *   • workout days → higher mood
 *   • low-sleep days → more doomscrolling
 *   • Rohan lifts you (and you've gone quiet on him) · Vikram drains you
 *   • "Ledger" side-project is stale and barely touched
 */
export function generateSeed() {
  const DAYS = 35;
  const entities: Entity[] = [];
  const events: LifeEvent[] = [];

  const mkEntity = (
    kind: Entity["kind"],
    name: string,
    attributes: Record<string, unknown> = {},
  ): Entity => {
    const e: Entity = {
      id: uid(),
      kind,
      name,
      attributes,
      createdAt: at(DAYS, 9),
      updatedAt: at(0, 9),
    };
    entities.push(e);
    return e;
  };

  // People
  const rohan = mkEntity("person", "Rohan", { how: "Cofounder & closest friend", role: "founder" });
  const aryan = mkEntity("person", "Aryan", { how: "Friend from college", role: "engineer" });
  const priya = mkEntity("person", "Priya", { how: "Mentor", role: "operator" });
  const vikram = mkEntity("person", "Vikram", { how: "Old business contact", role: "client" });
  const maya = mkEntity("person", "Maya", { how: "Partner", role: "partner" });

  // Projects
  const northstar = mkEntity("project", "NorthStar", { status: "active", note: "The life OS — main focus" });
  const ledger = mkEntity("project", "Ledger", { status: "drifting", note: "Fintech side idea" });

  // Habits & bad habits
  const gym = mkEntity("habit", "Gym", {});
  const reading = mkEntity("habit", "Reading", {});
  const meditation = mkEntity("habit", "Meditation", {});
  const deepwork = mkEntity("habit", "Deep work", {});
  const doomscroll = mkEntity("bad_habit", "Doomscrolling", {});

  // Goals
  mkEntity("goal", "Ship NorthStar to my first 100 users", { horizon: "short", due: dueIn(30) });
  mkEntity("goal", "Build a company that outlives me", { horizon: "long" });
  mkEntity("goal", "Be someone whose body keeps up with his ambition", { horizon: "long" });

  const mkEv = (
    e: Omit<LifeEvent, "id" | "createdAt" | "source"> & { source?: LifeEvent["source"] },
  ) => {
    events.push({ id: uid(), createdAt: e.ts, source: "seed", ...e } as LifeEvent);
  };

  // Pre-generate per-day sleep & caffeine so downstream metrics can depend on them
  const sleepArr: number[] = [];
  const caffArr: number[] = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const caff = Math.round(rnd(1, 4));
    caffArr[i] = caff;
    // sprint crunch around days 8-11 ago → worse sleep
    const crunch = i >= 8 && i <= 11 ? -1.4 : 0;
    const sleep = clamp(rnd(6.2, 8.4) + crunch - (caff >= 3 ? 0.5 : 0), 4.3, 9);
    sleepArr[i] = r1(sleep);
  }

  for (let i = DAYS - 1; i >= 0; i--) {
    const sleep = sleepArr[i];
    const prevSleep = sleepArr[i + 1] ?? sleep;
    const caffeine = caffArr[i];
    const didWorkout = Math.random() < (sleep >= 7 ? 0.7 : 0.4);
    const workoutMin = didWorkout ? Math.round(rnd(28, 62)) : 0;

    // mood/energy/focus correlated with sleep, workout, prev sleep
    const baseMood = 5 + (prevSleep - 6.8) * 0.7 + (didWorkout ? 0.8 : -0.2) + rnd(-0.7, 0.7);
    const energy = clamp(Math.round(4.5 + (sleep - 6.8) * 1.0 + rnd(-0.6, 0.9)), 2, 10);
    const focus = clamp(Math.round(4.5 + (prevSleep - 6.8) * 1.1 + (didWorkout ? 0.6 : 0) + rnd(-0.8, 0.8)), 2, 10);
    let mood = clamp(Math.round(baseMood), 2, 10);
    const stress = clamp(Math.round(7 - (sleep - 6.8) * 0.8 + rnd(-1, 1.2)), 1, 10);

    // Sleep event (logged in the morning)
    const quality = clamp(Math.round((sleep / 9) * 10 + rnd(-1, 1)), 2, 10);
    mkEv({
      ts: at(i, 7, 30),
      pillar: "body",
      type: "sleep",
      rawText: sleep < 6 ? `slept badly, only about ${sleep}h, woke up twice` : `slept ~${sleep}h, felt ${quality >= 7 ? "rested" : "ok"}`,
      structured: { hours: sleep, quality, wakeups: sleep < 6 ? 2 : 0 },
      entityIds: [],
    });

    // Morning coffee / breakfast
    mkEv({
      ts: at(i, 8, 15),
      pillar: "body",
      type: "meal",
      rawText: `${caffeine} coffee${caffeine > 1 ? "s" : ""} and ${pick(["3 eggs and toast", "oats with banana", "protein shake", "leftover rice"])}`,
      structured: { items: "breakfast", caffeineMg: caffeine * 95, calories: Math.round(rnd(300, 520)) },
      entityIds: [],
    });

    // Daily check-in
    mkEv({
      ts: at(i, 9, 0),
      pillar: "meta",
      type: "checkin",
      rawText: `feeling ${mood >= 7 ? "good" : mood <= 4 ? "off" : "fine"}, energy ${energy}/10`,
      structured: { mood, energy, focus, stress, motivation: clamp(mood + Math.round(rnd(-1, 1)), 1, 10) },
      entityIds: [],
      sentiment: (mood - 5.5) / 4,
    });

    // Workout
    if (didWorkout) {
      const kind = pick(["gym session", "run", "lift", "yoga", "long walk"]);
      mkEv({
        ts: at(i, 18, 0),
        pillar: "body",
        type: "workout",
        rawText: `${kind}, ${workoutMin} min`,
        structured: { kind, minutes: workoutMin, intensity: workoutMin > 45 ? "high" : "moderate" },
        entityIds: [],
        sentiment: 0.3,
      });
      mkEv({ ts: at(i, 18, 5), pillar: "mind", type: "habit", rawText: "gym done", structured: { name: "Gym", done: true }, entityIds: [gym.id] });
    }

    // Habits (probabilistic, conscientious person)
    if (Math.random() < 0.6) mkEv({ ts: at(i, 22, 0), pillar: "mind", type: "habit", rawText: "read before bed", structured: { name: "Reading", done: true }, entityIds: [reading.id] });
    if (Math.random() < 0.45) mkEv({ ts: at(i, 7, 50), pillar: "mind", type: "habit", rawText: "meditated 10 min", structured: { name: "Meditation", done: true }, entityIds: [meditation.id] });
    if (focus >= 6 && Math.random() < 0.7) mkEv({ ts: at(i, 11, 0), pillar: "mind", type: "habit", rawText: "deep work block", structured: { name: "Deep work", done: true }, entityIds: [deepwork.id] });

    // Bad habit: doomscrolling, spikes on low sleep / high stress
    if (Math.random() < (sleep < 6 ? 0.8 : stress >= 7 ? 0.55 : 0.2)) {
      mkEv({
        ts: at(i, 23, 30),
        pillar: "mind",
        type: "bad_habit",
        rawText: `doomscrolled for a while${sleep < 6 ? " because I was wired and couldn't sleep" : ""}`,
        structured: { count: 1, trigger: sleep < 6 ? "low sleep / wired" : stress >= 7 ? "stress" : "boredom" },
        entityIds: [doomscroll.id],
        sentiment: -0.3,
      });
    }

    // Craft work on NorthStar (regular), Ledger only early then stale
    if (Math.random() < 0.7) {
      const mins = Math.round(rnd(40, 180));
      mkEv({
        ts: at(i, 14, 0),
        pillar: "craft",
        type: "project_update",
        rawText: pick([`worked on NorthStar — ${["capture parser", "the Mirror view", "correlation engine", "onboarding"][Math.floor(Math.random() * 4)]}`, "shipped a NorthStar feature", "designing NorthStar screens"]),
        structured: { project: "NorthStar", minutes: mins, note: "build session" },
        entityIds: [northstar.id],
        sentiment: 0.4,
      });
    }
    if (i > 20 && Math.random() < 0.25) {
      mkEv({
        ts: at(i, 16, 0),
        pillar: "craft",
        type: "project_update",
        rawText: "poked at Ledger idea",
        structured: { project: "Ledger", minutes: Math.round(rnd(20, 50)), note: "exploration" },
        entityIds: [ledger.id],
        sentiment: 0.1,
      });
    }

    // Social interactions
    // Rohan: frequent early on, then goes quiet in the last ~18 days (triggers reconnect nudge)
    if (i > 18 && Math.random() < 0.4) {
      mkEv({
        ts: at(i, 13, 0),
        pillar: "people",
        type: "interaction",
        rawText: pick(["caught up with Rohan about GTM, great energy", "lunch with Rohan, talked strategy", "Rohan call — left feeling fired up"]),
        structured: { withName: "Rohan", topic: "the startup", vibe: 2 },
        entityIds: [rohan.id],
        sentiment: 0.6,
      });
      mood = clamp(mood + 1, 2, 10);
    }
    if (Math.random() < 0.18) {
      mkEv({
        ts: at(i, 17, 0),
        pillar: "people",
        type: "interaction",
        rawText: "call with Vikram, draining as usual, lots of back-and-forth",
        structured: { withName: "Vikram", topic: "contract", vibe: -2 },
        entityIds: [vikram.id],
        sentiment: -0.5,
      });
    }
    if (Math.random() < 0.2) mkEv({ ts: at(i, 20, 0), pillar: "people", type: "interaction", rawText: pick(["dinner with Maya", "evening with Maya, good talk"]), structured: { withName: "Maya", vibe: 1 }, entityIds: [maya.id], sentiment: 0.4 });
    if (Math.random() < 0.12) mkEv({ ts: at(i, 12, 0), pillar: "people", type: "interaction", rawText: "coffee with Aryan", structured: { withName: "Aryan", vibe: 1 }, entityIds: [aryan.id], sentiment: 0.3 });
    if (i % 11 === 3) mkEv({ ts: at(i, 15, 0), pillar: "people", type: "interaction", rawText: "advice session with Priya, sharp as always", structured: { withName: "Priya", topic: "fundraising", vibe: 2 }, entityIds: [priya.id], sentiment: 0.5 });

    // Occasional journal entry (the rich signal)
    if (Math.random() < 0.22) {
      const good = mood >= 6;
      mkEv({
        ts: at(i, 22, 30),
        pillar: "mind",
        type: "journal",
        rawText: good
          ? "Solid day. Made real progress and felt clear-headed. When I sleep and move, everything else falls into place."
          : "Off day. Scattered, anxious about the launch, snapped at small things. I notice this happens when I'm short on sleep.",
        structured: { text: "journal" },
        entityIds: [],
        sentiment: good ? 0.6 : -0.5,
      });
    }

    // Dinner
    mkEv({
      ts: at(i, 20, 30),
      pillar: "body",
      type: "meal",
      rawText: pick(["chicken and rice", "biryani", "pasta", "salad and salmon", "takeout burger"]),
      structured: { items: "dinner", calories: Math.round(rnd(500, 900)), alcoholUnits: Math.random() < 0.2 ? Math.round(rnd(1, 3)) : 0 },
      entityIds: [],
    });
  }

  const db: DBShape = {
    version: 1,
    events,
    entities,
    insights: [],
    messages: [],
    settings: { ...DEFAULT_SETTINGS, tone: 72, onboarded: true, userName: "" },
    meta: { seeded: true },
  };

  replaceAll(db);
  runCorrelations();
  return { events: events.length, entities: entities.length };
}

function dueIn(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA");
}

export function resetAndSeed() {
  wipeAll();
  return generateSeed();
}
