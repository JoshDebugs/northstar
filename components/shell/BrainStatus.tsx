"use client";
import { useEffect, useState } from "react";
import { Cpu } from "lucide-react";

export function BrainStatus() {
  const [online, setOnline] = useState<boolean | null>(null);
  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setOnline(!!d.brain?.online))
      .catch(() => setOnline(false));
  }, []);

  const color = online ? "var(--color-accent)" : "var(--color-faint)";
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 text-xs">
      <span className="relative flex">
        <span
          className="size-2 rounded-full"
          style={{ background: color, boxShadow: online ? `0 0 10px ${color}` : undefined }}
        />
        {online && (
          <span
            className="absolute inset-0 animate-ping rounded-full"
            style={{ background: color, opacity: 0.5 }}
          />
        )}
      </span>
      <Cpu size={13} className="text-faint" />
      <span className="text-muted">
        {online === null ? "Brain…" : online ? "Brain online · Claude" : "Brain offline · local"}
      </span>
    </div>
  );
}
