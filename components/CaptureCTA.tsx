"use client";
import { Sparkles } from "lucide-react";
import { useShell } from "@/components/shell/AppShell";

export function CaptureCTA({ label = "Capture something" }: { label?: string }) {
  const { openPalette } = useShell();
  return (
    <button
      onClick={openPalette}
      className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-2 text-sm text-fg transition-all hover:border-[var(--color-accent)]/40"
    >
      <Sparkles size={15} style={{ color: "var(--color-accent)" }} />
      {label}
    </button>
  );
}
