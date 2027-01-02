import { describe, expect, it } from "vitest";
import {
  applyTime,
  comboMultiplier,
  decoyChance,
  isComboMilestone,
  layerForAltitude,
  nextCombo,
  scoreHit,
  scoreMiss,
  scoreStorm,
  spawnInterval,
  speedBonus,
  targetRadius,
} from "../src/game/scoring";
import { rankTitle } from "../src/game/ranks";
import { dailyKey, dailyModifierFor, dailySeed } from "../src/game/daily";
import { MISS_PENALTY, STORM_PENALTY } from "../src/game/constants";

describe("comboMultiplier", () => {
  it("ramps at the designed streak thresholds", () => {
    expect(comboMultiplier(1)).toBe(1);
    expect(comboMultiplier(3)).toBe(1.5);
    expect(comboMultiplier(5)).toBe(2);
    expect(comboMultiplier(10)).toBe(3);
    expect(comboMultiplier(18)).toBe(4);
  });

  it("marks only the hits that unlock a new multiplier tier", () => {
    expect([3, 5, 10, 18].map(isComboMilestone)).toEqual([true, true, true, true]);
    expect([2, 4, 9, 17, 19].map(isComboMilestone)).toEqual([false, false, false, false, false]);
  });
});

describe("scoreHit", () => {
  it("awards more points for faster hits and higher combos", () => {
    const slow = scoreHit("puff", 1, 0);
    const fast = scoreHit("puff", 1, 1);
    const combo = scoreHit("puff", 10, 1);
    expect(fast.points).toBeGreaterThan(slow.points);
    expect(combo.points).toBeGreaterThan(fast.points);
    expect(combo.multiplier).toBe(3);
    expect(fast.altitudeGain).toBeGreaterThan(0);
  });

  it("pays gleams and halos more than puffs", () => {
    const puff = scoreHit("puff", 1, 0.5);
    const gleam = scoreHit("gleam", 1, 0.5);
    const halo = scoreHit("halo", 1, 0.5);
    expect(gleam.points).toBeGreaterThan(puff.points);
    expect(halo.points).toBeGreaterThan(gleam.points);
  });
});

describe("penalties", () => {
  it("resets combo and subtracts time on miss and storm", () => {
    expect(nextCombo(7, false)).toBe(0);
    expect(nextCombo(7, true)).toBe(8);
    expect(scoreMiss().timeDelta).toBe(-MISS_PENALTY);
    expect(scoreStorm().timeDelta).toBe(-STORM_PENALTY);
    expect(applyTime(1, -5)).toBe(0);
    expect(applyTime(10, -1.15)).toBeCloseTo(8.85);
  });
});

describe("difficulty curves", () => {
  it("shrinks targets and spawn gaps as altitude rises", () => {
    expect(targetRadius(0, 1, "puff")).toBeGreaterThan(targetRadius(9000, 1, "puff"));
    expect(spawnInterval(0, 1)).toBeGreaterThan(spawnInterval(9000, 1));
    expect(decoyChance(0, 0)).toBeLessThan(decoyChance(9000, 0));
    expect(speedBonus(1)).toBeGreaterThan(speedBonus(0));
  });
});

describe("layers and ranks", () => {
  it("names sky layers from altitude", () => {
    expect(layerForAltitude(0).name).toBe("Cloud Deck");
    expect(layerForAltitude(2500).name).toBe("Gale Line");
    expect(layerForAltitude(12000).name).toBe("Limitless");
  });

  it("requires both score and altitude for top titles", () => {
    expect(rankTitle(200, 100)).toBe("First Lift");
    expect(rankTitle(5000, 2500)).toBe("Sky Runner");
    expect(rankTitle(20000, 10000)).toBe("Sky's The Limit");
    expect(rankTitle(20000, 100)).toBe("First Lift");
  });
});

describe("daily challenge", () => {
  it("builds a stable key and seed for a calendar day", () => {
    const date = new Date(2027, 0, 1);
    expect(dailyKey(date)).toBe("2027-01-01");
    expect(dailyModifierFor(date).id).toBe("storm-watch");
    expect(dailySeed(date)).toContain("2027-01-01");
    expect(dailySeed(date)).toBe(dailySeed(new Date(2027, 0, 1, 18, 0, 0)));
  });
});
