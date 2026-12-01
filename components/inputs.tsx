"use client";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function Slider({
  value,
  min = 1,
  max = 10,
  step = 1,
  onChange,
  color = "var(--color-accent)",
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
  color?: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="relative flex h-7 items-center">
      <div className="absolute h-1.5 w-full rounded-full bg-white/10" />
      <div
        className="absolute h-1.5 rounded-full"
        style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}88, ${color})`, boxShadow: `0 0 10px ${color}66` }}
      />
      <div
        className="absolute size-4 -translate-x-1/2 rounded-full border-2 bg-[#ffffff]"
        style={{ left: `${pct}%`, borderColor: color, boxShadow: `0 0 10px ${color}aa` }}
      />
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 w-full cursor-pointer opacity-0"
      />
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-xl border border-white/8 bg-white/[0.03] p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-medium transition-all",
            value === o.value ? "bg-white/8 text-fg" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = "ghost",
  disabled,
  className,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  const styles: Record<string, string> = {
    primary: "text-white",
    ghost: "border border-white/12 bg-white/[0.03] text-fg hover:border-white/25 hover:bg-white/[0.06]",
    danger: "border border-[var(--color-bad)]/30 bg-[var(--color-bad)]/10 text-[var(--color-bad)] hover:bg-[var(--color-bad)]/16",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all disabled:opacity-40",
        styles[variant],
        className,
      )}
      style={variant === "primary" ? { background: "linear-gradient(135deg,#6d5efc,#8b5cf6)", boxShadow: "0 0 20px -4px rgba(109,94,252,0.5)" } : undefined}
    >
      {children}
    </button>
  );
}
