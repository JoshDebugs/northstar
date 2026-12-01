import "server-only";
import Anthropic from "@anthropic-ai/sdk";

export const DEFAULT_MODEL = process.env.NORTHSTAR_MODEL || "claude-opus-4-8";

export function hasKey(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

export class NoKeyError extends Error {
  constructor() {
    super("ANTHROPIC_API_KEY not set");
    this.name = "NoKeyError";
  }
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!hasKey()) throw new NoKeyError();
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export async function chat(opts: {
  system: string;
  messages: ChatTurn[];
  maxTokens?: number;
  temperature?: number;
  model?: string;
}): Promise<string> {
  const c = getClient();
  const resp = await c.messages.create({
    model: opts.model || DEFAULT_MODEL,
    max_tokens: opts.maxTokens ?? 1024,
    temperature: opts.temperature ?? 0.6,
    system: opts.system,
    messages: opts.messages.map((m) => ({ role: m.role, content: m.content })),
  });
  return resp.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
}

export async function complete(opts: {
  system: string;
  prompt: string;
  maxTokens?: number;
  temperature?: number;
  model?: string;
}): Promise<string> {
  return chat({ ...opts, messages: [{ role: "user", content: opts.prompt }] });
}

/** Pull the first JSON value out of a model response (handles ```json fences and prose). */
export function extractJSON<T>(text: string): T | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.search(/[[{]/);
  if (start === -1) return null;
  // scan for the matching close bracket
  const open = candidate[start];
  const close = open === "[" ? "]" : "}";
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(candidate.slice(start, i + 1)) as T;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}
