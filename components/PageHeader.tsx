import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({
  icon: Icon,
  title,
  tagline,
  color,
  right,
}: {
  icon: LucideIcon;
  title: string;
  tagline: string;
  color: string;
  right?: ReactNode;
}) {
  return (
    <header className="rise flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-4">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-2xl border"
          style={{
            background: `color-mix(in srgb, ${color} 12%, transparent)`,
            color,
            borderColor: `color-mix(in srgb, ${color} 28%, transparent)`,
          }}
        >
          <Icon size={24} />
        </span>
        <div>
          <h1 className="headline text-3xl leading-none sm:text-4xl">{title}</h1>
          <p className="mt-1.5 text-sm text-muted">{tagline}</p>
        </div>
      </div>
      {right}
    </header>
  );
}
