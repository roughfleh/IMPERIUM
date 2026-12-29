import type { Race } from "../types";

/**
 * Названия рас описательные и рабочие: в исходном описании вселенной список рас не задан.
 * Чтобы добавить расу, допишите запись. painter выбирает готовый силуэт из render/characters.ts.
 */
export const RACES: Race[] = [
  {
    id: "ignari",
    name: "Лавороженные",
    blurb: "Кожа в трещинах, а в трещинах тлеет жар. Говорят, их выпекли у печей, которые давно погасли.",
    painter: "stone",
    stats: { endurance: 3, might: 1, agility: -1 },
    skins: ["#4a3a3e", "#56403a", "#3f3a44", "#5a3c36"],
    hairs: ["none", "crystal"],
    hairLabel: "Наросты",
    faces: ["Гладкое", "Трещины", "Скол", "Роспись"],
    glow: true,
  },
  {
    id: "verdani",
    name: "Мшистые",
    blurb: "Выросли в болотах у руин. Мох для них вместо волос, а тишина вместо дома.",
    painter: "stone",
    stats: { endurance: 2, will: 2, intellect: -1 },
    skins: ["#5d6b4a", "#4f6046", "#6b7550", "#58674d"],
    hairs: ["wild", "none"],
    hairLabel: "Мох",
    faces: ["Гладкое", "Скол", "Морщины", "Роспись"],
  },
  {
    id: "vesperi",
    name: "Крылатые",
    blurb: "Перепонки за спиной давно не держат в воздухе. Зато прыгают дальше любого человека.",
    painter: "horned",
    stats: { agility: 2, intellect: 2, might: -1 },
    skins: ["#6b4a7a", "#5a3f6e", "#7d5a8c", "#4f3a63"],
    hairs: ["short", "none", "wild"],
    hairLabel: "Причёска",
    faces: ["Чистое", "Борода", "Шрам", "Роспись"],
    wings: true,
    wing: "#4b2f63",
  },
  {
    id: "abyssi",
    name: "Глубинные",
    blurb: "Вышли из затопленных штреков. Дышат через жабры и плохо переносят сухой воздух.",
    painter: "grey",
    stats: { endurance: 1, will: 2, agility: 1, might: -1 },
    skins: ["#3e6f80", "#2f5d6e", "#4a7f86", "#386678"],
    hairs: ["fin", "none"],
    hairLabel: "Гребень",
    faces: ["Чистое", "Морщины", "Шрам", "Роспись"],
    gills: true,
  },
  {
    id: "tenebri",
    name: "Шепчущие",
    blurb: "Волосы тянутся к чужим словам. Говорят, слышат то, что ещё не сказано вслух.",
    painter: "grey",
    stats: { intellect: 3, will: 2, endurance: -1 },
    skins: ["#b8b0c4", "#a79fb5", "#8f88a0", "#c4bccf"],
    hairs: ["long", "wild"],
    hairLabel: "Волосы",
    faces: ["Чистое", "Морщины", "Шрам", "Роспись"],
  },
  {
    id: "saurian",
    name: "Ящер",
    blurb: "Болотный народ с чешуёй и гребнем. Холод для него дорог, жара привычна. Говорит медленно, думает быстро.",
    painter: "horned",
    stats: { agility: 2, endurance: 1, will: 1, intellect: -1 },
    skins: ["#3f7a5a", "#4f8a4a", "#2f6a6a", "#6a7a3a", "#2a5a4a"],
    hairs: ["ridge", "none"],
    hairLabel: "Гребень",
    faces: ["Чешуя", "Шрам", "Желтоглазый", "Роспись"],
  },
  {
    id: "grove",
    name: "Древесный",
    blurb: "Потомки тех, кто остался в лесах до Империи. Мох на плечах, тихий голос, долгая память. В городе им тесно.",
    painter: "grey",
    stats: { will: 3, intellect: 1, might: -1 },
    skins: ["#5f7a4a", "#6f8a58", "#7a8a5a", "#4f6a48", "#8a9a6a"],
    hairs: ["crystal", "long", "none"],
    hairLabel: "Побеги",
    faces: ["Гладкое", "Морщины", "Мох", "Роспись"],
  },
];

export const RACE = Object.fromEntries(RACES.map((r) => [r.id, r])) as Record<string, Race>;

export const HAIR_COLORS = ["#2a2230", "#4d3226", "#7d4b2a", "#b98d4e", "#963222", "#8d8a94", "#d8d2c4", "#357a74"];
export const HAIR_NAMES: Record<string, string> = {
  none: "Нет", short: "Короткая", long: "Длинная", knot: "Узел", mohawk: "Гребень", wild: "Космы", ridge: "Пластины", crystal: "Кристаллы", antenna: "Антенна", fin: "Гребень",
};

/** Краски для начальной одежды. */
export const DYES = [
  { name: "Бурая", color: "#7a5238" },
  { name: "Болотная", color: "#55664e" },
  { name: "Багровая", color: "#84283a" },
  { name: "Стальная", color: "#4a5878" },
  { name: "Лиловая", color: "#63497a" },
  { name: "Песочная", color: "#a08a62" },
  { name: "Сажевая", color: "#453e4e" },
];

/** Одежда, которую можно выбрать при создании персонажа. */
export const START_CLOTHES = ["overalls", "coat", "robe", "jacket"];
