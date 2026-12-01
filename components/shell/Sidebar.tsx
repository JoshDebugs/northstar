"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Command, Settings as SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";
import { Wordmark } from "./Logo";
import { BrainStatus } from "./BrainStatus";

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

export function Sidebar({ onCommand }: { onCommand: () => void }) {
  const pathname = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-white/8 bg-[#ffffff]/70 px-4 py-6 backdrop-blur-xl lg:flex">
      <Link href="/" className="mb-7 px-2">
        <Wordmark />
      </Link>

      <button
        onClick={onCommand}
        className="mb-6 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-muted transition-colors hover:border-black/20 hover:text-fg"
      >
        <span className="flex items-center gap-2">
          <Command size={14} /> Quick command
        </span>
        <kbd className="rounded-md border border-white/12 bg-white/5 px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
      </button>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                active ? "bg-white/[0.06] text-fg" : "text-muted hover:bg-white/[0.03] hover:text-fg",
              )}
            >
              {active && (
                <span
                  className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full"
                  style={{ background: item.color, boxShadow: `0 0 10px ${item.color}` }}
                />
              )}
              <Icon
                size={18}
                style={{ color: active ? item.color : undefined }}
                className={active ? "" : "text-faint group-hover:text-muted"}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 space-y-3">
        <BrainStatus />
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
            pathname.startsWith("/settings")
              ? "bg-white/[0.06] text-fg"
              : "text-muted hover:bg-white/[0.03] hover:text-fg",
          )}
        >
          <SettingsIcon size={18} className="text-faint" />
          Settings
        </Link>
      </div>
    </aside>
  );
}

export function MobileTopBar({ onCommand }: { onCommand: () => void }) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/8 bg-[#ffffff]/80 px-4 py-3 backdrop-blur-xl lg:hidden">
      <Link href="/">
        <Wordmark size={24} />
      </Link>
      <button
        onClick={onCommand}
        className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-muted"
        aria-label="Quick command"
      >
        <Command size={16} />
      </button>
    </header>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const items = [...NAV, { label: "More", href: "/settings", icon: SettingsIcon, color: "var(--color-muted)", desc: "" }];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t border-white/8 bg-[#ffffff]/90 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-1 flex-col items-center gap-1 py-2 text-[10px]"
            style={{ color: active ? item.color : "var(--color-faint)" }}
          >
            <Icon size={19} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
