import { Activity, BrainCircuit, Hammer, Aperture, Sparkles, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  color: string;
  desc: string;
}

export const NAV: NavItem[] = [
  { label: "Today", href: "/", icon: Sparkles, color: "var(--color-accent)", desc: "Briefing & check-in" },
  { label: "Body", href: "/body", icon: Activity, color: "var(--color-body)", desc: "Sleep, diet, energy, movement" },
  { label: "Mind", href: "/mind", icon: BrainCircuit, color: "var(--color-mind)", desc: "Mood, habits, journal" },
  { label: "People", href: "/people", icon: Users, color: "var(--color-people)", desc: "Relationships & social energy" },
  { label: "Craft", href: "/craft", icon: Hammer, color: "var(--color-craft)", desc: "Ideas, projects, goals" },
  { label: "Mirror", href: "/mirror", icon: Aperture, color: "var(--color-accent-2)", desc: "Personality, insights, advisor" },
];
