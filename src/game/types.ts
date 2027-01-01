export type DifficultyId = "breeze" | "gale" | "tempest";
export type PlayMode = "standard" | "daily";
export type TargetKind = "puff" | "gleam" | "halo" | "storm";
export type ScreenId =
  | "attract"
  | "menu"
  | "countdown"
  | "playing"
  | "ended"
  | "initials"
  | "board"
  | "reset";

export interface Difficulty {
  id: DifficultyId;
  label: string;
  blurb: string;
  duration: number;
  radiusScale: number;
  spawnScale: number;
  decoyBonus: number;
  lifetimeScale: number;
}

export interface DailyModifier {
  id: string;
  name: string;
  blurb: string;
  radiusScale: number;
  lifetimeScale: number;
  gleamBonus: number;
  decoyBonus: number;
  durationBonus: number;
  comboWindowBonus: number;
}

export interface Target {
  id: number;
  kind: TargetKind;
  x: number;
  y: number;
  radius: number;
  born: number;
  lifetime: number;
  wobble: number;
  spin: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
  kind: "spark" | "puff" | "ring";
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

export interface ScoreEvent {
  points: number;
  altitudeGain: number;
  combo: number;
  multiplier: number;
  timeDelta: number;
  label: string;
}

export interface RunStats {
  score: number;
  altitude: number;
  combo: number;
  bestCombo: number;
  hits: number;
  misses: number;
  decoys: number;
  timeLeft: number;
  duration: number;
  layerName: string;
}

export interface LeaderboardEntry {
  initials: string;
  score: number;
  altitude: number;
  rankTitle: string;
  mode: PlayMode;
  difficulty: DifficultyId;
  dailyKey: string | null;
  at: number;
}

export interface RankInfo {
  title: string;
  minAltitude: number;
  minScore: number;
}
