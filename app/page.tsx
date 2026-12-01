import Link from "next/link";
import { ArrowRight, Flame, Target } from "lucide-react";
import { generateBriefing } from "@/lib/brain";
import { getSettings, listEvents, listInsights } from "@/lib/db";
import { buildLifeGraph } from "@/lib/graph";
import { dailySeries, readinessScore, trend, type DayMetrics } from "@/lib/analytics";
import { dayKey, greeting, PILLAR_META, pillarColor } from "@/lib/utils";
import { Ring, Sparkline } from "@/components/charts";
import { GlassCard, Eyebrow, Chip } from "@/components/ui";
import { GraphCanvas } from "@/components/graph/GraphCanvas";
import { Timeline } from "@/components/Timeline";
import { CheckInCard } from "@/components/cards/CheckInCard";
import type { Pillar } from "@/lib/types";

export const dynamic = "force-dynamic";

const metricDefs: { key: keyof DayMetrics; label: string; unit: string; color: string }[] = [
  { key: "sleepHours", label: "Sleep", unit: "h", color: "var(--color-body)" },
  { key: "energy", label: "Energy", unit: "/10", color: "#f59e0b" },
  { key: "mood", label: "Mood", unit: "/10", color: "var(--color-mind)" },
  { key: "focus", label: "Focus", unit: "/10", color: "var(--color-accent)" },
];

