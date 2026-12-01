"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Cpu,
  Download,
  KeyRound,
  Shield,
  User,
} from "lucide-react";
import type { Ocean, Settings } from "@/lib/types";
import { GlassCard, Eyebrow } from "@/components/ui";
import { Slider, Button } from "@/components/inputs";
import { useShell } from "@/components/shell/AppShell";

function toneLabel(t: number) {
  if (t < 25) return "Gentle coach";
  if (t < 50) return "Warm but honest";
  if (t < 75) return "Direct & candid";
  return "Brutally honest";
}

const QUESTIONS: { trait: keyof Ocean; text: string }[] = [
  { trait: "o", text: "I love exploring new ideas and experiences." },
  { trait: "o", text: "I enjoy abstract, creative, or unconventional thinking." },
  { trait: "c", text: "I follow through on commitments, even when it's hard." },
  { trait: "c", text: "I keep my life organized and on schedule." },
  { trait: "e", text: "I feel energized after being around people." },
  { trait: "e", text: "I naturally initiate conversations and plans." },
  { trait: "a", text: "I prioritize cooperation and others' feelings." },
  { trait: "a", text: "I give people the benefit of the doubt." },
  { trait: "n", text: "I often feel anxious, stressed, or down." },
  { trait: "n", text: "Small setbacks can affect my mood for a while." },
];

