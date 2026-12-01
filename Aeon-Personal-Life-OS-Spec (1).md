# AEON — Your Personal Life Operating System
### A private, AI-integrated "Jarvis" that tracks, understands, and advises on your entire life

> **Working name:** AEON (your continuous, lifelong record). Swap it for anything — JARVIS, ATLAS, MIRROR, your own name. The name matters less than the principle: **one brain that sees everything.**

---

## 0. The one-sentence pitch

> A single private system that captures every meaningful signal of your life — body, mind, people, work, and ambition — and uses AI to reflect who you actually are and tell you what to do next.

---

## 1. Why most "track your whole life" apps fail (and how AEON doesn't)

Before features, the design philosophy. Almost every app like this dies for one of four reasons. AEON is built specifically to kill each one.

| Failure mode | Why it kills the app | AEON's design answer |
|---|---|---|
| **Logging friction** | If logging diet/sleep/people takes effort, you quit in ~9 days. | **Capture-first.** One input box. Type or speak a messy brain-dump ("ate biryani at 2pm, slept like shit, met Rohan about the startup") and AI parses it into structured data. Auto-import from wearables. |
| **Data silos** | Your diet app doesn't know your sleep app exists. No insight emerges. | **One unified data lake.** Every domain lives in the same store so the AI can correlate sleep ↔ mood ↔ productivity ↔ who you met. |
| **Generic advice** | "Drink more water" helps no one. | **Longitudinal, personal reasoning.** AI advises only from *your* historical patterns, not population averages. |
| **It's just a spreadsheet** | Tracking without meaning is boring. | **It's a mirror.** AEON reflects your personality, your trajectory, and your blind spots — not just numbers. |

**Core principle:** *Capture should be effortless. Insight should feel uncanny. Privacy should be absolute.*

---

## 2. The four pillars (mental model)

Everything in your life maps to four pillars. This keeps the app from becoming a chaotic feature dump.

```
        ┌─────────────────────────────────────────────┐
        │                  AEON BRAIN                   │
        │     (AI that reasons across all pillars)      │
        └───────────────────┬───────────────────────────┘
                            │
   ┌──────────┬─────────────┼─────────────┬──────────────┐
   │          │             │             │              │
 ┌─▼──┐   ┌──▼───┐    ┌─────▼─────┐  ┌────▼─────┐
 │BODY│   │ MIND │    │  PEOPLE   │  │  CRAFT   │
 └────┘   └──────┘    └───────────┘  └──────────┘
 diet     personality  relationships  startups/ideas
 sleep    mood/habits  social energy  goals
 energy   focus        meetings       projects
 workout  bad habits   network        progress
```

- **BODY** — the physical machine: diet, sleep, energy, movement, health markers.
- **MIND** — the inner world: mood, focus, personality, habits (good *and* bad), beliefs.
- **PEOPLE** — your relational world: who you meet, who drains/charges you, your network.
- **CRAFT** — what you build: startups, ideas, projects, short- and long-term goals.

The **BRAIN** is the layer that makes AEON 10/10. It sits above all four and finds connections no human tracks manually.

---

## 3. Module-by-module spec

### 3.1 BODY

**Diet & nutrition**
- Quick log via text/voice/photo ("had 3 eggs and coffee" → parsed to macros).
- Optional barcode/photo recognition.
- Tracks: meals, timing, macros (rough is fine), water, caffeine, alcohol.
- Pattern surfacing: "You eat 40% more carbs on days after <5h sleep."

**Sleep**
- Auto-import from wearable (Whoop / Apple Watch / Fitbit / Oura) OR manual ("slept 12:30–7, woke twice").
- Tracks: duration, time-in-bed vs asleep, consistency, perceived quality.

**Energy & movement**
- Daily energy check-in (1–10), workouts, steps, sedentary time.

**Health markers (optional, advanced)**
- Weight, resting HR, HRV, any bloodwork you choose to log.

---

### 3.2 MIND

**Mood & focus**
- Lightweight daily check-in: mood, stress, focus, motivation (sliders or one tap).
- Free-text journaling — the richest signal. AEON reads journals to extract emotional themes.

**Habits (the good ones)**
- Define habits you want (gym, reading, deep work, meditation).
- Streaks, but smarter — AEON tells you *which* habits actually correlate with your good days.

