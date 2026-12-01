"use client";
import { useState } from "react";
import { ChevronDown, RefreshCw, Sparkles, X } from "lucide-react";
import type { Insight } from "@/lib/types";
import { pillarColor } from "@/lib/utils";
import { Empty } from "@/components/ui";
import { useShell } from "@/components/shell/AppShell";

const KIND_LABEL: Record<Insight["kind"], string> = {
  correlation: "Correlation",
  pattern: "Pattern",
  nudge: "Nudge",
  briefing: "Briefing",
};

export function InsightsFeed({ initial }: { initial: Insight[] }) {
  const { toast } = useShell();
  const [insights, setInsights] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  async function rerun() {
    setBusy(true);
    const res = await fetch("/api/insights", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    const data = await res.json();
    setInsights(data.insights ?? []);
    setBusy(false);
    toast({ title: "Correlation engine re-run", kind: "success" });
  }

  async function dismiss(id: string) {
    setInsights((s) => s.filter((i) => i.id !== id));
    await fetch("/api/insights", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "dismiss", id }),
    });
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles size={16} style={{ color: "var(--color-accent)" }} />
          <h2 className="font-display text-base font-semibold">What I&apos;ve noticed</h2>
        </div>
        <button
          onClick={rerun}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-muted transition-all hover:text-fg"
        >
          <RefreshCw size={12} className={busy ? "animate-[spin-slow_0.8s_linear_infinite]" : ""} /> Re-run
        </button>
      </div>

      {insights.length === 0 ? (
        <Empty>No patterns yet. Capture a couple weeks of life and I&apos;ll start connecting dots.</Empty>
      ) : (
        <div className="space-y-3">
          {insights.map((ins) => {
            const color = pillarColor(ins.pillar);
            const isOpen = open === ins.id;
            return (
              <div
                key={ins.id}
                className="group relative overflow-hidden rounded-2xl border border-white/8 bg-white/[0.02] p-4 transition-all hover:bg-white/[0.035]"
              >
                <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: color }} />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-center gap-2">
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide"
                        style={{ background: `${color}18`, color }}
                      >
                        {KIND_LABEL[ins.kind]}
                      </span>
                      <span className="font-mono text-[10px] text-faint">
                        {Math.round(ins.confidence * 100)}% confidence
                      </span>
                    </div>
                    <h3 className="font-display text-[15px] font-semibold leading-snug text-fg">{ins.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{ins.body}</p>
                    {ins.evidence.length > 0 && (
                      <>
                        <button
                          onClick={() => setOpen(isOpen ? null : ins.id)}
                          className="mt-2 inline-flex items-center gap-1 text-xs text-faint hover:text-muted"
                        >
                          <ChevronDown size={12} className={isOpen ? "rotate-180" : ""} /> Evidence
                        </button>
                        {isOpen && (
                          <ul className="mt-2 space-y-1 rounded-xl border border-white/6 bg-black/20 p-3">
                            {ins.evidence.map((e, i) => (
                              <li key={i} className="font-mono text-[11px] text-muted">
                                · {e}
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    )}
                  </div>
                  <button
                    onClick={() => dismiss(ins.id)}
                    className="opacity-0 transition-opacity group-hover:opacity-100 text-faint hover:text-fg"
                    aria-label="Dismiss"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
