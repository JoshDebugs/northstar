"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Eraser, Sparkles } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { Logo } from "@/components/shell/Logo";

const SUGGESTIONS = [
  "Why have I been off lately?",
  "What's the one bad habit hurting me most?",
  "Am I on track for my goals?",
  "What should I focus on this week?",
  "Who should I spend more time with?",
];

export function AdvisorChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [booted, setBooted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/advisor")
      .then((r) => r.json())
      .then((d) => setMessages(d.messages ?? []))
      .finally(() => setBooted(true));
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || loading) return;
    setInput("");
    setMessages((m) => [
      ...m,
      { id: "tmp-" + Date.now(), role: "user", content: q, createdAt: new Date().toISOString() },
    ]);
    setLoading(true);
    try {
      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      if (data.message) setMessages((m) => [...m, data.message]);
    } finally {
      setLoading(false);
    }
  }

  async function clear() {
    await fetch("/api/advisor", { method: "DELETE" });
    setMessages([]);
  }

  return (
    <div className="flex h-[560px] flex-col">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Logo size={20} />
          <h2 className="font-display text-base font-semibold">Life Advisor</h2>
        </div>
        {messages.length > 0 && (
          <button onClick={clear} className="inline-flex items-center gap-1.5 text-xs text-faint hover:text-muted">
            <Eraser size={12} /> Clear
          </button>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto pr-1">
        {booted && messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Sparkles size={26} className="mb-3 text-[var(--color-accent-2)]" />
            <p className="max-w-xs text-sm text-muted">
              I&apos;ve watched your whole life and remember everything. Ask me anything — I answer only from your data.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-muted transition-all hover:border-[var(--color-accent-2)]/40 hover:text-fg"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div
              className={
                m.role === "user"
                  ? "max-w-[85%] rounded-2xl rounded-br-md bg-white/[0.06] px-4 py-2.5 text-sm text-fg"
                  : "max-w-[90%] rounded-2xl rounded-bl-md border border-white/8 bg-[var(--color-accent-2)]/[0.06] px-4 py-3 text-sm leading-relaxed text-fg/90"
              }
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1.5 rounded-2xl border border-white/8 bg-[var(--color-accent-2)]/[0.06] px-4 py-3">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="size-1.5 animate-bounce rounded-full bg-[var(--color-accent-2)]"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-end gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2 pl-4">
        <textarea
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              ask(input);
            }
          }}
          placeholder="Ask about your own life…"
          className="max-h-28 flex-1 resize-none bg-transparent py-1.5 text-sm text-fg outline-none placeholder:text-faint"
        />
        <button
          onClick={() => ask(input)}
          disabled={!input.trim() || loading}
          className="grid size-8 shrink-0 place-items-center rounded-full transition-all disabled:opacity-30"
          style={{ background: input.trim() ? "linear-gradient(135deg,#6d5efc,#8b5cf6)" : "rgba(20,24,34,0.10)" }}
        >
          <ArrowUp size={15} className="text-white" />
        </button>
      </div>
    </div>
  );
}
