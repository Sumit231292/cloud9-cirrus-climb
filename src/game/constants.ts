import type { DailyModifier, Difficulty, DifficultyId, RankInfo } from "./types";

export const GAME_TITLE = "Cirrus Climb";
export const GAME_VERSION = "1.0.0";
export const STORAGE_BOARD = "cirrus-climb.leaderboard.v1";
export const STORAGE_MUTE = "cirrus-climb.mute.v1";
export const STORAGE_DIFFICULTY = "cirrus-climb.difficulty.v1";
export const BOARD_SIZE = 10;
export const IDLE_TO_ATTRACT_MS = 22000;
export const COMBO_WINDOW = 1.35;
export const MISS_PENALTY = 1.15;
export const STORM_PENALTY = 2.6;
export const MISS_COOLDOWN = 0.16;
export const LOGICAL_W = 1600;
export const LOGICAL_H = 900;

export const DIFFICULTIES: Record<DifficultyId, Difficulty> = {
  breeze: {
    id: "breeze",
    label: "Breeze",
    blurb: "Larger targets, gentler pace. Great for first climbs.",
    duration: 60,
    radiusScale: 1.18,
    spawnScale: 1.12,
    decoyBonus: -0.04,
    lifetimeScale: 1.18,
  },
  gale: {
    id: "gale",
    label: "Gale",
    blurb: "The booth default. Fast, fair, and loud on the leaderboard.",
    duration: 50,
    radiusScale: 1,
    spawnScale: 1,
    decoyBonus: 0,
    lifetimeScale: 1,
  },
  tempest: {
    id: "tempest",
    label: "Tempest",
    blurb: "Smaller marks, meaner storms, shorter clock.",
    duration: 45,
    radiusScale: 0.84,
    spawnScale: 0.86,
    decoyBonus: 0.08,
    lifetimeScale: 0.86,
  },
};

export const DAILY_MODIFIERS: DailyModifier[] = [
  {
    id: "wide-skies",
    name: "Wide Skies",
    blurb: "Targets bloom larger today.",
    radiusScale: 1.16,
    lifetimeScale: 1.05,
    gleamBonus: 0,
    decoyBonus: 0,
    durationBonus: 0,
    comboWindowBonus: 0,
  },
  {
    id: "starfall",
    name: "Starfall",
    blurb: "More gleams streak the climb.",
    radiusScale: 1,
    lifetimeScale: 1,
    gleamBonus: 0.16,
    decoyBonus: 0,
    durationBonus: 0,
    comboWindowBonus: 0,
  },
  {
    id: "thin-air",
    name: "Thin Air",
    blurb: "Marks fade faster. Stay sharp.",
    radiusScale: 1,
    lifetimeScale: 0.82,
    gleamBonus: 0,
    decoyBonus: 0,
    durationBonus: 0,
    comboWindowBonus: 0,
  },
  {
    id: "tailwind",
    name: "Tailwind",
    blurb: "A longer clock for a higher ceiling.",
    radiusScale: 1,
    lifetimeScale: 1,
    gleamBonus: 0,
    decoyBonus: 0,
    durationBonus: 8,
    comboWindowBonus: 0,
  },
  {
    id: "combo-rush",
    name: "Combo Rush",
    blurb: "Combo window stays open longer.",
    radiusScale: 1,
    lifetimeScale: 1,
    gleamBonus: 0,
    decoyBonus: 0,
    durationBonus: 0,
    comboWindowBonus: 0.45,
  },
  {
    id: "storm-watch",
    name: "Storm Watch",
    blurb: "Decoy squalls show up more often.",
    radiusScale: 1,
    lifetimeScale: 1,
    gleamBonus: 0,
    decoyBonus: 0.1,
    durationBonus: 0,
    comboWindowBonus: 0,
  },
  {
    id: "limitless",
    name: "Limitless",
    blurb: "A clean seeded climb. Same sky for every player today.",
    radiusScale: 1,
    lifetimeScale: 1,
    gleamBonus: 0,
    decoyBonus: 0,
    durationBonus: 0,
    comboWindowBonus: 0,
  },
];

export const LAYERS = [
  { name: "Cloud Deck", min: 0, skyTop: "#8fd4ff", skyBot: "#2f86d6" },
  { name: "Sunlit Shelf", min: 900, skyTop: "#6eb8ff", skyBot: "#1f6fbe" },
  { name: "Gale Line", min: 2200, skyTop: "#4a8fe0", skyBot: "#164e8f" },
  { name: "Stratosphere", min: 4200, skyTop: "#2a4f9a", skyBot: "#0c234f" },
  { name: "Starfield", min: 6800, skyTop: "#14264f", skyBot: "#070e22" },
  { name: "Limitless", min: 9800, skyTop: "#0b1636", skyBot: "#050814" },
] as const;

export const RANKS: RankInfo[] = [
  { title: "Sky's The Limit", minAltitude: 9800, minScore: 18000 },
  { title: "Limit Breaker", minAltitude: 7800, minScore: 14000 },
  { title: "Stratosphere Star", minAltitude: 5600, minScore: 10000 },
  { title: "Gale Ace", minAltitude: 3800, minScore: 7000 },
  { title: "Sky Runner", minAltitude: 2200, minScore: 4200 },
  { title: "Cloud Cadet", minAltitude: 900, minScore: 1800 },
  { title: "First Lift", minAltitude: 0, minScore: 0 },
];

export const KIND_BASE: Record<
  "puff" | "gleam" | "halo" | "storm",
  { points: number; altitude: number }
> = {
  puff: { points: 100, altitude: 70 },
  gleam: { points: 180, altitude: 110 },
  halo: { points: 260, altitude: 150 },
  storm: { points: 0, altitude: 0 },
};
