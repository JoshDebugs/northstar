import { Flag, Hammer, Lightbulb, Rocket, Target } from "lucide-react";
import { listEntities, listEvents } from "@/lib/db";
import { projectStats } from "@/lib/analytics";
import { relativeTime } from "@/lib/utils";
import { PageHeader } from "@/components/PageHeader";
import { GlassCard, Empty, Chip, ProgressBar, Eyebrow } from "@/components/ui";
import { AddEntity } from "@/components/cards/AddEntity";

export const dynamic = "force-dynamic";
const C = "var(--color-craft)";

export default function CraftPage() {
  const all = listEvents();
  const projects = projectStats(all, listEntities("project"));
  const maxMin = Math.max(60, ...projects.map((p) => p.minutes));
  const ideas = listEvents({ type: "idea", limit: 10 });
  const goals = listEntities("goal");
  const shortGoals = goals.filter((g) => g.attributes.horizon === "short");
  const longGoals = goals.filter((g) => g.attributes.horizon !== "short");

  return (
    <div className="space-y-8">
      <PageHeader
        icon={Hammer}
        title="Craft"
        tagline="What you build — ideas, projects, and the goals behind them."
        color={C}
        right={<AddEntity kind="project" color={C} label="New project" placeholder="Project name" />}
      />

      {/* Projects */}
      <GlassCard>
        <div className="mb-4 flex items-center gap-2">
          <Rocket size={16} style={{ color: C }} />
          <h2 className="font-display text-base font-semibold">Projects & momentum</h2>
        </div>
        {projects.length === 0 ? (
          <Empty icon={<Rocket size={22} />}>No projects yet. Add one, or capture &ldquo;worked on X for an hour&rdquo;.</Empty>
        ) : (
          <div className="space-y-4">
            {projects.map((p) => {
              const stale = p.staleDays !== null && p.staleDays >= 14 && p.minutes < 300;
              return (
                <div key={p.entity.id} className="rounded-2xl border border-white/6 bg-white/[0.02] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-fg">{p.entity.name}</span>
                      {stale && <Chip color="var(--color-bad)">stale · {p.staleDays}d</Chip>}
                    </div>
                    <span className="tabular text-xs text-muted">{Math.round(p.minutes / 60)}h · {p.updates} sessions</span>
                  </div>
                  <div className="mt-2.5">
                    <ProgressBar value={(p.minutes / maxMin) * 100} color={stale ? "var(--color-bad)" : C} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-faint">
                    <span>{(p.entity.attributes.note as string) || (p.entity.attributes.status as string) || "active"}</span>
                    <span>last touched {p.lastTouched ? relativeTime(p.lastTouched) : "never"}</span>
                  </div>
                  {stale && (
                    <p className="mt-2 rounded-lg bg-[var(--color-bad)]/8 px-3 py-2 text-xs text-[var(--color-bad)]/90">
                      Honest mirror: real, or a fantasy you&apos;re holding onto? Schedule time this week or let it go.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Goals */}
        <GlassCard>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target size={16} style={{ color: C }} />
              <h2 className="font-display text-base font-semibold">Goals</h2>
            </div>
            <AddEntity kind="goal" color={C} label="Add goal" placeholder="What are you aiming at?" withHorizon />
          </div>
          {goals.length === 0 ? (
            <Empty>Define what you&apos;re working toward — short and long term.</Empty>
          ) : (
            <div className="space-y-5">
              {shortGoals.length > 0 && (
                <GoalGroup label="Short-term" goals={shortGoals} />
              )}
              {longGoals.length > 0 && (
                <GoalGroup label="Long-term · identity" goals={longGoals} />
              )}
            </div>
          )}
        </GlassCard>

        {/* Ideas */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2">
            <Lightbulb size={16} style={{ color: "#f59e0b" }} />
            <h2 className="font-display text-base font-semibold">Idea inbox</h2>
          </div>
          {ideas.length === 0 ? (
            <Empty icon={<Lightbulb size={22} />}>
              Shower thoughts go here. Capture &ldquo;idea: …&rdquo; and never lose one again.
            </Empty>
          ) : (
            <div className="space-y-2">
              {ideas.map((i) => (
                <div key={i.id} className="flex items-start gap-3 rounded-xl border border-white/6 bg-white/[0.02] px-3.5 py-3">
                  <Lightbulb size={15} className="mt-0.5 shrink-0 text-[#f59e0b]" />
                  <div className="min-w-0">
                    <p className="text-sm text-fg/90">{i.rawText}</p>
                    <span className="text-[11px] text-faint">{relativeTime(i.ts)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}

function GoalGroup({ label, goals }: { label: string; goals: ReturnType<typeof listEntities> }) {
  return (
    <div>
      <Eyebrow color={C}>{label}</Eyebrow>
      <div className="mt-2 space-y-2">
        {goals.map((g) => (
          <div key={g.id} className="flex items-start gap-3 rounded-xl border border-white/6 bg-white/[0.02] px-3.5 py-3">
            <Flag size={14} className="mt-0.5 shrink-0" style={{ color: C }} />
            <div>
              <p className="text-sm text-fg">{g.name}</p>
              {g.attributes.due ? <span className="text-[11px] text-faint">due {String(g.attributes.due)}</span> : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
