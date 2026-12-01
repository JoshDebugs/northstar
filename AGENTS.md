<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# NorthStar — agent guide

Private, single-user "life OS". Next.js 16 (App Router) · React 19 · TS · Tailwind v4.
Design system: **Midnight Glass** (deep near-black, glassmorphic, electric cyan/violet).

## Mental model
Everything you log is an **event** tagged to a pillar (`body | mind | people | craft | meta`),
optionally linked to **entities** (`person | project | habit | bad_habit | goal`). The **Brain**
reasons across all of it.

## Where things live
- `lib/db.ts` — JSON "life lake" at `data/northstar.json`, behind a storage-agnostic repository. Server-only.
- `lib/types.ts` — domain types + `structured` field conventions.
- `lib/analytics.ts` — pure aggregations (`dailySeries`, `trend`, `personStats`, …). Substrate for dashboards AND the Brain.
- `lib/brain/` — `parser.ts` (heuristic + Claude), `correlations.ts`, `briefing.ts`, `advisor.ts`, `context.ts`, `claude.ts`. `index.ts` exposes `runCapture`.
- `lib/seed.ts` — 35 days of internally-correlated demo data.
- `app/api/*` — route handlers (mutations + things the client needs).
- `app/*/page.tsx` — server components reading `lib/db` directly; mutations go via `/api/*` then `router.refresh()`.
- `components/shell/` — `AppShell` (context `useShell` → `submitCapture`, `openPalette`, `toast`), capture bar, ⌘K palette, sidebar.

## Conventions
- **No native deps** — storage is plain JSON on purpose (runs anywhere). Keep it that way unless asked.
- The Brain must **degrade gracefully**: every Claude path has a heuristic fallback (no `ANTHROPIC_API_KEY` ⇒ local engine). Test both.
- Server-only modules (`lib/db`, `lib/brain/*`, `lib/seed`) import `"server-only"`; never import them into client components.
- New `structured` fields must be read in `lib/analytics.ts` to surface in dashboards/insights.
- Colors come from CSS vars in `app/globals.css`. Use `pillarColor()` / `PILLAR_META`.

## Verify
`npm run dev`, then `POST /api/seed`. `npm run build` must pass (catches server/client boundary leaks).
