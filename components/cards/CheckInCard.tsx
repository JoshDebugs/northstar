"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { GlassCard } from "@/components/ui";
import { Slider, Button } from "@/components/inputs";
import { useShell } from "@/components/shell/AppShell";

const FIELDS: { key: "mood" | "energy" | "focus" | "stress"; label: string; color: string }[] = [
  { key: "mood", label: "Mood", color: "var(--color-mind)" },
  { key: "energy", label: "Energy", color: "var(--color-body)" },
  { key: "focus", label: "Focus", color: "var(--color-accent)" },
  { key: "stress", label: "Stress", color: "var(--color-people)" },
];

export function CheckInCard({ done }: { done?: boolean }) {
  const router = useRouter();
  const { toast } = useShell();
  const [vals, setVals] = useState({ mood: 6, energy: 6, focus: 6, stress: 4 });
  const [sleep, setSleep] = useState(7);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(done);

  async function submit() {
    setSaving(true);
    await fetch("/api/checkin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...vals, sleepHours: sleep }),
    });
    setSaving(false);
    setSaved(true);
    toast({ title: "Check-in logged", kind: "success" });
    router.refresh();
  }

  if (saved)
    return (
      <GlassCard accent="var(--color-good)">
        <div className="flex items-center gap-3 py-2">
          <span className="grid size-10 place-items-center rounded-full bg-[var(--color-good)]/14 text-[var(--color-good)]">
            <Check size={18} />
          </span>
          <div>
            <div className="text-sm font-medium text-fg">You&apos;ve checked in today</div>
            <button onClick={() => setSaved(false)} className="text-xs text-muted hover:text-fg">
              Log again
            </button>
          </div>
        </div>
      </GlassCard>
    );

  return (
    <GlassCard>
      <h3 className="font-display text-base font-semibold text-fg">How are you, right now?</h3>
      <p className="mb-4 mt-0.5 text-xs text-muted">A 10-second pulse. The more you log, the sharper I get.</p>
      <div className="space-y-3.5">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-muted">{f.label}</span>
              <span className="tabular font-mono" style={{ color: f.color }}>
                {vals[f.key]}/10
              </span>
            </div>
            <Slider
              value={vals[f.key]}
              onChange={(v) => setVals((s) => ({ ...s, [f.key]: v }))}
              color={f.color}
            />
          </div>
        ))}
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-muted">Last night&apos;s sleep</span>
            <span className="tabular font-mono" style={{ color: "var(--color-body)" }}>
              {sleep}h
            </span>
          </div>
          <Slider value={sleep} min={3} max={11} step={0.5} onChange={setSleep} color="var(--color-body)" />
        </div>
      </div>
      <Button variant="primary" onClick={submit} disabled={saving} className="mt-5 w-full">
        {saving ? "Saving…" : "Log check-in"}
      </Button>
    </GlassCard>
  );
}
