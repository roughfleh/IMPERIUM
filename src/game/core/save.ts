import { RACE, RACE_MIGRATION } from "../data/races";
import type { GameState } from "../types";

export type Settings = { music: number; sfx: number; shake: boolean; weather: boolean; touch: "auto" | "on" | "off" };
export type SaveMeta = { slot: string; name: string; level: number; classId: string; raceId: string; place: string; score: number; at: number; played: number };
type SaveFile = { meta: SaveMeta; state: GameState };

const KEY = "imperium.save.";
export const SLOTS_LIST = ["auto", "1", "2", "3"] as const;

const read = <T,>(key: string): T | null => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};
const write = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export function saveGame(slot: string, state: GameState, place: string): boolean {
  const meta: SaveMeta = { slot, name: state.name, level: state.level, classId: state.classId, raceId: state.raceId, place, score: state.score, at: Date.now(), played: state.played };
  return write(KEY + slot, { meta, state } satisfies SaveFile);
}

export function loadGame(slot: string): GameState | null {
  const f = read<SaveFile>(KEY + slot);
  const s = f?.state;
  if (!s || s.v !== 1 || typeof s.level !== "number" || !Array.isArray(s.inv) || !s.stats || !s.equip) return null;
  // расы были заменены: герой прежней расы становится её преемником, характеристики остаются как были
  if (!RACE[s.raceId]) s.raceId = RACE_MIGRATION[s.raceId] ?? "human";
  return s;
}

export const listSaves = (): SaveMeta[] => SLOTS_LIST.map((slot) => read<SaveFile>(KEY + slot)?.meta).filter((m): m is SaveMeta => !!m && typeof m.name === "string");
export const dropSave = (slot: string) => { try { window.localStorage.removeItem(KEY + slot); } catch { /* хранилище недоступно */ } };

const DEFAULTS: Settings = { music: 0.5, sfx: 0.7, shake: true, weather: true, touch: "auto" };
export const loadSettings = (): Settings => ({ ...DEFAULTS, ...(read<Partial<Settings>>("imperium.settings") ?? {}) });
export const storeSettings = (s: Settings) => write("imperium.settings", s);

export const bestScore = () => Number(read<number>("imperium.best") ?? 0) || 0;
export const storeBest = (n: number) => { if (n > bestScore()) write("imperium.best", n); };
