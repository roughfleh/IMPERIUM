import type { Race } from "../types";

/**
 * Названия рас описательные и рабочие: в исходном описании вселенной список рас не задан.
 * Чтобы добавить расу, допишите запись. painter выбирает готовый силуэт из render/characters.ts.
 */
export const RACES: Race[] = [
  {
    id: "human",
    name: "Человек",
    blurb: "Самый частый гость на трактах. Ни к чему не склонен заранее.",
    painter: "human",
    stats: { might: 1, agility: 1, will: 1 },
    skins: ["#e0b088", "#c98f66", "#a06a48", "#74482f", "#e8c9ae"],
    hairs: ["short", "long", "knot", "wild", "mohawk", "none"],
    hairLabel: "Причёска",
    faces: ["Чистое", "Борода", "Шрам", "Роспись"],
  },
  {
    id: "horned",
    name: "Рогатый",
    blurb: "Кожа цвета обожжённой глины и рога. Крепок и плохо умеет отступать.",
    painter: "horned",
    stats: { might: 2, endurance: 2, intellect: -1 },
    skins: ["#b5483a", "#94342f", "#b8693e", "#7a3a4c", "#8a5a44"],
    hairs: ["short", "long", "knot", "wild", "none"],
    hairLabel: "Причёска",
    faces: ["Чистое", "Борода", "Шрам", "Роспись"],
  },
  {
    id: "grey",
    name: "Сероликий",
    blurb: "Большие тёмные глаза и длинные уши. Замечает чужака раньше, чем тот его.",
    painter: "grey",
    stats: { agility: 2, intellect: 2, might: -1 },
    skins: ["#8088a6", "#6a7f8e", "#8f86a8", "#a5a6b4", "#5c6a8a"],
    hairs: ["none", "short", "long", "knot"],
    hairLabel: "Причёска",
    faces: ["Чистое", "Морщины", "Шрам", "Роспись"],
  },
  {
    id: "stone",
    name: "Камнекожий",
    blurb: "Медленная речь, тяжёлый шаг. Нож о такую кожу тупится.",
    painter: "stone",
    stats: { endurance: 3, might: 1, agility: -1 },
    skins: ["#7d7a82", "#6b6660", "#8a7564", "#5e6a6c", "#94908a"],
    hairs: ["none", "ridge", "crystal"],
    hairLabel: "Наросты",
    faces: ["Гладкое", "Скол", "Трещина", "Роспись"],
  },
  {
    id: "machine",
    name: "Механоид",
    blurb: "Латунная лицевая пластина и единственный окуляр. Документы в порядке, хозяев нет.",
    painter: "machine",
    stats: { intellect: 2, endurance: 1, will: 1, agility: -1 },
    skins: ["#a8823e", "#7f838c", "#6d6f5a", "#8c5640", "#b7ae98"],
    hairs: ["none", "antenna", "fin"],
    hairLabel: "Навеска",
    faces: ["Заводское", "Решётка", "Вмятина", "Роспись"],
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
  none: "Нет", short: "Короткая", long: "Длинная", knot: "Узел", mohawk: "Гребень", wild: "Космы", ridge: "Пластины", crystal: "Кристаллы", antenna: "Антенна", fin: "Киль",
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
