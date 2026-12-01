import { BellRing, TrendingDown, TrendingUp, Users } from "lucide-react";
import { listEntities, listEvents } from "@/lib/db";
import { dailySeries, personStats } from "@/lib/analytics";
import { relativeTime } from "@/lib/utils";
import { PageHeader } from "@/components/PageHeader";
import { GlassCard, Empty, Chip } from "@/components/ui";
import { Timeline } from "@/components/Timeline";
import { AddEntity } from "@/components/cards/AddEntity";

export const dynamic = "force-dynamic";
const C = "var(--color-people)";

export default function PeoplePage() {
  const all = listEvents();
  const series = dailySeries(all, 45);
  const people = listEntities("person");
  const stats = personStats(all, people, series);

  const nudges = stats.filter((p) => {
    if (p.moodLift === null || p.moodLift <= 0.5 || !p.lastContact) return false;
    const days = (Date.now() - new Date(p.lastContact).getTime()) / 86400000;
    return days >= 14;
  });

  const interactions = listEvents({ pillar: "people", limit: 20 });

  return (
    <div className="space-y-8">
      <PageHeader
        icon={Users}
        title="People"
        tagline="Your relational world — who charges you, who drains you."
        color={C}
        right={<AddEntity kind="person" color={C} label="Add person" placeholder="Name" />}
      />

      {nudges.length > 0 && (
        <GlassCard accent={C}>
          <div className="mb-3 flex items-center gap-2">
            <BellRing size={16} style={{ color: C }} />
            <h2 className="font-display text-base font-semibold">Worth reaching out</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {nudges.map((p) => (
              <span key={p.entity.id} className="inline-flex items-center gap-2 rounded-full border border-white/8 bg-white/[0.03] px-3 py-1.5 text-sm">
                <span className="font-medium text-fg">{p.entity.name}</span>
                <span className="text-xs text-faint">· lifts you, quiet {p.lastContact ? relativeTime(p.lastContact) : ""}</span>
              </span>
            ))}
          </div>
        </GlassCard>
      )}

      {people.length === 0 ? (
        <GlassCard>
          <Empty icon={<Users size={22} />}>
            No people yet. Capture &ldquo;met Rohan about the raise&rdquo; and a profile builds itself.
          </Empty>
        </GlassCard>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map((p) => {
            const lift = p.moodLift;
            const liftColor = lift === null ? "var(--color-faint)" : lift > 0.3 ? "var(--color-good)" : lift < -0.3 ? "var(--color-bad)" : "var(--color-muted)";
            return (
              <GlassCard key={p.entity.id} className="!p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-full text-sm font-semibold" style={{ background: `${C}1c`, color: C }}>
                      {p.entity.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-fg">{p.entity.name}</div>
                      <div className="text-[11px] text-faint">{(p.entity.attributes.how as string) || "—"}</div>
                    </div>
                  </div>
                </div>
                <div className="mt-3.5 flex items-center justify-between border-t border-white/6 pt-3 text-xs">
                  <span className="text-muted">{p.interactions} interactions</span>
                  <span className="text-faint">{p.lastContact ? relativeTime(p.lastContact) : "never"}</span>
                </div>
                {lift !== null && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-medium" style={{ color: liftColor }}>
                    {lift > 0.3 ? <TrendingUp size={13} /> : lift < -0.3 ? <TrendingDown size={13} /> : null}
                    {lift > 0.3 ? "Lifts your mood" : lift < -0.3 ? "Tends to drain you" : "Neutral"}
                    <span className="font-mono text-faint">({lift > 0 ? "+" : ""}{lift})</span>
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}

      <GlassCard>
        <h2 className="mb-4 font-display text-base font-semibold">Connections log</h2>
        <Timeline events={interactions} />
      </GlassCard>
    </div>
  );
}
