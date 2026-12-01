import "server-only";
import type { EntityKind, EventType, Pillar } from "../types";
import { eventPillar } from "../utils";
import { complete, extractJSON, hasKey } from "./claude";

export interface ParsedEntityRef {
  kind: EntityKind;
  name: string;
}

export interface ParsedDraft {
  pillar: Pillar;
  type: EventType;
  rawText: string;
  structured: Record<string, unknown>;
  entities: ParsedEntityRef[];
  sentiment?: number;
}

export interface ParseResult {
  drafts: ParsedDraft[];
  engine: "claude" | "heuristic";
}

/* ----------------------------- sentiment ----------------------------- */

const POS = "good great amazing awesome happy calm energized energetic productive proud focused strong rested relaxed motivated excited joy love grateful win progress clear confident".split(" ");
const NEG = "bad terrible awful shit sad tired exhausted anxious anxiety stressed stress angry overwhelmed depressed down low foggy drained burnt burnout lonely scared afraid fear worried guilt guilty frustrated stuck procrastinat lazy junk".split(" ");

function sentimentOf(text: string): number {
  const t = ` ${text.toLowerCase()} `;
  let s = 0;
  for (const w of POS) if (t.includes(` ${w}`)) s += 1;
  for (const w of NEG) if (t.includes(` ${w}`)) s -= 1;
  if (/\b(not|never|no|didn'?t|hardly)\b/.test(t) && s !== 0) s *= -0.4;
  return Math.max(-1, Math.min(1, s / 3));
}

/* ----------------------------- helpers ----------------------------- */

const firstNum = (s: string, re: RegExp): number | null => {
  const m = s.match(re);
  return m ? parseFloat(m[1]) : null;
};

function properName(clause: string, after: RegExp): string | null {
  const m = clause.match(after);
  if (!m) return null;
  const name = m[1].trim();
  // strip trailing stopwords
  return name.replace(/\b(about|and|the|at|for|on|today|yesterday)\b.*$/i, "").trim() || null;
}

function timeRangeHours(clause: string): number | null {
  const m = clause.match(/(\d{1,2})(?::(\d{2}))?\s*(?:–|-|—|to|till|until)\s*(\d{1,2})(?::(\d{2}))?/);
  if (!m) return null;
  let start = parseInt(m[1], 10) + (m[2] ? parseInt(m[2], 10) / 60 : 0);
  let end = parseInt(m[3], 10) + (m[4] ? parseInt(m[4], 10) / 60 : 0);
  // assume overnight sleep if start late
  if (start >= 20) start -= 24;
  if (end <= start) end += 12;
  const h = end - start;
  return h > 0 && h < 16 ? Math.round(h * 10) / 10 : null;
}

function qualityWord(clause: string): number | null {
  const t = clause.toLowerCase();
  if (/\b(terrible|awful|like shit|like crap|horrible|barely|insomnia|couldn'?t sleep)\b/.test(t)) return 2;
  if (/\b(badly|bad|poorly|rough|restless|woke (?:up )?(?:twice|several|many|a lot))\b/.test(t)) return 3;
  if (/\b(ok|okay|alright|fine|decent)\b/.test(t)) return 6;
  if (/\b(well|good|solid|deeply|great|amazing|fully rested|like a baby)\b/.test(t)) return 8;
  return null;
}

function moodScores(clause: string): {
  mood?: number;
  energy?: number;
  stress?: number;
  focus?: number;
} {
  const t = clause.toLowerCase();
  const out: Record<string, number> = {};
  if (/\b(amazing|great|fantastic|euphoric|on fire|excellent)\b/.test(t)) out.mood = 9;
  else if (/\b(good|happy|content|positive|calm|relaxed|grateful)\b/.test(t)) out.mood = 7;
  else if (/\b(ok|okay|fine|meh|neutral)\b/.test(t)) out.mood = 5;
  else if (/\b(down|low|sad|off|blue|disappointed)\b/.test(t)) out.mood = 4;
  else if (/\b(anxious|anxiety|stressed|overwhelmed|frustrated|angry|scared|worried)\b/.test(t)) {
    out.mood = 4;
    out.stress = 8;
  } else if (/\b(depressed|hopeless|awful|terrible|miserable|burnt out|burnout)\b/.test(t)) out.mood = 2;

  if (/\b(energized|energetic|wired|pumped|fresh)\b/.test(t)) out.energy = 8;
  else if (/\b(tired|exhausted|drained|sluggish|fatigued|wiped|knackered)\b/.test(t)) out.energy = 3;
  if (/\b(focused|locked in|deep work|in the zone|clear)\b/.test(t)) out.focus = 8;
  else if (/\b(distracted|foggy|scattered|unfocused|brain fog)\b/.test(t)) out.focus = 3;
  return out;
}

const negated = (clause: string, kw: string) =>
  new RegExp(`\\b(no|not|didn'?t|skip(?:ped)?|miss(?:ed)?|avoided|resisted|without|never)\\b[^.]{0,18}${kw}`, "i").test(
    clause,
  ) || new RegExp(`${kw}[^.]{0,10}\\b(skipped|missed)\\b`, "i").test(clause);

/* ----------------------------- detectors ----------------------------- */

type Detector = (clause: string) => ParsedDraft | null;

const detectSleep: Detector = (clause) => {
  if (!/\b(slept|sleep|woke|went to bed|nap|napped|insomnia|rested|in bed|passed out)\b/i.test(clause)) return null;
  let hours =
    firstNum(clause, /(\d{1,2}(?:\.\d)?)\s*(?:h|hr|hrs|hours)\b/i) ?? timeRangeHours(clause);
  const quality = qualityWord(clause);
  const wakeups = firstNum(clause, /woke (?:up )?(\d+)/i) ?? (/\bwoke (?:up )?twice\b/i.test(clause) ? 2 : null);
  const structured: Record<string, unknown> = {};
  if (hours !== null) structured.hours = hours;
  if (quality !== null) structured.quality = quality;
  if (wakeups !== null) structured.wakeups = wakeups;
  // if quality bad but no hours, still log
  if (hours === null && quality === null) structured.note = clause;
  return { pillar: "body", type: "sleep", rawText: clause, structured, entities: [], sentiment: sentimentOf(clause) };
};

const detectWorkout: Detector = (clause) => {
  const kw = clause.match(/\b(gym|workout|lift(?:ed|ing)?|ran|run|running|jog|yoga|walk(?:ed)?|swim|swam|cycle|cycling|bike|cardio|trained|training|hike|hiked|pushups|pilates|crossfit|tennis|basketball|soccer)\b/i);
  if (!kw) return null;
  const kind = kw[1].toLowerCase();
  if (negated(clause, kind)) {
    return {
      pillar: "body",
      type: "note",
      rawText: clause,
      structured: { skipped: "workout", detail: clause },
      entities: [],
      sentiment: -0.2,
    };
  }
  let minutes = firstNum(clause, /(\d{1,3})\s*(?:min|mins|minutes|m)\b/i);
  const km = firstNum(clause, /(\d+(?:\.\d)?)\s*(?:k|km|kms|kilometers)\b/i);
  const miles = firstNum(clause, /(\d+(?:\.\d)?)\s*(?:mi|mile|miles)\b/i);
  if (!minutes && km) minutes = Math.round(km * 6);
  if (!minutes && miles) minutes = Math.round(miles * 9);
  const intensity = /\b(hard|intense|brutal|heavy|pr\b)/i.test(clause) ? "high" : /\b(easy|light|gentle|recovery)\b/i.test(clause) ? "low" : "moderate";
  return {
    pillar: "body",
    type: "workout",
    rawText: clause,
    structured: { kind, minutes: minutes ?? 30, intensity },
    entities: [],
    sentiment: 0.3,
  };
};

const detectInteraction: Detector = (clause) => {
  const social = /\b(met|meeting|talked|spoke|call(?:ed)?|caught up|hung out|saw|texted|zoom|coffee with|lunch with|dinner with|dinner|drinks with|catch up)\b/i.test(clause);
  if (!social) return null;
  const name =
    properName(clause, /\b(?:met|saw|with|called|texted|spoke (?:to|with)|talked (?:to|with)|caught up with)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/) ||
    properName(clause, /\b(?:met|saw)\s+([A-Z][a-zA-Z]+)/);
  // role nouns when no proper name (investor, mom, friend...)
  const role = clause.match(/\b(?:met|saw|with|called)\s+(?:an?\s+|my\s+)?(investor|client|mentor|founder|friend|mom|dad|brother|sister|wife|husband|partner|boss|colleague|team|cofounder|co-founder|recruiter|advisor)\b/i);
  const topic = clause.match(/\babout\s+(.+?)(?:[.,]|$)/i)?.[1]?.trim();
  let vibe: number | null = null;
  const s = sentimentOf(clause);
  if (s > 0.2) vibe = 1;
  else if (s < -0.2) vibe = -1;
  if (/\b(drain(?:ed|ing)?|exhausting|awkward|tense|argument|fight)\b/i.test(clause)) vibe = -2;
  if (/\b(energ|inspir|great chat|amazing|loved|fun)\b/i.test(clause)) vibe = 2;
  const structured: Record<string, unknown> = {};
  if (topic) structured.topic = topic;
  if (vibe !== null) structured.vibe = vibe;
  const entities: ParsedEntityRef[] = [];
  const displayName = name || (role ? role[1] : null);
  if (displayName) {
    structured.withName = displayName;
    entities.push({ kind: "person", name: displayName });
  } else {
    structured.with = clause;
  }
  return { pillar: "people", type: "interaction", rawText: clause, structured, entities, sentiment: s };
};

const detectMeal: Detector = (clause) => {
  if (!/\b(ate|eat|eating|had|having|drank|drink(?:ing)?|breakfast|lunch|dinner|snack(?:ed)?|coffee|espresso|latte|tea|meal|biryani|eggs|pizza|burger|salad|protein|shake|smoothie|chicken|rice|pasta|sandwich|toast|oats|cereal|fruit|beer|wine|whisky|vodka|cocktail|soda)\b/i.test(clause)) return null;
  const t = clause.toLowerCase();
  const structured: Record<string, unknown> = { items: clause.replace(/^\s*(i\s+)?(ate|had|drank)\s+/i, "").trim() };
  // caffeine
  const coffees = (t.match(/\b(coffee|espresso|latte|cappuccino|americano)\b/g) || []).length;
  const teas = (t.match(/\btea\b/g) || []).length;
  if (coffees || teas) structured.caffeineMg = coffees * 95 + teas * 40;
  // alcohol
  const drinks = (t.match(/\b(beer|wine|whisky|whiskey|vodka|cocktail|drinks?|shots?)\b/g) || []).length;
  const drinkCount = firstNum(clause, /(\d+)\s*(?:beers?|wines?|drinks?|glasses?|shots?)/i);
  if (drinks || drinkCount) structured.alcoholUnits = drinkCount ?? drinks;
  // water
  if (/\bwater\b/i.test(t)) structured.water = firstNum(clause, /(\d+)\s*(?:glass|glasses|cups?|l\b|liters?)/i) ?? 1;
  // crude calorie hint
  const cal = firstNum(clause, /(\d{2,4})\s*(?:cal|calories|kcal)\b/i);
  if (cal) structured.calories = cal;
  const type: EventType = /\bwater\b/i.test(t) && !/(ate|eat|breakfast|lunch|dinner|snack)/i.test(t) ? "water" : "meal";
  return { pillar: "body", type, rawText: clause, structured, entities: [], sentiment: 0 };
};

const detectBadHabit: Detector = (clause) => {
  const kw = clause.match(/\b(doomscroll(?:ed|ing)?|scroll(?:ed|ing)?|vap(?:ed|ing|e)|smok(?:ed|ing|e)|cigarette|porn|junk food|junk|procrastinat(?:ed|ing|e)|overspent|overspend|gambl(?:ed|ing)|binge(?:d|ing)?|weed|nicotine|late.?night)\b/i);
  if (!kw) return null;
  const habit = kw[1].toLowerCase().replace(/(ed|ing|e)$/, (m) => (kw[1].length > 5 ? "" : m));
  if (negated(clause, kw[1])) {
    return {
      pillar: "mind",
      type: "note",
      rawText: clause,
      structured: { resisted: habit, detail: clause },
      entities: [],
      sentiment: 0.4,
    };
  }
  const count = firstNum(clause, /(\d+)\s*(?:times|cigs|cigarettes|hours?|hrs?)/i);
  const trigger = clause.match(/\b(?:because|when|after|due to)\s+(.+?)(?:[.,]|$)/i)?.[1]?.trim();
  const structured: Record<string, unknown> = {};
  if (count) structured.count = count;
  if (trigger) structured.trigger = trigger;
  const name = habit.replace(/\s+/g, " ").trim();
  return {
    pillar: "mind",
    type: "bad_habit",
    rawText: clause,
    structured,
    entities: [{ kind: "bad_habit", name }],
    sentiment: -0.3,
  };
};

const detectCraft: Detector = (clause) => {
  if (!/\b(idea|startup|project|building|build|built|shipped|ship|launch(?:ed)?|working on|work on|prototype|feature|wrote code|coded|deployed|deploy|pitch(?:ed)?|fundrais|mvp|landing page|design(?:ed)?|wrote|writing)\b/i.test(clause)) return null;
  const isIdea = /\bidea\b/i.test(clause);
  const minutes =
    firstNum(clause, /(\d{1,3})\s*(?:min|mins|minutes)\b/i) ??
    (firstNum(clause, /(\d{1,2}(?:\.\d)?)\s*(?:h|hr|hrs|hours)\b/i) !== null
      ? Math.round((firstNum(clause, /(\d{1,2}(?:\.\d)?)\s*(?:h|hr|hrs|hours)\b/i) as number) * 60)
      : null);
  const project =
    properName(clause, /\b(?:on|for|project|startup|called)\s+([A-Z][a-zA-Z0-9]+(?:\s+[A-Z][a-zA-Z0-9]+)?)/) ||
    clause.match(/["“]([^"”]+)["”]/)?.[1] ||
    null;
  const structured: Record<string, unknown> = {};
  if (minutes) structured.minutes = minutes;
  if (project) structured.project = project;
  if (/\b(shipped|launched|deployed)\b/i.test(clause)) structured.status = "shipped";
  const entities: ParsedEntityRef[] = [];
  if (project) entities.push({ kind: "project", name: project });
  return {
    pillar: "craft",
    type: isIdea ? "idea" : "project_update",
    rawText: clause,
    structured: { ...structured, note: clause },
    entities,
    sentiment: sentimentOf(clause),
  };
};

const detectGoal: Detector = (clause) => {
  if (!/\b(my goal|i want to|i aim to|aiming to|by end of|by the end of|long.?term goal|resolution|i'?m trying to)\b/i.test(clause)) return null;
  const name = clause.replace(/^.*?\b(?:goal|want to|aim to|trying to)\b\s*[:\-]?\s*/i, "").trim();
  return {
    pillar: "craft",
    type: "goal_progress",
    rawText: clause,
    structured: { note: clause },
    entities: name ? [{ kind: "goal", name: name.slice(0, 60) }] : [],
    sentiment: sentimentOf(clause),
  };
};

const detectMood: Detector = (clause) => {
  if (!/\b(feel(?:ing)?|felt|mood|anxious|anxiety|happy|sad|tired|exhausted|energized|energetic|stressed|stress|motivated|unmotivated|down|low|great|amazing|depressed|calm|overwhelmed|focused|distracted|foggy|burnt out|burnout|drained|wired|content|miserable|off)\b/i.test(clause)) return null;
  const scores = moodScores(clause);
  if (Object.keys(scores).length === 0) return null;
  return { pillar: "mind", type: "mood", rawText: clause, structured: scores, entities: [], sentiment: sentimentOf(clause) };
};

const DETECTORS: Detector[] = [
  detectSleep,
  detectWorkout,
  detectInteraction,
  detectBadHabit,
  detectCraft,
  detectGoal,
  detectMeal,
  detectMood,
];

function splitClauses(raw: string): string[] {
  return raw
    .replace(/\n+/g, ", ")
    .split(/\s*(?:[;.]|,(?!\d)| then | and then | also )\s*/i)
    .map((c) => c.trim())
    .filter((c) => c.length > 1);
}

export function heuristicParse(raw: string): ParsedDraft[] {
  const text = raw.trim();
  if (!text) return [];
  const clauses = splitClauses(text);
  const drafts: ParsedDraft[] = [];
  for (const clause of clauses) {
    let matched: ParsedDraft | null = null;
    for (const d of DETECTORS) {
      matched = d(clause);
      if (matched) break;
    }
    if (matched) {
      drafts.push(matched);
    }
  }
  // Nothing structured matched → treat the whole thing as a journal/note
  if (drafts.length === 0) {
    const words = text.split(/\s+/).length;
    drafts.push({
      pillar: "mind",
      type: words >= 8 ? "journal" : "note",
      rawText: text,
      structured: { text },
      entities: [],
      sentiment: sentimentOf(text),
    });
  }
  return drafts;
}

/* ----------------------------- Claude path ----------------------------- */

const PARSE_SYSTEM = `You are the capture parser for NorthStar, a personal life OS. Convert a messy, natural-language brain-dump into structured life events across four pillars: body, mind, people, craft.

Return ONLY a JSON array. Each element:
{
  "pillar": "body" | "mind" | "people" | "craft",
  "type": "meal"|"sleep"|"workout"|"energy"|"water"|"health"|"mood"|"journal"|"habit"|"bad_habit"|"focus"|"interaction"|"idea"|"project_update"|"goal_progress"|"note",
  "rawText": "the slice of input this came from",
  "structured": { ...relevant fields... },
  "entities": [ { "kind": "person"|"project"|"habit"|"bad_habit"|"goal", "name": "..." } ],
  "sentiment": number from -1 to 1
}

Field conventions:
- sleep: { hours, quality (1-10), wakeups }
- meal: { items, calories?, caffeineMg?, alcoholUnits?, water? }
- workout: { kind, minutes, intensity }
- mood: { mood (1-10), energy?, stress?, focus? }
- interaction: { withName, topic?, vibe (-2..2) } and an entity of kind person
- bad_habit: { count?, trigger? } and an entity of kind bad_habit
- project_update / idea: { project?, minutes?, status?, note } and an entity of kind project when named
Split one input into multiple events when it spans topics. Be concise. Output JSON only, no prose.`;

export async function claudeParse(raw: string): Promise<ParsedDraft[] | null> {
  try {
    const text = await complete({
      system: PARSE_SYSTEM,
      prompt: raw,
      maxTokens: 1100,
      temperature: 0.2,
    });
    const parsed = extractJSON<ParsedDraft[]>(text);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    // sanitize
    return parsed
      .filter((d) => d && d.type)
      .map((d) => ({
        pillar: (d.pillar || eventPillar(d.type)) as Pillar,
        type: d.type,
        rawText: d.rawText || raw,
        structured: d.structured || {},
        entities: Array.isArray(d.entities) ? d.entities.filter((e) => e?.name) : [],
        sentiment: typeof d.sentiment === "number" ? d.sentiment : undefined,
      }));
  } catch {
    return null;
  }
}

export async function parseCapture(raw: string): Promise<ParseResult> {
  if (hasKey()) {
    const claude = await claudeParse(raw);
    if (claude && claude.length) return { drafts: claude, engine: "claude" };
  }
  return { drafts: heuristicParse(raw), engine: "heuristic" };
}
