import { KIND_BASE, LAYERS, MISS_PENALTY, STORM_PENALTY } from "./constants";
import type { ScoreEvent, TargetKind } from "./types";

export function comboMultiplier(combo: number): number {
  if (combo >= 18) return 4;
  if (combo >= 10) return 3;
  if (combo >= 5) return 2;
  if (combo >= 3) return 1.5;
  return 1;
}

export function isComboMilestone(combo: number): boolean {
  return comboMultiplier(combo) > comboMultiplier(combo - 1);
}

export function nextCombo(current: number, hit: boolean): number {
  return hit ? current + 1 : 0;
}

export function speedBonus(remainingLifeRatio: number): number {
  const clamped = Math.max(0, Math.min(1, remainingLifeRatio));
  return 1 + clamped * 0.35;
}

export function scoreHit(
  kind: Exclude<TargetKind, "storm">,
  comboAfterHit: number,
  remainingLifeRatio: number,
): ScoreEvent {
  const base = KIND_BASE[kind];
  const multiplier = comboMultiplier(comboAfterHit);
  const speed = speedBonus(remainingLifeRatio);
  const points = Math.round(base.points * multiplier * speed);
  const altitudeGain = Math.round(base.altitude * (0.85 + multiplier * 0.15));
  return {
    points,
    altitudeGain,
    combo: comboAfterHit,
    multiplier,
    timeDelta: 0,
    label: `+${points}`,
  };
}

export function scoreMiss(): ScoreEvent {
  return {
    points: 0,
    altitudeGain: 0,
    combo: 0,
    multiplier: 1,
    timeDelta: -MISS_PENALTY,
    label: `-${MISS_PENALTY.toFixed(1)}s`,
  };
}

export function scoreStorm(): ScoreEvent {
  return {
    points: 0,
    altitudeGain: 0,
    combo: 0,
    multiplier: 1,
    timeDelta: -STORM_PENALTY,
    label: `STORM -${STORM_PENALTY.toFixed(1)}s`,
  };
}

export function applyTime(timeLeft: number, delta: number): number {
  return Math.max(0, timeLeft + delta);
}

export function layerForAltitude(altitude: number): (typeof LAYERS)[number] {
  let current: (typeof LAYERS)[number] = LAYERS[0];
  for (const layer of LAYERS) {
    if (altitude >= layer.min) current = layer;
  }
  return current;
}

export function altitudeProgress(altitude: number): number {
  const max = LAYERS[LAYERS.length - 1]?.min ?? 9800;
  return Math.max(0, Math.min(1, altitude / (max + 1800)));
}

export function formatScore(score: number): string {
  return Math.max(0, Math.floor(score)).toLocaleString("en-US");
}

export function formatAltitude(meters: number): string {
  return `${Math.max(0, Math.floor(meters)).toLocaleString("en-US")} m`;
}

export function spawnInterval(altitude: number, spawnScale: number): number {
  const t = altitudeProgress(altitude);
  return (0.92 - t * 0.58) * spawnScale;
}

export function targetRadius(altitude: number, radiusScale: number, kind: TargetKind): number {
  const t = altitudeProgress(altitude);
  const base = 58 - t * 30;
  const kindScale = kind === "gleam" ? 0.78 : kind === "halo" ? 0.9 : kind === "storm" ? 1.02 : 1;
  return Math.max(18, base * radiusScale * kindScale);
}

export function targetLifetime(altitude: number, lifetimeScale: number, kind: TargetKind): number {
  const t = altitudeProgress(altitude);
  const base = 2.35 - t * 1.15;
  const kindScale = kind === "halo" ? 0.78 : kind === "gleam" ? 0.9 : 1;
  return Math.max(0.72, base * lifetimeScale * kindScale);
}

export function decoyChance(altitude: number, decoyBonus: number): number {
  const t = altitudeProgress(altitude);
  return Math.max(0, Math.min(0.34, 0.02 + t * 0.2 + decoyBonus));
}

export function gleamChance(altitude: number, gleamBonus: number): number {
  const t = altitudeProgress(altitude);
  return Math.max(0.08, Math.min(0.42, 0.1 + t * 0.16 + gleamBonus));
}

export function haloChance(altitude: number): number {
  const t = altitudeProgress(altitude);
  return 0.04 + t * 0.08;
}

export function maxTargets(altitude: number): number {
  const t = altitudeProgress(altitude);
  return t > 0.7 ? 6 : t > 0.35 ? 5 : 4;
}
