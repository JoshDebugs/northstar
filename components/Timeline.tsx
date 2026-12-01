import type { LifeEvent } from "@/lib/types";
import { EVENT_LABELS, formatTime, pillarColor, relativeTime } from "@/lib/utils";
import { eventIcon } from "./eventMeta";
import { Empty } from "./ui";

function groupByDay(events: LifeEvent[]) {
  const groups: { label: string; events: LifeEvent[] }[] = [];
  const today = new Date().toLocaleDateString("en-CA");
  const yesterday = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toLocaleDateString("en-CA");
  })();
  const map = new Map<string, LifeEvent[]>();
  for (const e of events) {
    const k = new Date(e.ts).toLocaleDateString("en-CA");
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(e);
  }
  for (const [k, evs] of map) {
    const label =
      k === today
        ? "Today"
        : k === yesterday
          ? "Yesterday"
          : new Date(k).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
    groups.push({ label, events: evs });
  }
  return groups;
}

export function Timeline({ events, dense }: { events: LifeEvent[]; dense?: boolean }) {
  if (!events.length)
    return <Empty>Nothing logged yet. Use the capture bar to drop your first thought.</Empty>;

  const groups = groupByDay(events);
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <div key={g.label}>
          {!dense && (
            <div className="mb-2 px-1 text-[11px] font-medium uppercase tracking-[0.15em] text-faint">
              {g.label}
            </div>
          )}
          <ul className="relative space-y-1 before:absolute before:left-[18px] before:top-2 before:bottom-2 before:w-px before:bg-white/8">
            {g.events.map((e) => {
              const color = pillarColor(e.pillar);
              const Icon = eventIcon(e.type, e.rawText);
              return (
                <li key={e.id} className="group relative flex items-start gap-3 rounded-xl px-1 py-1.5 transition-colors hover:bg-white/[0.02]">
                  <span
                    className="relative z-10 mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border border-white/8"
                    style={{ background: `${color}14`, color }}
                  >
                    <Icon size={15} />
                  </span>
                  <div className="min-w-0 flex-1 pt-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[15px] leading-snug text-fg/90">{e.rawText || EVENT_LABELS[e.type]}</span>
                      <span className="shrink-0 font-mono text-[11px] text-faint">{formatTime(e.ts)}</span>
                    </div>
                    <span className="text-[11px]" style={{ color }}>
                      {EVENT_LABELS[e.type]}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
