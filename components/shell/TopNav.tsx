"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Command, Settings as SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";
import { Wordmark } from "./Logo";

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

export function TopNav({ onCommand }: { onCommand: () => void }) {
  const pathname = usePathname();
  return (
    <header
      className="fixed inset-x-0 top-0 z-40 h-14 border-b border-border backdrop-blur-xl backdrop-saturate-150"
      style={{
        background: "linear-gradient(180deg, rgba(5,8,16,0.85) 0%, rgba(5,8,16,0.45) 100%)",
        boxShadow: "0 1px 0 0 rgba(120,200,255,0.06) inset, 0 18px 40px -34px rgba(0,0,0,0.9)",
      }}
    >
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0">
          <Wordmark />
        </Link>

        <nav className="ml-2 flex flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-all",
                  active ? "text-fg" : "text-muted hover:bg-white/[0.04] hover:text-fg",
                )}
                style={active ? { background: `color-mix(in srgb, ${item.color} 12%, transparent)` } : undefined}
              >
                <Icon
                  size={16}
                  style={{ color: active ? item.color : undefined }}
                  className={active ? "" : "text-faint group-hover:text-muted"}
                />
                <span className="hidden sm:inline">{item.label}</span>
                {active && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-x-2.5 -bottom-px h-px"
                    style={{ background: item.color, boxShadow: `0 0 8px ${item.color}` }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={onCommand}
          className="flex shrink-0 items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm text-muted transition-colors hover:border-border-strong hover:text-fg"
          aria-label="Quick command"
        >
          <Command size={14} />
          <kbd className="hidden font-mono text-[10px] sm:inline">⌘K</kbd>
        </button>
        <Link
          href="/settings"
          aria-label="Settings"
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full transition-colors",
            pathname.startsWith("/settings")
              ? "bg-white/[0.06] text-fg"
              : "text-faint hover:bg-white/[0.04] hover:text-fg",
          )}
        >
          <SettingsIcon size={17} />
        </Link>
      </div>
    </header>
  );
}
