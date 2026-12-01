"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { EVENT_LABELS, pillarColor } from "@/lib/utils";
import type { LifeEvent } from "@/lib/types";
import { TopNav } from "./TopNav";
import { CaptureBar } from "./CaptureBar";
import { CommandPalette } from "./CommandPalette";
import { FirstRun } from "./FirstRun";

interface Toast {
  id: string;
  title: string;
  body?: string;
  kind?: "success" | "error" | "info";
  events?: LifeEvent[];
  engine?: "claude" | "heuristic";
}

interface ShellApi {
  openPalette: () => void;
  submitCapture: (text: string) => Promise<any>;
  toast: (t: Omit<Toast, "id">) => void;
  busy: boolean;
}

const ShellContext = createContext<ShellApi | null>(null);
export const useShell = () => {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error("useShell must be used within AppShell");
  return ctx;
};

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const fullBleed = pathname === "/";
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [busy, setBusy] = useState(false);

  const toast = useCallback((t: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((s) => [...s, { ...t, id }]);
    setTimeout(() => setToasts((s) => s.filter((x) => x.id !== id)), 5200);
  }, []);

  const submitCapture = useCallback(
    async (text: string) => {
      if (!text.trim()) return null;
      setBusy(true);
      try {
        const res = await fetch("/api/capture", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text }),
        });
        const data = await res.json();
        if (res.ok) {
          toast({
            title: "Captured",
            kind: "success",
            events: data.events,
            engine: data.engine,
          });
          router.refresh();
          return data;
        }
        toast({ title: "Couldn’t capture that", body: data.error, kind: "error" });
        return null;
      } catch {
        toast({ title: "Network error", body: "Is the server running?", kind: "error" });
        return null;
      } finally {
        setBusy(false);
      }
    },
    [router, toast],
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <ShellContext.Provider value={{ openPalette: () => setPaletteOpen(true), submitCapture, toast, busy }}>
      <div className="relative flex min-h-screen flex-col">
        <TopNav onCommand={() => setPaletteOpen(true)} />
        {fullBleed ? (
          children
        ) : (
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-40 pt-20 sm:px-6 lg:px-8">
            {children}
          </main>
        )}
        <CaptureBar />
        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        <Toaster toasts={toasts} dismiss={(id) => setToasts((s) => s.filter((x) => x.id !== id))} />
        <FirstRun />
      </div>
    </ShellContext.Provider>
  );
}

function Toaster({ toasts, dismiss }: { toasts: Toast[]; dismiss: (id: string) => void }) {
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[80] flex w-[min(92vw,360px)] flex-col gap-2 lg:top-6">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 40, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="glass-2 pointer-events-auto overflow-hidden rounded-2xl p-3.5"
          >
            <div className="flex items-start gap-3">
              <span
                className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full"
                style={{
                  background:
                    t.kind === "error"
                      ? "rgba(248,113,113,0.16)"
                      : "linear-gradient(135deg,#6d5efc,#8b5cf6)",
                }}
              >
                {t.kind === "error" ? (
                  <X size={13} className="text-[var(--color-bad)]" />
                ) : (
                  <Check size={13} className="text-white" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm font-medium text-fg">
                  {t.title}
                  {t.engine && (
                    <span className="rounded-full border border-white/10 px-1.5 py-px font-mono text-[9px] uppercase tracking-wide text-faint">
                      {t.engine === "claude" ? "claude" : "local"}
                    </span>
                  )}
                </div>
                {t.body && <p className="mt-0.5 text-xs text-muted">{t.body}</p>}
                {t.events && t.events.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {t.events.map((e) => (
                      <span
                        key={e.id}
                        className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px]"
                        style={{
                          color: pillarColor(e.pillar),
                          background: `${pillarColor(e.pillar)}18`,
                        }}
                      >
                        <span className="size-1.5 rounded-full" style={{ background: pillarColor(e.pillar) }} />
                        {EVENT_LABELS[e.type]}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <button onClick={() => dismiss(t.id)} className="text-faint hover:text-fg">
                <X size={14} />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
