import { BOARD_SIZE, STORAGE_BOARD } from "./constants";
import type { DifficultyId, LeaderboardEntry, PlayMode } from "./types";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const INITIALS_RE = /^[A-Z]{3}$/;

export function sanitizeInitials(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 3);
}

export function isValidInitials(initials: string): boolean {
  return INITIALS_RE.test(initials);
}

export function compareEntries(a: LeaderboardEntry, b: LeaderboardEntry): number {
  if (b.score !== a.score) return b.score - a.score;
  if (b.altitude !== a.altitude) return b.altitude - a.altitude;
  return a.at - b.at;
}

export function sortBoard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort(compareEntries);
}

export function qualifies(entries: LeaderboardEntry[], score: number, altitude: number): boolean {
  if (score <= 0) return false;
  if (entries.length < BOARD_SIZE) return true;
  const last = sortBoard(entries)[BOARD_SIZE - 1];
  if (!last) return true;
  if (score > last.score) return true;
  if (score === last.score && altitude > last.altitude) return true;
  return false;
}

export function insertEntry(
  entries: LeaderboardEntry[],
  entry: LeaderboardEntry,
): { board: LeaderboardEntry[]; rank: number | null } {
  if (!isValidInitials(entry.initials) || entry.score <= 0) {
    return { board: sortBoard(entries).slice(0, BOARD_SIZE), rank: null };
  }
  const next = sortBoard([...entries, entry]).slice(0, BOARD_SIZE);
  const rankIndex = next.findIndex(
    (item) =>
      item.at === entry.at &&
      item.initials === entry.initials &&
      item.score === entry.score &&
      item.altitude === entry.altitude,
  );
  return { board: next, rank: rankIndex >= 0 ? rankIndex + 1 : null };
}

export function parseBoard(raw: string | null): LeaderboardEntry[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    const cleaned: LeaderboardEntry[] = [];
    for (const item of data) {
      if (!item || typeof item !== "object") continue;
      const row = item as Partial<LeaderboardEntry>;
      const initials = typeof row.initials === "string" ? sanitizeInitials(row.initials) : "";
      if (!isValidInitials(initials)) continue;
      if (typeof row.score !== "number" || !Number.isFinite(row.score)) continue;
      if (typeof row.altitude !== "number" || !Number.isFinite(row.altitude)) continue;
      const mode: PlayMode = row.mode === "daily" ? "daily" : "standard";
      const difficulty: DifficultyId =
        row.difficulty === "breeze" || row.difficulty === "tempest" ? row.difficulty : "gale";
      cleaned.push({
        initials,
        score: Math.max(0, Math.floor(row.score)),
        altitude: Math.max(0, Math.floor(row.altitude)),
        rankTitle: typeof row.rankTitle === "string" ? row.rankTitle : "First Lift",
        mode,
        difficulty,
        dailyKey: typeof row.dailyKey === "string" ? row.dailyKey : null,
        at: typeof row.at === "number" ? row.at : 0,
      });
    }
    return sortBoard(cleaned).slice(0, BOARD_SIZE);
  } catch {
    return [];
  }
}

export function loadBoard(storage: StorageLike, key = STORAGE_BOARD): LeaderboardEntry[] {
  return parseBoard(storage.getItem(key));
}

export function saveBoard(
  storage: StorageLike,
  entries: LeaderboardEntry[],
  key = STORAGE_BOARD,
): LeaderboardEntry[] {
  const board = sortBoard(entries).slice(0, BOARD_SIZE);
  storage.setItem(key, JSON.stringify(board));
  return board;
}

export function resetBoard(storage: StorageLike, key = STORAGE_BOARD): void {
  storage.removeItem(key);
}

export function filterBoard(
  entries: LeaderboardEntry[],
  mode: PlayMode,
  dailyKey: string | null,
): LeaderboardEntry[] {
  if (mode === "daily") {
    return sortBoard(entries.filter((e) => e.mode === "daily" && e.dailyKey === dailyKey));
  }
  return sortBoard(entries.filter((e) => e.mode === "standard"));
}

export function memoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}
