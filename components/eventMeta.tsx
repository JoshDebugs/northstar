import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Coffee,
  Droplets,
  Dumbbell,
  Flag,
  Gauge,
  HeartPulse,
  Lightbulb,
  MessageCircle,
  Moon,
  Smile,
  StickyNote,
  Target,
  Utensils,
  Wrench,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { EventType } from "@/lib/types";

export const EVENT_ICON: Record<EventType, LucideIcon> = {
  meal: Utensils,
  sleep: Moon,
  workout: Dumbbell,
  energy: Zap,
  water: Droplets,
  health: HeartPulse,
  mood: Smile,
  journal: BookOpen,
  habit: CheckCircle2,
  bad_habit: AlertTriangle,
  focus: Target,
  interaction: MessageCircle,
  idea: Lightbulb,
  project_update: Wrench,
  goal_progress: Flag,
  checkin: Gauge,
  note: StickyNote,
};

// caffeine-y meals get a coffee cup
export function eventIcon(type: EventType, raw?: string): LucideIcon {
  if (type === "meal" && raw && /\b(coffee|espresso|latte|tea|caffeine)\b/i.test(raw)) return Coffee;
  return EVENT_ICON[type];
}
