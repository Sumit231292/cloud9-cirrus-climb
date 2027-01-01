import { DAILY_MODIFIERS } from "./constants";
import type { DailyModifier } from "./types";

export function dailyKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function dailyModifierFor(date = new Date()): DailyModifier {
  const index = date.getDay() % DAILY_MODIFIERS.length;
  return DAILY_MODIFIERS[index] as DailyModifier;
}

export function dailySeed(date = new Date()): string {
  return `cirrus-climb:${dailyKey(date)}:${dailyModifierFor(date).id}`;
}
