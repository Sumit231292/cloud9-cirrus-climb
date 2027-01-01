import { RANKS } from "./constants";
import type { RankInfo } from "./types";

export function rankFor(score: number, altitude: number): RankInfo {
  for (const rank of RANKS) {
    if (altitude >= rank.minAltitude && score >= rank.minScore) {
      return rank;
    }
  }
  return RANKS[RANKS.length - 1] as RankInfo;
}

export function rankTitle(score: number, altitude: number): string {
  return rankFor(score, altitude).title;
}