export function SettingsClient({ initial, brainOnline, model }: { initial: Settings; brainOnline: boolean; model: string | null }) {
  const router = useRouter();
  const { toast } = useShell();
  const [name, setName] = useState(initial.userName);
  const [tone, setTone] = useState(initial.tone);
  const [savedProfile, setSavedProfile] = useState(false);

  const [quizOpen, setQuizOpen] = useState(false);
  const [answers, setAnswers] = useState<number[]>(Array(QUESTIONS.length).fill(3));
  const [ocean, setOcean] = useState<Ocean | null>(initial.ocean);

  const [confirmWipe, setConfirmWipe] = useState(false);

  async function saveProfile() {
    await patch({ userName: name, tone, onboarded: true });
    setSavedProfile(true);
    setTimeout(() => setSavedProfile(false), 1800);
    toast({ title: "Settings saved", kind: "success" });
    router.refresh();
  }

  async function patch(body: Partial<Settings>) {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  async function saveQuiz() {
    const byTrait: Record<keyof Ocean, number[]> = { o: [], c: [], e: [], a: [], n: [] };
    QUESTIONS.forEach((q, i) => byTrait[q.trait].push(answers[i]));
    const score = (arr: number[]) => Math.round(((arr.reduce((a, b) => a + b, 0) / arr.length - 1) / 4) * 100);
    const next: Ocean = { o: score(byTrait.o), c: score(byTrait.c), e: score(byTrait.e), a: score(byTrait.a), n: score(byTrait.n) };
    setOcean(next);
    setQuizOpen(false);
    await patch({ ocean: next });
    toast({ title: "Personality saved", kind: "success" });
    router.refresh();
  }

  async function wipe(reseed: boolean) {
    await fetch("/api/reset", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reseed }),
    });
    setConfirmWipe(false);
    toast({ title: reseed ? "Reset & reseeded" : "Everything wiped", kind: "success" });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Profile + tone */}
      <GlassCard>
        <div className="mb-4 flex items-center gap-2">
          <User size={16} style={{ color: "var(--color-accent)" }} />
          <h2 className="font-display text-base font-semibold">You & the voice</h2>
        </div>
        <label className="block">
          <Eyebrow>What should I call you?</Eyebrow>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--color-accent)]/50"
          />
        </label>
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <Eyebrow>AI tone</Eyebrow>
            <span className="text-sm font-medium" style={{ color: tone >= 75 ? "var(--color-people)" : "var(--color-accent)" }}>
              {toneLabel(tone)}
            </span>
          </div>
          <Slider value={tone} min={0} max={100} step={1} onChange={setTone} color={tone >= 75 ? "var(--color-people)" : "var(--color-accent)"} />
          <div className="mt-1.5 flex justify-between text-[11px] text-faint">
            <span>Gentle</span>
            <span>Brutal</span>
          </div>
        </div>
        <Button variant="primary" onClick={saveProfile} className="mt-5">
          {savedProfile ? <><Check size={15} /> Saved</> : "Save"}
        </Button>
      </GlassCard>

      {/* Brain status */}
      <GlassCard accent={brainOnline ? "var(--color-accent)" : undefined}>
        <div className="mb-3 flex items-center gap-2">
          <Cpu size={16} style={{ color: "var(--color-accent)" }} />
          <h2 className="font-display text-base font-semibold">The Brain</h2>
        </div>
        <div className="flex items-center gap-2.5 text-sm">
          <span className="size-2.5 rounded-full" style={{ background: brainOnline ? "var(--color-good)" : "var(--color-faint)", boxShadow: brainOnline ? "0 0 10px var(--color-good)" : undefined }} />
          {brainOnline ? (
            <span className="text-fg">Online — using <span className="font-mono text-xs">{model}</span></span>
          ) : (
            <span className="text-muted">Offline — running the local heuristic engine</span>
          )}
        </div>
        {!brainOnline && (
          <div className="mt-3 flex gap-2 rounded-xl border border-white/8 bg-white/[0.02] p-3 text-xs leading-relaxed text-muted">
            <KeyRound size={14} className="mt-0.5 shrink-0 text-[var(--color-accent)]" />
            <span>
              To unlock real AI parsing, briefings, and the advisor: create <span className="font-mono text-fg">.env.local</span> in the project root with{" "}
              <span className="font-mono text-fg">ANTHROPIC_API_KEY=sk-…</span> and restart. Everything still works offline without it.
            </span>
          </div>
        )}
      </GlassCard>

      {/* Personality */}
      <GlassCard>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Personality (Big Five)</h2>
          {ocean && !quizOpen && (
            <span className="text-xs text-muted">saved · O{ocean.o} C{ocean.c} E{ocean.e} A{ocean.a} N{ocean.n}</span>
          )}
        </div>
        {!quizOpen ? (
          <div>
            <p className="text-sm text-muted">
              {ocean
                ? "You've taken the quiz. NorthStar keeps refining this from your behavior over time."
                : "Take it once for a grounded baseline. NorthStar refines it continuously from how you actually live."}
            </p>
            <Button onClick={() => setQuizOpen(true)} className="mt-4">
              {ocean ? "Retake quiz" : "Take the 2-minute quiz"}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {QUESTIONS.map((q, i) => (
              <div key={i}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="text-fg/90">{q.text}</span>
                  <span className="tabular font-mono text-xs text-faint">{answers[i]}</span>
                </div>
                <Slider
                  value={answers[i]}
                  min={1}
                  max={5}
                  onChange={(v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)))}
                  color="var(--color-accent-2)"
                />
              </div>
            ))}
            <div className="flex gap-2 pt-1">
              <Button variant="primary" onClick={saveQuiz}>Save personality</Button>
              <Button onClick={() => setQuizOpen(false)}>Cancel</Button>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Privacy & data */}
      <GlassCard>
        <div className="mb-3 flex items-center gap-2">
          <Shield size={16} style={{ color: "var(--color-good)" }} />
          <h2 className="font-display text-base font-semibold">Privacy & data</h2>
        </div>
        <p className="text-sm leading-relaxed text-muted">
          Your data lives only on this machine, in a single local file. No cloud, no ads, no snooping. You own the export, and the kill switch is real.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href="/api/export" target="_blank" rel="noreferrer">
            <Button><Download size={15} /> Export everything</Button>
          </a>
          <Button onClick={() => wipe(true)}>Reset to sample data</Button>
        </div>

        <div className="mt-5 rounded-2xl border border-[var(--color-bad)]/25 bg-[var(--color-bad)]/[0.05] p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle size={15} className="text-[var(--color-bad)]" />
            <span className="text-sm font-semibold text-[var(--color-bad)]">Kill switch</span>
          </div>
          <p className="mt-1.5 text-xs text-muted">Permanently wipe every event, entity, insight, and conversation. There&apos;s no undo.</p>
          {!confirmWipe ? (
            <Button variant="danger" onClick={() => setConfirmWipe(true)} className="mt-3">Wipe everything</Button>
          ) : (
            <div className="mt-3 flex gap-2">
              <Button variant="danger" onClick={() => wipe(false)}>Yes, delete it all</Button>
              <Button onClick={() => setConfirmWipe(false)}>Cancel</Button>
            </div>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
