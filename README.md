<div align="center">

# ✦ NorthStar

### Your personal life operating system

A private, AI-integrated *Jarvis* that captures every meaningful signal of your life —
**body · mind · people · craft** — and uses one brain to reflect who you actually are
and tell you what to do next.

</div>

---

## The idea

Most "track your whole life" apps die from four things: logging friction, data silos,
generic advice, and being glorified spreadsheets. NorthStar is built to kill each one:

- **Capture-first.** One bar. Type or speak a messy brain-dump — *"slept like shit, skipped
  gym, met Rohan about the raise, feeling anxious about the launch"* — and the Brain parses it
  into structured events across every pillar at once.
- **One unified lake.** Every domain lives in the same store, so the AI can correlate
  sleep ↔ mood ↔ focus ↔ who you saw.
- **Insight, not averages.** Advice is grounded in *your* history, always with the evidence.
- **A mirror, not a diary.** It reflects your personality, trajectory, and contradictions.

> Capture should be effortless. Insight should feel uncanny. Privacy should be absolute.

## The four pillars + the Brain

| Pillar | What it holds |
|---|---|
| **Body** | sleep, diet, energy, movement, health markers |
| **Mind** | mood, focus, habits (good *and* bad), journaling, personality |
| **People** | relationships, social-energy mapping, reconnect nudges |
| **Craft** | ideas, projects, momentum, short- & long-term goals |

The **Brain** sits above all four:
1. **Capture intelligence** — messy text → structured, linked events.
2. **The Daily Briefing** — your readiness, today's priorities, one sharp pattern.
3. **The Correlation Engine** — hunts cross-pillar patterns you'd never spot.
4. **The Life Advisor** — ask anything about your own life; it answers from your data, with citations.

## Quickstart

```bash
npm install
npm run dev
# open http://localhost:3000
```

On first run you'll be offered a **sample life** (35 days of realistic, connected data so you can
feel the magic immediately) or a **fresh start**.

### Turn the Brain online (optional)

NorthStar runs fully offline using a local heuristic engine — capture parsing, briefings,
correlations, and a data-grounded advisor all work with **no key**. To unlock real LLM reasoning:

```bash
cp .env.local.example .env.local
# add ANTHROPIC_API_KEY=sk-... then restart
```

The sidebar shows whether the Brain is **online · Claude** or **offline · local**.

## Privacy

Your life is the most sensitive dataset you'll ever own, so:

- **Local-first.** All data lives in a single file at `data/northstar.json` on *your* machine. It's gitignored.
- **No cloud, no ads, no snooping.** The only outbound call is to Anthropic, and only if you add a key.
- **You own the export.** `Settings → Export everything` dumps plain JSON. No lock-in.
- **The kill switch is real.** One button wipes everything.

## Architecture

```
events     id, ts, pillar, type, raw_text, structured, entityIds, sentiment   ← everything is an event
entities   id, kind (person|project|habit|bad_habit|goal), name, attributes
insights   generated correlations/patterns/nudges, with evidence + confidence
settings   name, AI tone (gentle↔brutal), Big Five, values
```

- **Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4** — Midnight Glass design system.
- **Brain** in [`lib/brain/`](lib/brain/): a capable rule-based parser/correlation engine with a
  Claude path layered on top (`@anthropic-ai/sdk`), so the app is great offline and magical online.
- **Storage** in [`lib/db.ts`](lib/db.ts): a JSON "life lake" behind a storage-agnostic repository —
  swap it for Postgres + `pgvector` later without touching the rest of the app.

```
app/            pages (Today, Body, Mind, People, Craft, Mirror, Settings) + /api routes
components/      shell (capture bar, ⌘K palette, nav), charts, cards, the Mirror
lib/            db, analytics, brain (parser, correlations, briefing, advisor), seed
```

## Keyboard

- **⌘K / Ctrl+K** — command palette: capture from anywhere, jump to any pillar, run actions.
- **Enter** in the capture bar — log it. The Brain routes it for you.

## Scripts

| | |
|---|---|
| `npm run dev` | develop at `localhost:3000` |
| `npm run build` | production build |
| `npm start` | run the production build |

---

Built around the principle that matters most: **NorthStar serves you — you don't serve NorthStar.**
It exists to reduce friction and increase self-knowledge, never to make you feel guilty for a missed gym day.
