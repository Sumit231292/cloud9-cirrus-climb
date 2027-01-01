import { describe, expect, it } from "vitest";
import {
  filterBoard,
  insertEntry,
  isValidInitials,
  loadBoard,
  memoryStorage,
  parseBoard,
  qualifies,
  resetBoard,
  sanitizeInitials,
  saveBoard,
  sortBoard,
} from "../src/game/leaderboard";
import type { LeaderboardEntry } from "../src/game/types";

function entry(partial: Partial<LeaderboardEntry> & Pick<LeaderboardEntry, "initials" | "score">): LeaderboardEntry {
  return {
    altitude: 1000,
    rankTitle: "Cloud Cadet",
    mode: "standard",
    difficulty: "gale",
    dailyKey: null,
    at: 1,
    ...partial,
  };
}

describe("initials", () => {
  it("keeps three uppercase letters", () => {
    expect(sanitizeInitials("ab")).toBe("AB");
    expect(sanitizeInitials("s-u-m-it")).toBe("SUM");
    expect(isValidInitials("ACE")).toBe(true);
    expect(isValidInitials("AC")).toBe(false);
    expect(isValidInitials("A1C")).toBe(false);
  });
});

describe("ranking", () => {
  it("sorts by score, then altitude, then earlier time", () => {
    const board = sortBoard([
      entry({ initials: "BBB", score: 100, altitude: 900, at: 2 }),
      entry({ initials: "AAA", score: 200, altitude: 100, at: 3 }),
      entry({ initials: "CCC", score: 100, altitude: 950, at: 4 }),
      entry({ initials: "DDD", score: 100, altitude: 950, at: 1 }),
    ]);
    expect(board.map((e) => e.initials)).toEqual(["AAA", "DDD", "CCC", "BBB"]);
  });

  it("lets a new score onto a short board and bumps the tenth place", () => {
    const short = [entry({ initials: "AAA", score: 50 })];
    expect(qualifies(short, 10, 10)).toBe(true);
    expect(qualifies(short, 0, 10)).toBe(false);

    const full = Array.from({ length: 10 }, (_, i) =>
      entry({ initials: "AAA", score: 100 - i, at: i + 1 }),
    );
    expect(qualifies(full, 90, 10)).toBe(false);
    expect(qualifies(full, 91, 10)).toBe(false);
    expect(qualifies(full, 91, 2000)).toBe(true);
    expect(qualifies(full, 92, 10)).toBe(true);
  });

  it("inserts a valid run and reports booth rank", () => {
    const start = [entry({ initials: "OLD", score: 500, at: 1 })];
    const { board, rank } = insertEntry(
      start,
      entry({ initials: "NEW", score: 800, at: 2 }),
    );
    expect(rank).toBe(1);
    expect(board[0]?.initials).toBe("NEW");
    expect(insertEntry(start, entry({ initials: "NO", score: 900 })).rank).toBeNull();
  });
});

describe("storage", () => {
  it("round-trips, ignores junk, and can be reset", () => {
    const storage = memoryStorage();
    expect(loadBoard(storage)).toEqual([]);
    saveBoard(storage, [entry({ initials: "SKY", score: 1200 })]);
    expect(loadBoard(storage)[0]?.initials).toBe("SKY");
    expect(parseBoard("not-json")).toEqual([]);
    expect(parseBoard(JSON.stringify([{ initials: "??", score: 9 }]))).toEqual([]);
    resetBoard(storage);
    expect(loadBoard(storage)).toEqual([]);
  });

  it("filters standard and daily boards", () => {
    const rows = [
      entry({ initials: "STD", score: 10, mode: "standard" }),
      entry({ initials: "DAY", score: 20, mode: "daily", dailyKey: "2027-01-01" }),
      entry({ initials: "OLD", score: 30, mode: "daily", dailyKey: "2026-12-31" }),
    ];
    expect(filterBoard(rows, "standard", null).map((e) => e.initials)).toEqual(["STD"]);
    expect(filterBoard(rows, "daily", "2027-01-01").map((e) => e.initials)).toEqual(["DAY"]);
  });
});
