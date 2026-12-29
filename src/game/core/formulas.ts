import { CLASS } from "../data/classes";
import { ITEM } from "../data/items";
import { DYES, HAIR_COLORS, RACE } from "../data/races";
import type { FactionId, Foe, GameState, Look, Slot, StatId, Stats } from "../types";

export const STATS: { id: StatId; name: string; hint: string }[] = [
  { id: "might", name: "Сила", hint: "Урон клинков и молотов" },
  { id: "agility", name: "Ловкость", hint: "Меткость, уклонение, винтовки" },
  { id: "endurance", name: "Стойкость", hint: "Здоровье и защита" },
  { id: "intellect", name: "Интеллект", hint: "Разрядники и импульс" },
  { id: "will", name: "Воля", hint: "Энергия, посохи, перевязка" },
];
export const FACTIONS: Record<FactionId, string> = { empire: "Империя", inquisition: "Галактическая Инквизиция", temple: "Местный храм", free: "Вольный люд" };
export const SLOTS: { id: Slot; name: string }[] = [
  { id: "weapon", name: "Оружие" }, { id: "body", name: "Одежда" }, { id: "head", name: "Голова" }, { id: "trinket", name: "Амулет" },
];

/* ---------- случайность ---------- */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = <T,>(a: readonly T[], r: () => number = Math.random): T => a[Math.floor(r() * a.length)];
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ---------- персонаж ---------- */
export const xpNeed = (level: number) => 40 * level + 20 * level * level;

export function baseStats(raceId: string, classId: string): Stats {
  const s: Stats = { might: 5, agility: 5, endurance: 5, intellect: 5, will: 5 };
  for (const src of [RACE[raceId]?.stats, CLASS[classId]?.stats]) for (const k in src) s[k as StatId] += src[k as StatId] ?? 0;
  return s;
}

export type Derived = { stats: Stats; maxHp: number; maxEn: number; ap: number; dmg: number; mind: number; range: number; def: number; acc: number; eva: number; crit: number };

export function derive(s: GameState): Derived {
  const st = { ...s.stats };
  let armor = 0, hp = 0, en = 0;
  for (const slot of Object.values(s.equip)) {
    const it = slot ? ITEM[slot] : null;
    if (!it) continue;
    armor += it.armor ?? 0; hp += it.hp ?? 0; en += it.en ?? 0;
    for (const k in it.stats) st[k as StatId] += it.stats[k as StatId] ?? 0;
  }
  const w = (s.equip.weapon && ITEM[s.equip.weapon]?.weapon) || { dmg: 3, range: 1, stat: "might" as StatId, acc: 0, mind: 0 };
  return {
    stats: st,
    // сила тоже добавляет здоровья: бойцу ближнего боя приходится идти под огнём
    maxHp: Math.round(42 + st.endurance * 5 + st.might + (s.level - 1) * 8 + hp),
    maxEn: Math.round(12 + st.will * 2 + (s.level - 1) * 2 + en),
    ap: 6 + (st.agility >= 16 ? 1 : 0),
    dmg: w.dmg + st[w.stat] * (w.range > 2 ? 0.6 : 1.05) + s.tune * 1.5,
    mind: 4 + st.intellect * 0.6 + st.will * 0.6 + (w.mind ?? 0) + s.tune,
    range: w.range,
    def: armor + st.endurance * 0.45,
    acc: 83 + st.agility * 1.0 + (w.acc ?? 0),
    eva: 3 + st.agility * 0.8,
    crit: 4 + st.agility * 0.6,
  };
}

export const soak = (def: number) => def / (def + 24);

export function foeAt(f: Foe, level: number) {
  const l = level - 1;
  return { hp: Math.round(f.hp * (1 + l * 0.16)), dmg: f.dmg * (1 + l * 0.1), def: f.def + l * 0.6, acc: f.acc + l * 0.8, eva: f.eva + l * 0.4, xp: Math.round(f.xp * (1 + l * 0.2)), score: Math.round(f.score * (1 + l * 0.25)) };
}

/** Внешность героя с учётом надетого. */
export function heroLook(s: Pick<GameState, "raceId" | "look" | "equip">): Look {
  const race = RACE[s.raceId] ?? RACE.human;
  const body = s.equip.body ? ITEM[s.equip.body] : null, head = s.equip.head ? ITEM[s.equip.head] : null;
  return {
    painter: race.painter,
    skin: race.skins[s.look.skin % race.skins.length],
    hair: race.hairs[s.look.hair % race.hairs.length],
    hairColor: HAIR_COLORS[s.look.hairColor % HAIR_COLORS.length],
    face: s.look.face,
    broad: s.look.broad,
    outfit: body?.outfit ?? "vest",
    dye: body?.dye ?? DYES[s.look.dye % DYES.length].color,
    headgear: head?.headgear ?? "none",
    headDye: head?.dye,
  };
}

export const plural = (n: number, one: string, few: string, many: string) => {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many;
};
export const timeText = (clock: number) => `${String(Math.floor(clock / 60) % 24).padStart(2, "0")}:${String(Math.floor(clock) % 60).padStart(2, "0")}`;
export const isNight = (clock: number) => { const h = (clock / 60) % 24; return h >= 21.5 || h < 5.5; };
