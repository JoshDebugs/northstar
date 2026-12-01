import "server-only";
import fs from "node:fs";
import path from "node:path";
import {
  DBShape,
  DEFAULT_SETTINGS,
  Entity,
  EntityKind,
  Insight,
  LifeEvent,
  Pillar,
  Settings,
  ChatMessage,
} from "./types";

/**
 * Local-first JSON "life lake".
 *
 * A single private file under /data holds every event, entity, insight and
 * setting. It's loaded once into memory and persisted atomically on write.
 * The repository surface below is intentionally storage-agnostic — swap this
 * module for Postgres + pgvector later without touching the rest of the app.
 */

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "northstar.json");

const EMPTY: DBShape = {
  version: 1,
  events: [],
  entities: [],
  insights: [],
  messages: [],
  settings: { ...DEFAULT_SETTINGS },
  meta: {},
};

let cache: DBShape | null = null;

function load(): DBShape {
  if (cache) return cache;
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<DBShape>;
      cache = {
        ...EMPTY,
        ...parsed,
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
        meta: { ...(parsed.meta ?? {}) },
      } as DBShape;
    } else {
      cache = structuredClone(EMPTY);
    }
  } catch {
    cache = structuredClone(EMPTY);
  }
  return cache;
}

function persist() {
  if (!cache) return;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_PATH + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2), "utf8");
  fs.renameSync(tmp, DB_PATH);
}

const uid = () => globalThis.crypto.randomUUID();
const now = () => new Date().toISOString();

/* --------------------------- Events --------------------------- */

export interface EventFilter {
  pillar?: Pillar;
  type?: LifeEvent["type"] | LifeEvent["type"][];
  entityId?: string;
  since?: string; // ISO
  until?: string;
  limit?: number;
}

export function listEvents(filter: EventFilter = {}): LifeEvent[] {
  const db = load();
  let out = db.events;
  if (filter.pillar) out = out.filter((e) => e.pillar === filter.pillar);
  if (filter.type) {
    const types = Array.isArray(filter.type) ? filter.type : [filter.type];
    out = out.filter((e) => types.includes(e.type));
  }
  if (filter.entityId) out = out.filter((e) => e.entityIds.includes(filter.entityId!));
  if (filter.since) out = out.filter((e) => e.ts >= filter.since!);
  if (filter.until) out = out.filter((e) => e.ts <= filter.until!);
  out = [...out].sort((a, b) => (a.ts < b.ts ? 1 : -1)); // newest first
  if (filter.limit) out = out.slice(0, filter.limit);
  return out;
}

export function addEvent(
  e: Omit<LifeEvent, "id" | "createdAt"> & { id?: string; createdAt?: string },
): LifeEvent {
  const db = load();
  const full: LifeEvent = {
    id: e.id ?? uid(),
    createdAt: e.createdAt ?? now(),
    ts: e.ts ?? now(),
    pillar: e.pillar,
    type: e.type,
    rawText: e.rawText ?? "",
    structured: e.structured ?? {},
    entityIds: e.entityIds ?? [],
    sentiment: e.sentiment,
    source: e.source ?? "manual",
  };
  db.events.push(full);
  persist();
  return full;
}

export function addEvents(events: Parameters<typeof addEvent>[0][]): LifeEvent[] {
  return events.map(addEvent);
}

/* --------------------------- Entities --------------------------- */

export function listEntities(kind?: EntityKind): Entity[] {
  const db = load();
  const out = kind ? db.entities.filter((e) => e.kind === kind) : db.entities;
  return [...out].sort((a, b) => (a.name > b.name ? 1 : -1));
}

export function getEntity(id: string): Entity | undefined {
  return load().entities.find((e) => e.id === id);
}

export function addEntity(
  kind: EntityKind,
  name: string,
  attributes: Record<string, unknown> = {},
): Entity {
  const db = load();
  const ent: Entity = {
    id: uid(),
    kind,
    name: name.trim(),
    attributes,
    createdAt: now(),
    updatedAt: now(),
  };
  db.entities.push(ent);
  persist();
  return ent;
}

/** Find an existing entity by (kind, fuzzy name) or create it. The backbone of capture. */
export function upsertEntity(
  kind: EntityKind,
  name: string,
  attributes: Record<string, unknown> = {},
): Entity {
  const db = load();
  const norm = name.trim().toLowerCase();
  const existing = db.entities.find(
    (e) => e.kind === kind && e.name.toLowerCase() === norm,
  );
  if (existing) {
    existing.attributes = { ...existing.attributes, ...attributes };
    existing.updatedAt = now();
    persist();
    return existing;
  }
  return addEntity(kind, name, attributes);
}

export function updateEntity(id: string, patch: Partial<Entity>): Entity | undefined {
  const db = load();
  const ent = db.entities.find((e) => e.id === id);
  if (!ent) return undefined;
  Object.assign(ent, patch, { updatedAt: now() });
  persist();
  return ent;
}

export function deleteEntity(id: string) {
  const db = load();
  db.entities = db.entities.filter((e) => e.id !== id);
  db.events.forEach((ev) => (ev.entityIds = ev.entityIds.filter((x) => x !== id)));
  persist();
}

/* --------------------------- Insights --------------------------- */

export function listInsights(includeDismissed = false): Insight[] {
  const db = load();
  const out = includeDismissed ? db.insights : db.insights.filter((i) => !i.dismissed);
  return [...out].sort((a, b) => b.confidence - a.confidence);
}

export function replaceInsights(kinds: Insight["kind"][], next: Insight[]) {
  const db = load();
  db.insights = db.insights.filter((i) => !kinds.includes(i.kind) || i.dismissed);
  db.insights.push(...next);
  db.meta.lastInsightRun = now();
  persist();
}

export function addInsight(i: Omit<Insight, "id" | "createdAt">): Insight {
  const db = load();
  const full: Insight = { ...i, id: uid(), createdAt: now() };
  db.insights.push(full);
  persist();
  return full;
}

export function dismissInsight(id: string) {
  const db = load();
  const i = db.insights.find((x) => x.id === id);
  if (i) i.dismissed = true;
  persist();
}

/* --------------------------- Chat --------------------------- */

export function listMessages(limit = 50): ChatMessage[] {
  const db = load();
  return db.messages.slice(-limit);
}

export function addMessage(m: Omit<ChatMessage, "id" | "createdAt">): ChatMessage {
  const db = load();
  const full: ChatMessage = { ...m, id: uid(), createdAt: now() };
  db.messages.push(full);
  persist();
  return full;
}

export function clearMessages() {
  const db = load();
  db.messages = [];
  persist();
}

/* --------------------------- Settings + meta --------------------------- */

export function getSettings(): Settings {
  return load().settings;
}

export function updateSettings(patch: Partial<Settings>): Settings {
  const db = load();
  db.settings = { ...db.settings, ...patch };
  persist();
  return db.settings;
}

export function getMeta() {
  return load().meta;
}
export function setMeta(patch: Partial<DBShape["meta"]>) {
  const db = load();
  db.meta = { ...db.meta, ...patch };
  persist();
}

/* --------------------------- Whole-DB ops --------------------------- */

export function snapshot(): DBShape {
  return structuredClone(load());
}

export function isSeeded(): boolean {
  return !!load().meta.seeded || load().events.length > 0;
}

export function replaceAll(next: DBShape) {
  cache = next;
  persist();
}

export function wipeAll() {
  cache = structuredClone(EMPTY);
  persist();
}
