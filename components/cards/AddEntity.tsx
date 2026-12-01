"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import type { EntityKind } from "@/lib/types";

export function AddEntity({
  kind,
  color,
  placeholder,
  label,
  withHorizon,
}: {
  kind: EntityKind;
  color: string;
  placeholder: string;
  label: string;
  withHorizon?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [horizon, setHorizon] = useState<"short" | "long">("short");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!name.trim()) return;
    setBusy(true);
    const attributes: Record<string, unknown> = {};
    if (note.trim()) attributes.note = note.trim();
    if (withHorizon) attributes.horizon = horizon;
    await fetch("/api/entities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, name, attributes }),
    });
    setName("");
    setNote("");
    setBusy(false);
    setOpen(false);
    router.refresh();
  }

  if (!open)
    return (
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-3 py-1.5 text-sm text-muted transition-all hover:text-fg"
        style={{ borderColor: `${color}30` }}
      >
        <Plus size={14} style={{ color }} /> {label}
      </button>
    );

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder={placeholder}
        className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-faint"
      />
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="A note (optional)"
        className="mt-2 w-full border-t border-white/6 bg-transparent pt-2 text-xs text-muted outline-none placeholder:text-faint"
      />
      <div className="mt-3 flex items-center justify-between gap-2">
        {withHorizon ? (
          <div className="inline-flex rounded-lg border border-white/8 bg-white/[0.03] p-0.5 text-xs">
            {(["short", "long"] as const).map((h) => (
              <button
                key={h}
                onClick={() => setHorizon(h)}
                className="rounded-md px-2.5 py-1 capitalize"
                style={horizon === h ? { background: `${color}22`, color } : { color: "var(--color-muted)" }}
              >
                {h === "short" ? "Short-term" : "Long-term"}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button onClick={() => setOpen(false)} className="rounded-lg px-3 py-1.5 text-sm text-muted hover:text-fg">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy || !name.trim()}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
            style={{ background: color }}
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
