"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Flame, Plus } from "lucide-react";
import { Empty } from "@/components/ui";
import { useShell } from "@/components/shell/AppShell";

export interface HabitView {
  id: string;
  name: string;
  streak: number;
  last30: number;
  doneToday: boolean;
}

export function HabitTicker({ habits }: { habits: HabitView[] }) {
  const router = useRouter();
  const { toast } = useShell();
  const [pending, setPending] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");

  async function tick(h: HabitView) {
    if (h.doneToday) return;
    setPending(h.id);
    await fetch("/api/log", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        type: "habit",
        pillar: "mind",
        rawText: `${h.name} done`,
        structured: { name: h.name, done: true },
        entityIds: [h.id],
      }),
    });
    setPending(null);
    toast({ title: `${h.name} ✓`, kind: "success" });
    router.refresh();
  }

  async function addHabit() {
    if (!name.trim()) return;
    await fetch("/api/entities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "habit", name }),
    });
    setName("");
    setAdding(false);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      {habits.length === 0 && <Empty>No habits yet. Define one you want to build.</Empty>}
      {habits.map((h) => (
        <button
          key={h.id}
          onClick={() => tick(h)}
          disabled={pending === h.id}
          className="flex w-full items-center gap-3 rounded-xl border border-white/6 bg-white/[0.02] px-3.5 py-2.5 text-left transition-all hover:border-white/14"
        >
          <span
            className="grid size-7 shrink-0 place-items-center rounded-full border transition-all"
            style={
              h.doneToday
                ? { background: "var(--color-mind)", borderColor: "var(--color-mind)" }
                : { borderColor: "rgba(20,24,34,0.18)" }
            }
          >
            {h.doneToday && <Check size={15} className="text-white" />}
          </span>
          <span className="flex-1">
            <span className="block text-sm font-medium text-fg">{h.name}</span>
            <span className="block text-[11px] text-faint">{h.last30}/30 days this month</span>
          </span>
          {h.streak > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f59e0b]/12 px-2 py-1 text-xs font-medium text-[#f59e0b]">
              <Flame size={12} /> {h.streak}
            </span>
          )}
        </button>
      ))}

      {adding ? (
        <div className="flex gap-2">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addHabit()}
            placeholder="e.g. Meditation"
            className="flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm outline-none focus:border-[var(--color-mind)]/50"
          />
          <button onClick={addHabit} className="rounded-xl bg-[var(--color-mind)]/16 px-3 text-sm text-[var(--color-mind)]">
            Add
          </button>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/10 py-2.5 text-sm text-muted transition-colors hover:text-fg"
        >
          <Plus size={14} /> New habit
        </button>
      )}
    </div>
  );
}
