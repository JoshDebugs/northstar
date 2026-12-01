import { Activity, Coffee, Droplets, Dumbbell, Moon, Wine } from "lucide-react";
import { listEvents } from "@/lib/db";
import { dailySeries, trend } from "@/lib/analytics";
import { round } from "@/lib/utils";
import { PageHeader } from "@/components/PageHeader";
import { GlassCard, Eyebrow, Stat, ProgressBar } from "@/components/ui";
import { MiniBars, Sparkline } from "@/components/charts";
import { Timeline } from "@/components/Timeline";

export const dynamic = "force-dynamic";
const C = "var(--color-body)";

export default function BodyPage() {
  const all = listEvents();
  const series = dailySeries(all, 30);
  const last14 = series.slice(-14);

  const sleep = trend(series, "sleepHours");
  const energy = trend(series, "energy");
  const workout = trend(series, "workoutMinutes");
  const caffeine = trend(series, "caffeine");

  const activeDays = series.filter((d) => d.workoutMinutes > 0).length;
  const qualities = series.map((d) => d.sleepQuality).filter((q): q is number => q !== null);
  const avgQuality = qualities.length ? round(qualities.reduce((a, b) => a + b, 0) / qualities.length, 1) : 0;
  const water = trend(series, "water");
  const alcohol = series.reduce((a, d) => a + d.alcohol, 0);
  const calories = trend(series, "calories");

  const bodyEvents = listEvents({ pillar: "body", limit: 24 });

  return (
    <div className="space-y-8">
      <PageHeader icon={Activity} title="Body" tagline="The physical machine — sleep, diet, energy, movement." color={C} />

      {/* Stat rail */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <GlassCard className="!p-4">
          <Stat label="Avg sleep" value={sleep.avg ?? "—"} unit="h" delta={sleep.delta} color={C} />
        </GlassCard>
        <GlassCard className="!p-4">
          <Stat label="Avg energy" value={energy.avg ?? "—"} unit="/10" delta={energy.delta} color="#f59e0b" />
        </GlassCard>
        <GlassCard className="!p-4">
          <Stat label="Movement" value={Math.round(workout.avg ?? 0)} unit="min/day" delta={workout.delta} color={C} />
        </GlassCard>
        <GlassCard className="!p-4">
          <Stat label="Caffeine" value={Math.round(caffeine.avg ?? 0)} unit="mg/day" delta={caffeine.delta} color="#f59e0b" good="down" />
        </GlassCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Sleep */}
        <GlassCard className="lg:col-span-2" accent={C}>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Moon size={16} style={{ color: C }} />
              <h2 className="font-display text-base font-semibold">Sleep · last 30 days</h2>
            </div>
            <Eyebrow>quality {avgQuality || "—"}/10</Eyebrow>
          </div>
          <Sparkline data={series.map((d) => d.sleepHours)} color={C} height={120} />
          <div className="mt-4 grid grid-cols-3 gap-4 border-t border-white/6 pt-4">
            <Stat label="7-day avg" value={sleep.current ?? "—"} unit="h" color={C} />
            <Stat label="Consistency" value={avgQuality ? Math.round(avgQuality * 10) : "—"} unit="%" color={C} />
            <Stat label="Nights logged" value={series.filter((d) => d.sleepHours !== null).length} unit="/30" color={C} />
          </div>
        </GlassCard>

        {/* Diet */}
        <GlassCard>
          <div className="mb-4 flex items-center gap-2">
            <Coffee size={16} style={{ color: "#f59e0b" }} />
            <h2 className="font-display text-base font-semibold">Diet & intake</h2>
          </div>
          <div className="space-y-4">
            <Row icon={<Coffee size={14} />} label="Caffeine" value={`${Math.round(caffeine.avg ?? 0)} mg/day`} pct={Math.min(100, ((caffeine.avg ?? 0) / 400) * 100)} color="#f59e0b" />
            <Row icon={<Droplets size={14} />} label="Water" value={`${round(water.avg ?? 0, 1)} /day`} pct={Math.min(100, ((water.avg ?? 0) / 8) * 100)} color="var(--color-craft)" />
            <Row icon={<Wine size={14} />} label="Alcohol (30d)" value={`${alcohol} units`} pct={Math.min(100, (alcohol / 30) * 100)} color="var(--color-people)" />
            <Row icon={<Activity size={14} />} label="Calories" value={calories.avg ? `${Math.round(calories.avg)}/day` : "—"} pct={Math.min(100, ((calories.avg ?? 0) / 2500) * 100)} color="var(--color-body)" />
          </div>
        </GlassCard>
      </div>

      {/* Movement */}
      <GlassCard>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dumbbell size={16} style={{ color: C }} />
            <h2 className="font-display text-base font-semibold">Movement</h2>
          </div>
          <Eyebrow>{activeDays}/30 active days</Eyebrow>
        </div>
        <MiniBars data={last14.map((d) => d.workoutMinutes)} color={C} height={80} />
        <div className="mt-2 flex justify-between font-mono text-[10px] text-faint">
          <span>14 days ago</span>
          <span>today</span>
        </div>
      </GlassCard>

      <GlassCard>
        <h2 className="mb-4 font-display text-base font-semibold">Body log</h2>
        <Timeline events={bodyEvents} />
      </GlassCard>
    </div>
  );
}

function Row({ icon, label, value, pct, color }: { icon: React.ReactNode; label: string; value: string; pct: number; color: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-muted">
          <span style={{ color }}>{icon}</span> {label}
        </span>
        <span className="tabular text-fg">{value}</span>
      </div>
      <ProgressBar value={pct} color={color} />
    </div>
  );
}
