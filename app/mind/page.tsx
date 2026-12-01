import Link from "next/link";
import { ArrowRight, BookOpen, BrainCircuit, CircleAlert, Repeat } from "lucide-react";
import { listEntities, listEvents } from "@/lib/db";
import { dailySeries, habitStats, trend } from "@/lib/analytics";
import { dayKey, formatTime, relativeTime } from "@/lib/utils";
import { PageHeader } from "@/components/PageHeader";
import { GlassCard, Eyebrow, Stat, Empty, Chip } from "@/components/ui";
import { Sparkline } from "@/components/charts";
import { HabitTicker, type HabitView } from "@/components/cards/HabitTicker";

export const dynamic = "force-dynamic";
const C = "var(--color-mind)";

export default function MindPage() {
  const all = listEvents();
  const series = dailySeries(all, 30);
  const today = dayKey();

  const mood = trend(series, "mood");
  const focus = trend(series, "focus");
  const stress = trend(series, "stress");

  const habitEntities = listEntities("habit");
  const habits: HabitView[] = habitStats(all, habitEntities).map((h) => ({
    id: h.entity.id,
    name: h.entity.name,
    streak: h.streak,
    last30: h.last30,
    doneToday: all.some((e) => e.type === "habit" && e.entityIds.includes(h.entity.id) && dayKey(e.ts) === today),
  }));

  const badEntities = listEntities("bad_habit");
  const badSummary = badEntities.map((b) => {
    const evs = all.filter((e) => e.type === "bad_habit" && e.entityIds.includes(b.id));
    const triggers = new Map<string, number>();
    evs.forEach((e) => {
      const t = e.structured.trigger as string | undefined;
      if (t) triggers.set(t, (triggers.get(t) ?? 0) + 1);
    });
    const topTrigger = [...triggers.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return {
      entity: b,
      count: evs.length,
      last: evs.sort((x, y) => (x.ts < y.ts ? 1 : -1))[0]?.ts ?? null,
      topTrigger,
    };
  });

  const journals = listEvents({ type: "journal", limit: 6 });

  return (
    <div className="space-y-8">
      <PageHeader
        icon={BrainCircuit}
        title="Mind"
        tagline="The inner world — mood, focus, habits, and the honest stuff."
        color={C}
        right={
          <Link href="/mirror" className="group inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-fg transition-all hover:border-[var(--color-mind)]/40">
            See your personality <ArrowRight size={15} className="text-faint transition-transform group-hover:translate-x-0.5" />
          </Link>
        }
      />

      {/* Mood / focus / stress */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Mood", t: mood, color: C },
          { label: "Focus", t: focus, color: "var(--color-accent)" },
          { label: "Stress", t: stress, color: "var(--color-people)", good: "down" as const },
        ].map((m) => (
          <GlassCard key={m.label}>
            <Stat label={`${m.label} · 7-day`} value={m.t.current ?? "—"} unit="/10" delta={m.t.delta} color={m.color} good={m.good ?? "up"} />
            <div className="mt-3">
              <Sparkline data={series.slice(-21).map((d) => d[m.label.toLowerCase() as "mood" | "focus" | "stress"])} color={m.color} height={46} />
            </div>
          </GlassCard>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Habits */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2">
            <Repeat size={16} style={{ color: C }} />
            <h2 className="font-display text-base font-semibold">Habits you&apos;re building</h2>
          </div>
          <HabitTicker habits={habits} />
        </GlassCard>

        {/* Bad habits */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2">
            <CircleAlert size={16} style={{ color: "var(--color-bad)" }} />
            <h2 className="font-display text-base font-semibold">The honest part</h2>
          </div>
          {badSummary.length === 0 ? (
            <Empty>No bad habits tracked. When you&apos;re ready, capture one — no shame, just data.</Empty>
          ) : (
            <div className="space-y-3">
              {badSummary.map((b) => (
                <div key={b.entity.id} className="rounded-xl border border-white/6 bg-white/[0.02] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-fg capitalize">{b.entity.name}</span>
                    <span className="tabular text-xs text-muted">{b.count}× / 30d</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {b.topTrigger && (
                      <Chip color="var(--color-bad)">trigger: {b.topTrigger}</Chip>
                    )}
                    {b.last && <span className="text-[11px] text-faint">last {relativeTime(b.last)}</span>}
                  </div>
                </div>
              ))}
              <p className="pt-1 text-xs leading-relaxed text-faint">
                NorthStar finds the triggers behind these so you can break the loop — not feel guilty about it.
              </p>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Journal */}
      <GlassCard>
        <div className="mb-4 flex items-center gap-2">
          <BookOpen size={16} style={{ color: C }} />
          <h2 className="font-display text-base font-semibold">Journal</h2>
        </div>
        {journals.length === 0 ? (
          <Empty>No journal entries yet. Capture a longer reflection and it lands here.</Empty>
        ) : (
          <div className="space-y-3">
            {journals.map((j) => {
              const s = j.sentiment ?? 0;
              const color = s > 0.15 ? "var(--color-good)" : s < -0.15 ? "var(--color-bad)" : "var(--color-faint)";
              return (
                <div key={j.id} className="relative rounded-xl border border-white/6 bg-white/[0.02] p-4 pl-5">
                  <span className="absolute inset-y-3 left-0 w-[3px] rounded-full" style={{ background: color }} />
                  <p className="text-sm leading-relaxed text-fg/90">{j.rawText}</p>
                  <div className="mt-2 font-mono text-[10px] text-faint">
                    {new Date(j.ts).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {formatTime(j.ts)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
