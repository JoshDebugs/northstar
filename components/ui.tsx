import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/* Presentational primitives (server-safe — no hooks, no handlers). */

export function GlassCard({
  children,
  className,
  accent,
  glow,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  accent?: string; // css color for top hairline + glow
  glow?: boolean;
  as?: "div" | "section" | "article";
}) {
  return (
    <Tag
      className={cn(
        "glass relative overflow-hidden rounded-3xl p-5 transition-all duration-300",
        className,
      )}
      style={
        accent
          ? ({
              boxShadow: glow
                ? `0 24px 60px -24px rgba(0,0,0,0.7), 0 0 40px -16px ${accent}`
                : undefined,
            } as React.CSSProperties)
          : undefined
      }
    >
      {accent && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70"
          style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
        />
      )}
      {children}
    </Tag>
  );
}

export function SectionTitle({
  children,
  sub,
  right,
}: {
  children: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-lg font-semibold tracking-tight text-fg">{children}</h2>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Eyebrow({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span className="kicker text-[10px] text-muted" style={color ? { color } : undefined}>
      {children}
    </span>
  );
}

export function Stat({
  label,
  value,
  unit,
  delta,
  color,
  good = "up",
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  delta?: number | null;
  color?: string;
  good?: "up" | "down" | "none";
}) {
  const positive = delta != null && delta > 0.05;
  const negative = delta != null && delta < -0.05;
  const isGood =
    good === "none" ? null : (good === "up" && positive) || (good === "down" && negative);
  const deltaColor =
    isGood === null ? "text-muted" : isGood ? "text-[var(--color-good)]" : "text-[var(--color-bad)]";
  return (
    <div>
      <Eyebrow>{label}</Eyebrow>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="tabular font-display text-3xl font-semibold leading-none" style={color ? { color } : undefined}>
          {value}
        </span>
        {unit && <span className="text-sm text-muted">{unit}</span>}
      </div>
      {delta != null && (
        <div className={cn("mt-1 text-xs tabular", deltaColor)}>
          {positive ? "↑" : negative ? "↓" : "→"} {Math.abs(delta)} vs prior week
        </div>
      )}
    </div>
  );
}

export function Chip({
  children,
  color,
  className,
}: {
  children: ReactNode;
  color?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        className,
      )}
      style={
        color
          ? { borderColor: `${color}40`, color, background: `${color}14` }
          : { borderColor: "var(--color-border)", color: "var(--color-muted)" }
      }
    >
      {children}
    </span>
  );
}

export function Dot({ color }: { color: string }) {
  return (
    <span
      className="inline-block size-1.5 rounded-full"
      style={{ background: color, boxShadow: `0 0 8px ${color}` }}
    />
  );
}

export function ProgressBar({
  value,
  color = "var(--color-accent)",
  className,
}: {
  value: number; // 0..100
  color?: string;
  className?: string;
}) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-white/8", className)}>
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          background: `linear-gradient(90deg, ${color}88, ${color})`,
          boxShadow: `0 0 12px ${color}88`,
        }}
      />
    </div>
  );
}

export function Empty({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/10 px-6 py-10 text-center text-sm text-muted">
      {icon && <div className="text-faint">{icon}</div>}
      {children}
    </div>
  );
}

export function KeyHint({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-md border border-white/12 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-muted">
      {children}
    </kbd>
  );
}
