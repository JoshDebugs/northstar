"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Compass, Sparkles, Wand2 } from "lucide-react";
import { Logo } from "./Logo";

export function FirstRun() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<null | "seed" | "fresh">(null);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => {
        if (!d.seeded && (d.counts?.events ?? 0) === 0) setShow(true);
      })
      .catch(() => {});
  }, []);

  async function seed() {
    setBusy("seed");
    await fetch("/api/seed", { method: "POST" });
    setShow(false);
    router.refresh();
  }
  async function fresh() {
    setBusy("fresh");
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ onboarded: true }),
    });
    setShow(false);
    router.refresh();
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="glass-2 relative w-full max-w-lg overflow-hidden rounded-[28px] p-8 text-center"
            style={{ boxShadow: "0 50px 100px -30px rgba(0,0,0,0.9), 0 0 0 1px rgba(109,94,252,0.18)" }}
          >
            <span className="hairline absolute inset-x-0 top-0 h-px" />
            <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-white/[0.04]">
              <Logo size={40} />
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-brand">
              Welcome to NorthStar
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
              One private brain that sees your whole life — body, mind, people, and craft — and
              tells you what to do next. Capture is effortless. Insight feels uncanny.
            </p>

            <div className="mt-7 grid gap-3">
              <button
                onClick={seed}
                disabled={!!busy}
                className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition-all hover:border-[var(--color-accent)]/40 disabled:opacity-50"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--color-accent)]/12" style={{ color: "var(--color-accent)" }}>
                  <Wand2 size={20} />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-medium text-fg">Explore with a sample life</span>
                  <span className="block text-xs text-muted">35 days of realistic, connected data so you can feel the magic immediately.</span>
                </span>
                {busy === "seed" && <Spinner />}
              </button>

              <button
                onClick={fresh}
                disabled={!!busy}
                className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition-all hover:border-white/25 disabled:opacity-50"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-muted">
                  <Compass size={20} />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-medium text-fg">Start fresh — it&apos;s my life</span>
                  <span className="block text-xs text-muted">Empty canvas. Start capturing and watch the picture build.</span>
                </span>
                {busy === "fresh" && <Spinner />}
              </button>
            </div>

            <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-faint">
              <Sparkles size={12} /> Everything stays local on your machine. You can wipe it all anytime.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const Spinner = () => (
  <span className="size-4 animate-[spin-slow_0.8s_linear_infinite] rounded-full border-2 border-white/15 border-t-accent" />
);
