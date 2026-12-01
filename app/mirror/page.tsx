import Link from "next/link";
import { Aperture, Quote, Sparkles } from "lucide-react";
import { getSettings, listEntities, listEvents, listInsights } from "@/lib/db";
import { dailySeries, inferOcean, trend } from "@/lib/analytics";
import { PILLARS, type Pillar } from "@/lib/types";
import { pillarColor, PILLAR_META } from "@/lib/utils";
import { PageHeader } from "@/components/PageHeader";
import { GlassCard, Eyebrow, ProgressBar, Chip } from "@/components/ui";
import { Radar, Sparkline } from "@/components/charts";
import { InsightsFeed } from "@/components/mirror/InsightsFeed";
import { AdvisorChat } from "@/components/mirror/AdvisorChat";

export const dynamic = "force-dynamic";
const C = "var(--color-accent-2)";

const TRAITS: { key: "o" | "c" | "e" | "a" | "n"; label: string; desc: string }[] = [
  { key: "o", label: "Openness", desc: "curiosity, ideas, novelty" },
  { key: "c", label: "Conscientiousness", desc: "discipline, follow-through" },
  { key: "e", label: "Extraversion", desc: "energy from people" },
  { key: "a", label: "Agreeableness", desc: "warmth, cooperation" },
  { key: "n", label: "Neuroticism", desc: "emotional volatility" },
];

export default function MirrorPage() {
  const settings = getSettings();
  const all = listEvents();
  const entities = listEntities();
  const series = dailySeries(all, 30);
  const ocean = settings.ocean ?? inferOcean(all, entities);
  const insights = listInsights();
  const fromQuiz = !!settings.ocean;

  // values inferred from where energy goes
  const pillarCounts = PILLARS.map((p) => ({
    p,
    n: all.filter((e) => e.pillar === p).length,
  })).sort((a, b) => b.n - a.n);
  const valueMap: Record<Exclude<Pillar, "meta">, string> = {
    body: "Vitality",
    mind: "Self-knowledge",
    people: "Connection",
    craft: "Building",
  };
  const values = settings.values.length
    ? settings.values
    : pillarCounts.slice(0, 3).map((x) => valueMap[x.p]);

  const portrait = buildPortrait(ocean);
  const contradictions = buildContradictions(all, series, ocean);
  const moodSeries = series.map((d) => d.mood);
  const craftSeries = series.map((d) => d.craftMinutes);

  return (
    <div className="space-y-8">
      <PageHeader icon={Aperture} title="The Mirror" tagline="Who you actually are — reflected from your own data." color={C} />

      {/* Personality */}
      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard accent={C}>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Personality</h2>
            <Chip color={C}>{fromQuiz ? "Big Five · quiz" : "inferred from behavior"}</Chip>
          </div>
          <div className="grid items-center gap-4 sm:grid-cols-[auto_1fr]">
            <div className="flex justify-center">
              <Radar
                axes={TRAITS.map((t) => ({ label: t.label.slice(0, 4).toUpperCase(), value: ocean[t.key] }))}
                color={C}
                size={220}
              />
            </div>
            <div className="space-y-2.5">
              {TRAITS.map((t) => (
                <div key={t.key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-fg">{t.label}</span>
                    <span className="tabular font-mono text-faint">{ocean[t.key]}</span>
                  </div>
                  <ProgressBar value={ocean[t.key]} color={C} />
                </div>
              ))}
            </div>
          </div>
          {!fromQuiz && (
            <Link href="/settings" className="mt-4 inline-block text-xs text-muted underline-offset-2 hover:underline">
              Take the Big Five quiz for a sharper read →
            </Link>
          )}
        </GlassCard>

        <GlassCard>
          <h2 className="mb-3 font-display text-base font-semibold">Who am I, really?</h2>
          <div className="flex gap-3 rounded-2xl border border-white/6 bg-white/[0.02] p-4">
            <Quote size={18} className="shrink-0 text-[var(--color-accent-2)]" />
            <p className="text-balance text-[15px] leading-relaxed text-fg/90">{portrait}</p>
          </div>

          <div className="mt-5">
            <Eyebrow>Values · where your energy actually goes</Eyebrow>
            <div className="mt-2 flex flex-wrap gap-2">
              {values.map((v) => (
                <Chip key={v} color={C}>{v}</Chip>
              ))}
            </div>
          </div>

          {contradictions.length > 0 && (
            <div className="mt-5">
              <Eyebrow>Contradictions</Eyebrow>
              <ul className="mt-2 space-y-2">
                {contradictions.map((c, i) => (
                  <li key={i} className="flex gap-2 text-sm text-muted">
                    <span className="text-[var(--color-warn)]">⚡</span>
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Advisor + Insights */}
      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard accent={C}>
          <AdvisorChat />
        </GlassCard>
        <GlassCard>
          <InsightsFeed initial={insights} />
        </GlassCard>
      </div>

      {/* Trajectory */}
      <GlassCard>
        <div className="mb-4 flex items-center gap-2">
          <Sparkles size={16} style={{ color: C }} />
          <h2 className="font-display text-base font-semibold">Trajectory · last 30 days</h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Eyebrow color="var(--color-mind)">Mood</Eyebrow>
            <div className="mt-1">
              <Sparkline data={moodSeries} color="var(--color-mind)" height={70} />
            </div>
          </div>
          <div>
            <Eyebrow color="var(--color-craft)">Time building (min/day)</Eyebrow>
            <div className="mt-1">
              <Sparkline data={craftSeries} color="var(--color-craft)" height={70} />
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

function buildPortrait(o: { o: number; c: number; e: number; a: number; n: number }): string {
  const hi = (v: number) => v >= 60;
  const lo = (v: number) => v <= 40;
  const bits: string[] = [];
  if (hi(o.o)) bits.push("You run on ideas and novelty");
  else if (lo(o.o)) bits.push("You prefer the proven over the novel");
  if (hi(o.c)) bits.push("and you follow through with real discipline");
  else if (lo(o.c)) bits.push("though follow-through is where you slip");
  if (hi(o.e)) bits.push("People recharge you");
  else if (lo(o.e)) bits.push("You refuel in solitude");
  if (hi(o.n)) bits.push("but your emotional weather swings hard — usually when sleep and structure slip.");
  else if (lo(o.n)) bits.push("and you stay steady under pressure.");
  else bits.push("and you're fairly even-keeled.");
  return bits.join(", ").replace(/, but/, ", but").replace(/, and/g, ", and") + ".";
}

function buildContradictions(
  all: ReturnType<typeof listEvents>,
  series: ReturnType<typeof dailySeries>,
  ocean: { c: number; e: number },
): string[] {
  const out: string[] = [];
  const sleepVals = series.map((d) => d.sleepHours).filter((v): v is number => v !== null);
  const avgSleep = sleepVals.length ? sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length : 7;
  const hasFitness = all.some((e) => e.type === "workout") || listIncludesHabit(all);
  if (hasFitness && avgSleep < 6.8)
    out.push("You invest in your body but undersleep — the one input that powers all the others.");

  const badCount = all.filter((e) => e.type === "bad_habit").length;
  if (ocean.c >= 55 && badCount >= 5)
    out.push("You're disciplined in public and looser in private — your bad habits cluster when no one's watching.");

  const social = all.filter((e) => e.type === "interaction").length;
  if (ocean.e >= 55 && social < series.length * 0.3)
    out.push("You're energized by people yet you've been isolating — exactly when you need them most.");

  return out.slice(0, 3);
}

function listIncludesHabit(all: ReturnType<typeof listEvents>) {
  return all.some((e) => e.type === "habit");
}
