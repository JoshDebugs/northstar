"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp, Feather, Mic } from "lucide-react";
import { useShell } from "./AppShell";

const EXAMPLES = [
  "slept like shit, skipped gym, met Rohan about the raise, feeling anxious",
  "3 eggs and coffee, 45 min run, deep work since 9",
  "doomscrolled till 1am again, only 5h sleep",
  "shipped the capture parser, big idea for onboarding on my walk",
  "dinner with Maya, great talk, mood's way up",
];

export function CaptureBar() {
  const { submitCapture, busy } = useShell();
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [placeholder, setPlaceholder] = useState(EXAMPLES[0]);
  const [listening, setListening] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const recogRef = useRef<any>(null);

  useEffect(() => {
    let i = 0;
    const t = setInterval(() => {
      i = (i + 1) % EXAMPLES.length;
      setPlaceholder(EXAMPLES[i]);
    }, 4200);
    return () => clearInterval(t);
  }, []);

  // autosize
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [text]);

  async function send() {
    const value = text.trim();
    if (!value || busy) return;
    setText("");
    await submitCapture(value);
    ref.current?.style && (ref.current.style.height = "auto");
  }

  function toggleVoice() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    if (listening) {
      recogRef.current?.stop();
      setListening(false);
      return;
    }
    const r = new SR();
    r.lang = "en-US";
    r.interimResults = true;
    r.continuous = false;
    let base = text ? text + " " : "";
    r.onresult = (e: any) => {
      let s = "";
      for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript;
      setText(base + s);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recogRef.current = r;
    r.start();
    setListening(true);
  }

  const voiceSupported =
    typeof window !== "undefined" &&
    ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 px-3 lg:bottom-6">
      <motion.div
        layout
        className="pointer-events-auto mx-auto w-full max-w-2xl"
        animate={{ scale: focused ? 1 : 0.995 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
      >
        <div
          className="glass-2 relative flex items-end gap-2 rounded-[22px] p-2 pl-4 transition-all duration-300"
          style={{
            boxShadow: focused
              ? "0 18px 50px -20px rgba(20,24,34,0.35), 0 0 0 1px rgba(109,94,252,0.45), 0 0 30px -8px rgba(109,94,252,0.35)"
              : "0 18px 44px -24px rgba(20,24,34,0.35)",
          }}
        >
          {focused && (
            <span className="hairline pointer-events-none absolute inset-x-3 top-0 h-px rounded-full" />
          )}
          <Feather size={18} className="mb-2.5 shrink-0 text-accent" style={{ color: "var(--color-accent)" }} />
          <textarea
            ref={ref}
            rows={1}
            value={text}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={busy ? "Thinking…" : `Capture anything — "${placeholder}"`}
            className="max-h-40 flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-snug text-fg outline-none placeholder:text-faint"
          />
          {voiceSupported && (
            <button
              onClick={toggleVoice}
              aria-label="Voice capture"
              className="mb-0.5 grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-fg"
              style={listening ? { color: "var(--color-people)", background: "rgba(251,113,133,0.12)" } : undefined}
            >
              <Mic size={17} className={listening ? "animate-pulse" : ""} />
            </button>
          )}
          <button
            onClick={send}
            disabled={!text.trim() || busy}
            aria-label="Capture"
            className="mb-0.5 grid size-9 shrink-0 place-items-center rounded-full transition-all disabled:opacity-30"
            style={{
              background: text.trim() && !busy ? "linear-gradient(135deg,#6d5efc,#8b5cf6)" : "rgba(20,24,34,0.10)",
              boxShadow: text.trim() && !busy ? "0 0 18px -2px rgba(109,94,252,0.6)" : undefined,
            }}
          >
            {busy ? (
              <span className="size-4 animate-[spin-slow_0.8s_linear_infinite] rounded-full border-2 border-white/45 border-t-white" />
            ) : (
              <ArrowUp size={17} className="text-white" />
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
