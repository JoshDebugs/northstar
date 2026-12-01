/** NorthStar core domain types — the "event + entity" life lake. */

export type Pillar = "body" | "mind" | "people" | "craft" | "meta";

export const PILLARS: Exclude<Pillar, "meta">[] = ["body", "mind", "people", "craft"];

export type EventType =
  // body
  | "meal"
  | "sleep"
  | "workout"
  | "energy"
  | "water"
  | "health"
  // mind
  | "mood"
  | "journal"
  | "habit"
  | "bad_habit"
  | "focus"
  // people
  | "interaction"
  // craft
  | "idea"
  | "project_update"
  | "goal_progress"
  // meta
  | "checkin"
  | "note";

/** Everything that happens is an event, tagged to a pillar, optionally linked to entities. */
export interface LifeEvent {
  id: string;
  ts: string; // ISO — when it actually happened
  pillar: Pillar;
  type: EventType;
  rawText: string; // the original words captured
  structured: Record<string, unknown>; // parsed structured fields
  entityIds: string[]; // linked people / projects / habits / goals
  sentiment?: number; // -1..1, emotional valence of this event
  source: "manual" | "ai" | "import" | "checkin" | "seed";
  createdAt: string;
}

export type EntityKind = "person" | "project" | "habit" | "bad_habit" | "goal";

/** Durable nouns in your life: people, projects, habits, goals. */
export interface Entity {
  id: string;
  kind: EntityKind;
  name: string;
  attributes: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
}

/** A generated cross-pillar insight, always carrying its evidence. */
export interface Insight {
  id: string;
  ts: string;
  kind: "correlation" | "pattern" | "nudge" | "briefing";
  pillar: Pillar;
  title: string;
  body: string;
  evidence: string[];
  confidence: number; // 0..1
  createdAt: string;
  dismissed?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: string[];
  createdAt: string;
}

export interface Ocean {
  o: number; // openness 0..100
  c: number; // conscientiousness
  e: number; // extraversion
  a: number; // agreeableness
  n: number; // neuroticism
}

export interface Settings {
  userName: string;
  tone: number; // 0 = gentle coach .. 100 = brutally honest
  briefingHour: number;
  ocean: Ocean | null;
  values: string[];
  onboarded: boolean;
  aiModel: string;
}

export interface DBShape {
  version: number;
  events: LifeEvent[];
  entities: Entity[];
  insights: Insight[];
  messages: ChatMessage[];
  settings: Settings;
  meta: { lastBriefingDate?: string; lastInsightRun?: string; seeded?: boolean };
}

export const DEFAULT_SETTINGS: Settings = {
  userName: "",
  tone: 65,
  briefingHour: 7,
  ocean: null,
  values: [],
  onboarded: false,
  aiModel: "claude-opus-4-8",
};
