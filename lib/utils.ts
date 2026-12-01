import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { EntityKind, EventType, Pillar } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const clamp = (n: number, min = 0, max = 100) => Math.min(max, Math.max(min, n));
export const round = (n: number, d = 0) => {
  const f = 10 ** d;
  return Math.round(n * f) / f;
};

/* ----------------------------- dates ----------------------------- */

export const dayKey = (d: Date | string = new Date()) =>
  (typeof d === "string" ? new Date(d) : d).toLocaleDateString("en-CA"); // YYYY-MM-DD (local)

export function startOfDay(d: Date = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function lastNDays(n: number): string[] {
  const out: string[] = [];
  const base = startOfDay();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(d.getDate() - i);
    out.push(dayKey(d));
  }
  return out;
}

export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const m = Math.round(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function greeting(d = new Date()): string {
  const h = d.getHours();
  if (h < 5) return "still up";
  if (h < 12) return "good morning";
  if (h < 17) return "good afternoon";
  if (h < 22) return "good evening";
  return "good night";
}

/* ----------------------------- pillars ----------------------------- */

export interface PillarMeta {
  key: Pillar;
  label: string;
  tagline: string;
  color: string; // css var token
  icon: string; // lucide icon name
}

export const PILLAR_META: Record<Exclude<Pillar, "meta">, PillarMeta> = {
  body: { key: "body", label: "Body", tagline: "the physical machine", color: "var(--color-body)", icon: "Activity" },
  mind: { key: "mind", label: "Mind", tagline: "the inner world", color: "var(--color-mind)", icon: "BrainCircuit" },
  people: { key: "people", label: "People", tagline: "your relational world", color: "var(--color-people)", icon: "Users" },
  craft: { key: "craft", label: "Craft", tagline: "what you build", color: "var(--color-craft)", icon: "Hammer" },
};

export function pillarColor(p: Pillar): string {
  if (p === "meta") return "var(--color-accent)";
  return PILLAR_META[p].color;
}

export const EVENT_LABELS: Record<EventType, string> = {
  meal: "Meal",
  sleep: "Sleep",
  workout: "Movement",
  energy: "Energy",
  water: "Hydration",
  health: "Health marker",
  mood: "Mood",
  journal: "Journal",
  habit: "Habit",
  bad_habit: "Bad habit",
  focus: "Focus",
  interaction: "Connection",
  idea: "Idea",
  project_update: "Project",
  goal_progress: "Goal progress",
  checkin: "Check-in",
  note: "Note",
};

export const ENTITY_LABELS: Record<EntityKind, string> = {
  person: "Person",
  project: "Project",
  habit: "Habit",
  bad_habit: "Bad habit",
  goal: "Goal",
};

export function eventPillar(type: EventType): Pillar {
  if (["meal", "sleep", "workout", "energy", "water", "health"].includes(type)) return "body";
  if (["mood", "journal", "habit", "bad_habit", "focus"].includes(type)) return "mind";
  if (type === "interaction") return "people";
  if (["idea", "project_update", "goal_progress"].includes(type)) return "craft";
  return "meta";
}

/* Pearson correlation, returns null if insufficient/zero variance */
export function pearson(xs: number[], ys: number[]): number | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 4) return null;
  const x = xs.slice(0, n);
  const y = ys.slice(0, n);
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const a = x[i] - mx;
    const b = y[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  if (dx === 0 || dy === 0) return null;
  return num / Math.sqrt(dx * dy);
}