export default async function TodayPage() {
  const settings = getSettings();
  const all = listEvents();
  const series = dailySeries(all, 30);
  const readiness = readinessScore(series);
  const briefing = await generateBriefing();
  const recent = listEvents({ limit: 16 });
  const today = dayKey();
  const checkedIn = all.some((e) => e.type === "checkin" && dayKey(e.ts) === today);
  const topInsight = listInsights().find((i) => i.kind === "correlation" || i.kind === "pattern");
  const graph = buildLifeGraph();

  return (
    <div className="space-y-8">
      <header className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker text-[11px] text-accent">
            {greeting()}{settings.userName ? `, ${settings.userName}` : ""}
          </p>
          <h1 className="headline mt-1.5 max-w-2xl text-balance text-2xl text-fg sm:text-3xl">
            {briefing.headline}
          </h1>
        </div>
        <Link
          href="/mirror"
          className="group inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-fg transition-all hover:border-accent/50 hover:text-accent"
        >
          Ask your advisor
          <ArrowRight size={15} className="text-faint transition-transform group-hover:translate-x-0.5" />
        </Link>
      </header>

      {/* The interconnected web — your whole life as one graph */}
      <GlassCard className="rise relative !p-0 overflow-hidden">
        <div className="relative h-[58vh] min-h-[420px] w-full">
          <GraphCanvas nodes={graph.nodes} links={graph.links} />
          {/* title + hint overlay */}
          <div className="pointer-events-none absolute left-4 top-4">
            <Eyebrow color="var(--color-accent)">Your constellation</Eyebrow>
            <p className="mt-1 max-w-[15rem] text-xs leading-relaxed text-muted">
              Everything you&apos;ve captured, wired together. Drag a node, scroll to zoom, tap a hub to dive in.
            </p>
          </div>
          {/* legend */}
          <div className="pointer-events-none absolute bottom-4 left-4 flex flex-wrap gap-x-3 gap-y-1.5">
            {(["body", "mind", "people", "craft"] as const).map((p) => (
              <span key={p} className="flex items-center gap-1.5 text-[11px] text-muted">
                <span className="size-2 rounded-full" style={{ background: PILLAR_META[p].color }} />
                {PILLAR_META[p].label}
              </span>
            ))}
          </div>
          <span className="pointer-events-none absolute bottom-4 right-4 font-mono text-[10px] text-faint">
            {graph.nodes.length} nodes · {graph.links.length} links
          </span>
        </div>
      </GlassCard>

      <GlassCard accent="var(--color-accent)" glow className="rise">
        <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="flex justify-center">
            <Ring value={readiness} size={150} stroke={12} color="var(--color-accent)">
              <div>
                <div className="tabular font-display text-4xl font-semibold leading-none">{readiness}</div>
                <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-faint">readiness</div>
              </div>
            </Ring>
          </div>
          <div>
            <div className="mb-3 flex items-center gap-2">
              <Eyebrow color="var(--color-accent)">Daily briefing</Eyebrow>
              <span className="rounded-full border border-white/10 px-2 py-px font-mono text-[9px] uppercase tracking-wide text-faint">
                {briefing.engine === "claude" ? "claude" : "local engine"}
              </span>
            </div>
            <div className="space-y-2">
              {briefing.lines.map((line, i) => (
                <p
                  key={i}
                  className={`text-[15px] leading-relaxed text-fg/90 ${i === 0 ? "dropcap" : ""}`}
                >
                  {line}
                </p>
              ))}
            </div>
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {metricDefs.map((m) => {
          const t = trend(series, m.key);
          const spark = series.slice(-14).map((d) => d[m.key] as number | null);
          const positive = t.delta != null && t.delta > 0.05;
          const negative = t.delta != null && t.delta < -0.05;
          return (
            <GlassCard key={String(m.key)} className="!p-4">
              <div className="flex items-center justify-between">
                <Eyebrow>{m.label}</Eyebrow>
                {t.delta != null && (
                  <span
                    className="tabular text-[11px] font-medium"
                    style={{ color: positive ? "var(--color-good)" : negative ? "var(--color-bad)" : "var(--color-faint)" }}
                  >
                    {positive ? "↑" : negative ? "↓" : "→"} {Math.abs(t.delta)}
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="tabular font-display text-2xl font-semibold" style={{ color: m.color }}>
                  {t.current ?? "—"}
                </span>
                <span className="text-xs text-faint">{m.unit}</span>
              </div>
              <div className="mt-2">
                <Sparkline data={spark} color={m.color} height={34} />
              </div>
            </GlassCard>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {briefing.priorities.length > 0 && (
            <GlassCard>
              <div className="mb-3 flex items-center gap-2">
                <Target size={16} style={{ color: "var(--color-craft)" }} />
                <h2 className="font-display text-base font-semibold">Today&apos;s priorities</h2>
              </div>
              <ul className="space-y-2">
                {briefing.priorities.map((p, i) => (
                  <li key={i} className="flex items-center gap-3 rounded-xl border border-white/6 bg-white/[0.02] px-3.5 py-3">
                    <span
                      className="tabular grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold"
                      style={{ background: `${pillarColor(p.pillar as Pillar)}1a`, color: pillarColor(p.pillar as Pillar) }}
                    >
                      {i + 1}
                    </span>
                    <span className="flex-1 text-sm text-fg">{p.text}</span>
                    {p.reason && <Chip>{p.reason}</Chip>}
                  </li>
                ))}
              </ul>
            </GlassCard>
          )}

          <GlassCard>
            <h2 className="mb-4 font-display text-base font-semibold">Recent activity</h2>
            <Timeline events={recent} />
          </GlassCard>
        </div>

        <div className="space-y-6">
          <CheckInCard done={checkedIn} />

          {topInsight && (
            <GlassCard accent={pillarColor(topInsight.pillar)}>
              <div className="mb-2 flex items-center gap-2">
                <Flame size={15} style={{ color: pillarColor(topInsight.pillar) }} />
                <Eyebrow color={pillarColor(topInsight.pillar)}>Pattern spotted</Eyebrow>
              </div>
              <h3 className="font-display text-[15px] font-semibold leading-snug text-fg">{topInsight.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{topInsight.body}</p>
              <Link
                href="/mirror"
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium"
                style={{ color: pillarColor(topInsight.pillar) }}
              >
                See all insights <ArrowRight size={12} />
              </Link>
            </GlassCard>
          )}

          <div className="grid grid-cols-2 gap-3">
            {(["body", "mind", "people", "craft"] as const).map((p) => {
              const meta = PILLAR_META[p];
              return (
                <Link
                  key={p}
                  href={`/${p}`}
                  className="group rounded-2xl border border-white/8 bg-white/[0.02] p-3.5 transition-all hover:border-white/16 hover:bg-white/[0.04]"
                >
                  <span className="text-sm font-medium" style={{ color: meta.color }}>{meta.label}</span>
                  <span className="mt-0.5 block text-[11px] text-faint">{meta.tagline}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
