"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Download,
  MessageCircleQuestion,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { NAV } from "./nav";
import { useShell } from "./AppShell";

interface Cmd {
  id: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  color?: string;
  run: () => void;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { submitCapture, toast } = useShell();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ("");
      setSel(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const go = (href: string) => {
    router.push(href);
    onClose();
  };

  const commands: Cmd[] = useMemo(() => {
    const nav: Cmd[] = NAV.map((n) => ({
      id: "nav-" + n.href,
      label: n.label,
      hint: n.desc,
      color: n.color,
      icon: <n.icon size={16} />,
      run: () => go(n.href),
    }));
    const actions: Cmd[] = [
      {
        id: "advisor",
        label: "Ask the Life Advisor",
        hint: "Chat with your data",
        icon: <MessageCircleQuestion size={16} />,
        color: "var(--color-accent-2)",
        run: () => go("/mirror"),
      },
      {
        id: "insights",
        label: "Re-run the correlation engine",
        hint: "Hunt for new patterns",
        icon: <RefreshCw size={16} />,
        color: "var(--color-accent)",
        run: async () => {
          onClose();
          await fetch("/api/insights", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
          toast({ title: "Insights refreshed", kind: "success" });
          router.refresh();
        },
      },
      {
        id: "settings",
        label: "Settings",
        hint: "Tone, personality, data",
        icon: <Sparkles size={16} />,
        run: () => go("/settings"),
      },
      {
        id: "export",
        label: "Export all my data",
        hint: "Download a JSON backup",
        icon: <Download size={16} />,
        run: () => {
          window.open("/api/export", "_blank");
          onClose();
        },
      },
    ];
    return [...nav, ...actions];
  }, [router]); // eslint-disable-line

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(query) || c.hint?.toLowerCase().includes(query),
    );
  }, [q, commands]);

  const showCapture = q.trim().length > 0;
  const total = filtered.length + (showCapture ? 1 : 0);

  async function runIndex(i: number) {
    if (showCapture && i === 0) {
      const text = q.trim();
      onClose();
      await submitCapture(text);
      return;
    }
    const cmd = filtered[i - (showCapture ? 1 : 0)];
    cmd?.run();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[14vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="glass-2 relative w-full max-w-xl overflow-hidden rounded-3xl"
            style={{ boxShadow: "0 40px 90px -30px rgba(0,0,0,0.9), 0 0 0 1px rgba(109,94,252,0.18)" }}
          >
            <span className="hairline absolute inset-x-0 top-0 h-px" />
            <div className="flex items-center gap-3 border-b border-white/8 px-4 py-3.5">
              <Sparkles size={18} style={{ color: "var(--color-accent)" }} />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSel(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSel((s) => (s + 1) % total);
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSel((s) => (s - 1 + total) % total);
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    runIndex(sel);
                  } else if (e.key === "Escape") {
                    onClose();
                  }
                }}
                placeholder="Capture a thought, or jump anywhere…"
                className="flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-faint"
              />
              <kbd className="rounded-md border border-white/12 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-muted">esc</kbd>
            </div>

            <div className="max-h-[52vh] overflow-y-auto p-2">
              {showCapture && (
                <Row
                  active={sel === 0}
                  onHover={() => setSel(0)}
                  onClick={() => runIndex(0)}
                  icon={<Sparkles size={16} style={{ color: "var(--color-accent)" }} />}
                  label={<span>Capture <span className="text-fg">“{q.trim()}”</span></span>}
                  hint="Parse into your life lake"
                  trailing={<ArrowRight size={14} className="text-faint" />}
                />
              )}
              {filtered.map((c, i) => {
                const idx = i + (showCapture ? 1 : 0);
                return (
                  <Row
                    key={c.id}
                    active={sel === idx}
                    onHover={() => setSel(idx)}
                    onClick={() => runIndex(idx)}
                    icon={<span style={{ color: c.color }}>{c.icon}</span>}
                    label={c.label}
                    hint={c.hint}
                  />
                );
              })}
              {total === 0 && (
                <div className="px-3 py-6 text-center text-sm text-faint">No matches</div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Row({
  active,
  onHover,
  onClick,
  icon,
  label,
  hint,
  trailing,
}: {
  active: boolean;
  onHover: () => void;
  onClick: () => void;
  icon: React.ReactNode;
  label: React.ReactNode;
  hint?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <button
      onMouseMove={onHover}
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors"
      style={{ background: active ? "rgba(20,24,34,0.10)" : "transparent" }}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.04]">{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block truncate text-sm text-fg">{label}</span>
        {hint && <span className="block truncate text-xs text-faint">{hint}</span>}
      </span>
      {trailing}
    </button>
  );
}