**Bad habits (the honest part)**
- Track things you want to reduce: doomscrolling, smoking, late-night junk, procrastination, porn, overspending — whatever's yours.
- **No shame, just data.** AEON identifies triggers ("vaping spikes on high-stress, low-sleep days") and helps you break the loop instead of just guilt-tripping.

**Personality**
- Onboarding: take a real framework once — Big Five (OCEAN) is the most scientifically grounded; optionally MBTI/Enneagram for language you like.
- AEON then *refines its model of you continuously* from behavior, not just the quiz. Your logged choices update its portrait of you.
- **The "Who Am I" view:** a living personality dashboard — your traits, your values (inferred from where you spend time/energy), your behavioral patterns, your contradictions ("you value health but sabotage sleep on weekends").

---

### 3.3 PEOPLE

**Relationship log**
- Log people you meet/interact with, lightweight ("met Aryan, coffee, talked GTM strategy").
- Each person gets a profile: how you know them, last contact, what you discussed, whether they energize or drain you.

**Social energy mapping**
- AEON learns who lifts your mood/energy and who tanks it (cross-referenced with your mood logs around those interactions).
- Nudges: "You haven't talked to [person who consistently boosts you] in 3 weeks."

**Network view**
- Optional graph of your relationships — useful if you're building startups and managing a network.

---

### 3.4 CRAFT

**Ideas & startups**
- Capture ideas instantly (the classic "great idea in the shower, gone by lunch" problem).
- Each idea/project: status, notes, next action, energy invested, AEON's running assessment.

**Goals — short and long term**
- **Long-term (1–10 yr):** identity-level goals ("build a company," "be the kind of person who…").
- **Short-term (this week/quarter):** concrete, measurable.
- AEON links daily actions → short goals → long goals, so you can *see* whether today moved the needle.

**Progress & momentum**
- Tracks effort vs. outcome on each project.
- Honest mirror: "You've 'worked on' Startup X for 6 weeks but logged 4 hours total — is this real or a fantasy you're holding onto?"

---

## 4. THE BRAIN — the AI layer that makes this 10/10

This is the whole point. Without it, AEON is a fancy diary. The Brain has four functions:

### 4.1 Capture intelligence (kills friction)
- Parses messy natural-language input into structured data across all modules.
- *"Slept badly, skipped gym, ate junk, met an investor, feeling anxious about the launch"* → routes to sleep, movement, diet, people, mood, and craft simultaneously.

### 4.2 The Daily Briefing (your "Jarvis moment")
Every morning, a short, sharp briefing:
- How you slept / your readiness today.
- Your top 1–3 priorities (pulled from goals + deadlines + energy).
- One personal insight ("Your last 3 productive days all followed an early gym session").
- A heads-up ("You tend to crash on day 4 of a sprint — pace yourself").

### 4.3 The Correlation Engine (the uncanny part)
Continuously hunts for patterns *across* pillars that you'd never spot:
- "Your best deep-work days have 2 things in common: 7+ hours sleep and *not* checking your phone before 9am."
- "Your mood drops 2 days after seeing [person] — every time."
- "You get your best startup ideas on walks, not at your desk."

### 4.4 The Life Advisor (the reflective part)
On demand, ask AEON anything about your own life:
- *"Am I on track for my 5-year goal?"*
- *"What's the one bad habit hurting me most right now?"*
- *"Why have I been off lately?"*
- *"What should I focus on this week?"*

It answers from **your data**, like a therapist + chief of staff + best friend who's been watching for years and remembers everything.

> **Design rule for the AI:** Always cite the evidence ("I'm saying this because over the last 30 days…"). Insight without evidence feels like a horoscope. Insight *with* your own data feels like magic.

---

## 5. The interface (UX vision)

Keep it ruthlessly simple — three surfaces:

1. **The Capture Bar** — always one tap away. Type/speak anything, anytime. This is 80% of your interaction. Frictionless logging is the entire game.
2. **Today** — your briefing, today's priorities, quick check-ins. The home screen.
3. **The Mirror** — deep views: personality, trends, the correlation insights, goal trajectories, the chat with your Advisor.

**Tone of the AI:** Direct, honest, occasionally blunt — a Jarvis that respects you enough to tell you the truth. You can dial it (gentle ↔ brutal) in settings. Given how you talk, you'll probably want it set to *brutal.*

---

## 6. Privacy & security (non-negotiable — this is your entire life)

This dataset is the most sensitive thing you'll ever own. Treat it that way.

