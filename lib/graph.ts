import "server-only";
import { listEntities, listEvents, getSettings } from "./db";
import { EVENT_LABELS } from "./utils";
import type { EntityKind, Pillar } from "./types";

/**
 * The life graph — every node and edge of the interconnected web.
 * You sit at the centre; the four pillars orbit you; durable entities
 * (people, projects, habits, goals) hang off their pillar; and recent
 * events thread everything together (an event linking two people draws
 * an edge between them, exactly like a backlink in Obsidian).
 */

export type NodeGroup = "you" | Exclude<Pillar, "meta">;

export interface GraphNode {
  id: string;
  label: string;
  group: NodeGroup;
  kind: "you" | "pillar" | EntityKind | "event";
  color: string;
  val: number; // base radius
  href?: string;
}

export interface GraphLink {
  source: string;
  target: string;
  strength: number; // 0..1
}

export interface LifeGraph {
  nodes: GraphNode[];
  links: GraphLink[];
}

const PILLAR_HEX: Record<Exclude<Pillar, "meta">, string> = {
  body: "#34e2c0", // teal-mint
  mind: "#b794ff", // holo-indigo
  people: "#ff5d8f", // rose
  craft: "#ffb454", // amber-gold
};
const ACCENT = "#5ed6ff"; // holographic cyan — the "you" arc-reactor core

const KIND_PILLAR: Record<EntityKind, Exclude<Pillar, "meta">> = {
  person: "people",
  project: "craft",
  goal: "craft",
  habit: "mind",
  bad_habit: "mind",
};

const pillarOf = (p: Pillar): Exclude<Pillar, "meta"> => (p === "meta" ? "mind" : p);

export function buildLifeGraph({ eventLimit = 70 }: { eventLimit?: number } = {}): LifeGraph {
  const settings = getSettings();
  const entities = listEntities().filter((e) => !e.archived);
  const allEvents = listEvents();
  const recent = allEvents.slice(0, eventLimit);

  // how many events touch each entity (for sizing)
  const entityDegree = new Map<string, number>();
  for (const ev of allEvents) {
    for (const id of ev.entityIds) entityDegree.set(id, (entityDegree.get(id) ?? 0) + 1);
  }

  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const present = new Set<string>();
  const add = (n: GraphNode) => {
    if (present.has(n.id)) return;
    present.add(n.id);
    nodes.push(n);
  };

  // centre — you
  add({
    id: "you",
    label: settings.userName || "You",
    group: "you",
    kind: "you",
    color: ACCENT,
    val: 26,
  });

  // pillar hubs
  const PILLARS: Exclude<Pillar, "meta">[] = ["body", "mind", "people", "craft"];
  for (const p of PILLARS) {
    add({
      id: `pillar:${p}`,
      label: p[0].toUpperCase() + p.slice(1),
      group: p,
      kind: "pillar",
      color: PILLAR_HEX[p],
      val: 15,
      href: `/${p}`,
    });
    links.push({ source: "you", target: `pillar:${p}`, strength: 0.9 });
  }

  // entities hang off their pillar
  const entityNodeId = (id: string) => `entity:${id}`;
  for (const e of entities) {
    const pillar = KIND_PILLAR[e.kind];
    add({
      id: entityNodeId(e.id),
      label: e.name,
      group: pillar,
      kind: e.kind,
      color: PILLAR_HEX[pillar],
      val: 6 + Math.min(8, (entityDegree.get(e.id) ?? 0) * 0.8),
      href: `/${pillar}`,
    });
    links.push({ source: `pillar:${pillar}`, target: entityNodeId(e.id), strength: 0.45 });
  }

  // recent events thread entities + pillars together
  for (const ev of recent) {
    const pillar = pillarOf(ev.pillar);
    const evId = `event:${ev.id}`;
    add({
      id: evId,
      label: EVENT_LABELS[ev.type] ?? ev.type,
      group: pillar,
      kind: "event",
      color: PILLAR_HEX[pillar],
      val: 3.4,
    });
    links.push({ source: `pillar:${pillar}`, target: evId, strength: 0.12 });
    for (const eid of ev.entityIds) {
      if (present.has(entityNodeId(eid))) {
        links.push({ source: evId, target: entityNodeId(eid), strength: 0.5 });
      }
    }
  }

  return { nodes, links };
}