- **Local-first / private by default.** Your data lives on your device or a server *you* control. No selling, no ads, no third-party snooping.
- **Encryption at rest and in transit.**
- **You own the export.** Full data export anytime, plain formats. No lock-in.
- **AI calls:** if using a cloud LLM, send only the minimum needed, or use a model that supports zero-retention. For maximum privacy, a local model (e.g. via Ollama) keeps everything offline.
- **The kill switch.** One button wipes everything. You should feel safe being 100% honest in here — that honesty is what makes it work.

---

## 7. Technical architecture (build recommendation)

Since this is **for you, by you**, optimize for speed-to-build and privacy, not scale.

**Recommended stack (solo builder, fast):**
- **Frontend:** React / Next.js (web) or React Native / Expo (mobile). Start web — faster to iterate.
- **Backend:** Next.js API routes or a thin FastAPI service.
- **Database:** Postgres (with `pgvector` for semantic search over your journals/notes) or SQLite for true local-first.
- **AI layer:** Claude or GPT API for reasoning + parsing; embeddings for semantic recall over your history. Optional local model (Ollama) for privacy.
- **Wearable data:** import via Apple HealthKit / Google Fit / device APIs, or manual to start.
- **Auth:** just you — a single-user lock. Don't over-engineer multi-user.

**The data model — the most important technical decision.** Use a flexible "event + entity" schema so any life-domain fits:

```
events:    id, timestamp, pillar, type, raw_text, structured_json, mood_snapshot
entities:  id, kind (person/project/habit/goal), name, attributes_json
links:     event_id → entity_id  (this meal, this person, this project)
embeddings: event_id → vector    (for semantic recall: "find times I felt like this")
insights:  generated correlations, with evidence + confidence
```

This schema is the secret. Everything is an **event** tagged to a **pillar**, optionally linked to **entities** (people/projects/habits/goals), with **embeddings** so the AI can recall by *meaning*, not just keywords. New life-domains slot in without redesigning anything.

---

## 8. Build roadmap (so you actually ship it)

The #1 reason this won't get built: trying to build all of it at once. Don't. Ship the loop, then expand.

**Phase 0 — The MVP loop (build in a weekend or two)**
The minimum that delivers the magic:
1. Capture bar (text input).
2. AI parses input → stores structured events.
3. Daily check-in (mood, sleep, energy).
4. A simple "ask AEON about my data" chat.
> If *this* loop feels good and you use it for 2 weeks, you have a real thing. If you don't use it, fix friction before adding features.

**Phase 1 — Habits + Goals + Briefing**
Add habit/bad-habit tracking, goal definitions, and the morning Daily Briefing.

**Phase 2 — People + Correlation Engine**
Relationship log, social-energy mapping, and the first cross-pillar insights.

**Phase 3 — The Mirror**
Personality dashboard, long-term trajectory views, deep Life Advisor mode.

**Phase 4 — Automation & sensors**
Wearable auto-import, voice capture, proactive nudges, local-model privacy mode.

---

## 9. What makes this a 10/10 vs. a 6/10

| 6/10 version | 10/10 version (AEON) |
|---|---|
| Forms and dropdowns to log everything | One capture bar; AI does the structuring |
| Separate trackers for each thing | One unified brain that connects them |
| Charts of your data | *Insights* you'd never have found yourself |
| "You logged 6h sleep" | "Your sleep is quietly wrecking your startup focus — here's the pattern" |
| A diary | A mirror that knows you better than you do |
| Generic tips | Advice grounded in *your* history, with evidence |
| You maintain it | It maintains itself and comes to *you* |

---

## 10. The honest risk & the one rule

**The risk:** an app that watches everything can become another source of anxiety and self-judgment. A life-tracker can quietly turn into a self-surveillance machine that makes you feel like you're never enough.

**The one rule that prevents it:** *AEON serves you, you don't serve AEON.* It exists to reduce friction and increase self-knowledge — not to make you feel guilty for a missed gym day. Build the AI's tone to be a coach who's on your side, design for graceful gaps (missing a few days should never "break a streak" punitively), and remember the goal is a *better life*, not a perfect dataset.

---

### TL;DR
You described a personal Jarvis. The refined version is **AEON** — four life pillars (Body, Mind, People, Craft) feeding **one AI brain** that captures effortlessly, finds patterns across your whole life, reflects your personality back at you, and advises you from your own history. The differentiator isn't tracking — it's *integration + reflection*. Build the tiny capture→parse→ask loop first; everything else is expansion.

Now go build the MVP loop. That's the only part that matters this month.
