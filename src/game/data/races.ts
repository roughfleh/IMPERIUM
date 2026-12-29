import type { Race } from "../types";

/**
 * Расы собраны по присланным изображениям-референсам. Подписей на изображениях нет,
 * поэтому названия рабочие: их можно менять, не трогая остальной код (поле name).
 * Чтобы добавить расу, допишите запись. painter выбирает силуэт из render/characters.ts.
 */
export const RACES: Race[] = [
  {
    id: "human",
    name: "Человек",
    blurb: "Подданные Империи и те, кто от неё ушёл. Ни к чему не склонны заранее.",
    painter: "human",
    stats: { might: 1, agility: 1, will: 1 },
    skins: ["#e0b088", "#c98f66", "#a06a48", "#74482f", "#e8c9ae"],
    hairs: ["short", "long", "knot", "wild", "mohawk", "none"],
    hairLabel: "Причёска",
    faces: ["Чистое", "Борода", "Шрам", "Роспись"],
  },
  {
    id: "mammoth",
    name: "Мамонтид",
    blurb: "Хобот, бивни и долгая память. Водят караваны через перевалы и торгуются до последней кроны.",
    painter: "mammoth",
    stats: { endurance: 2, will: 2, agility: -1 },
    skins: ["#8a6f5c", "#6f5a4e", "#9a8474", "#5e5248", "#7d6a66"],
    hairs: ["none", "short", "wild"],
    hairLabel: "Шерсть",
    faces: ["Чистое", "Отметины", "Шрам", "Роспись"],
  },
  {
    id: "giant",
    name: "Громада",
    blurb: "В полтора человеческих роста, с тяжёлым лицом. Их зовут туда, где не справился кран.",
    painter: "giant",
    stats: { might: 3, endurance: 1, agility: -1 },
    skins: ["#b08a72", "#96745e", "#c2a088", "#7f6352", "#a89080"],
    hairs: ["short", "long", "knot", "wild", "none"],
    hairLabel: "Причёска",
    faces: ["Чистое", "Борода", "Шрам", "Роспись"],
  },
  {
    id: "atlant",
    name: "Атлант",
    blurb: "Ушли из города под водой, когда его защита стала слабеть. На суше дышат тяжело, держатся прямо.",
    painter: "atlant",
    stats: { will: 2, intellect: 1, agility: 1, might: -1 },
    skins: ["#5f9a7a", "#4c8a86", "#7aa868", "#3f7a6a", "#86b09a"],
    hairs: ["long", "short", "knot", "none"],
    hairLabel: "Причёска",
    faces: ["Чистое", "Чешуя", "Шрам", "Роспись"],
  },
  {
    id: "dusk",
    name: "Сумеречник",
    blurb: "Лиловая кожа, острые уши, светлые волосы. В сумерках видят лучше, чем днём.",
    painter: "dusk",
    stats: { agility: 2, intellect: 1 },
    skins: ["#b9a6cf", "#9f8fbe", "#c9b8d8", "#8a7aa8", "#d2c4de"],
    hairs: ["long", "short", "knot", "wild", "none"],
    hairLabel: "Причёска",
    faces: ["Чистое", "Отметины", "Шрам", "Роспись"],
  },
  {
    id: "fourarm",
    name: "Четырёхрукий",
    blurb: "Две пары рук и белые глаза без зрачков. Работу делают вдвое быстрее, удивляются вдвое реже.",
    painter: "fourarm",
    stats: { agility: 1, might: 1, intellect: 1 },
    skins: ["#b8a8c0", "#a898b4", "#c8bccc", "#9a8ca8", "#d0c6d4"],
    hairs: ["none", "short"],
    hairLabel: "Причёска",
    faces: ["Чистое", "Отметины", "Шрам", "Роспись"],
  },
  {
    id: "obsidian",
    name: "Обсидианец",
    blurb: "Кожа как чёрное стекло, глаза жёлтые. В темноте их выдаёт только блик.",
    painter: "obsidian",
    stats: { agility: 2, will: 1 },
    skins: ["#23202c", "#1c2028", "#2c2230", "#262626", "#1f2630"],
    hairs: ["long", "short", "knot", "none"],
    hairLabel: "Причёска",
    faces: ["Чистое", "Отметины", "Шрам", "Роспись"],
  },
  {
    id: "clay",
    name: "Песчаник",
    blurb: "Кожа в трещинах, как пересохшая глина. Жару и жажду переносят молча.",
    painter: "clay",
    stats: { endurance: 3, will: 1, agility: -1 },
    skins: ["#a8845c", "#8f6e4c", "#bc9a70", "#7a5e44", "#c4a884"],
    hairs: ["none", "short", "wild"],
    hairLabel: "Причёска",
    faces: ["Чистое", "Борода", "Шрам", "Роспись"],
  },
  {
    id: "synth",
    name: "Синтет",
    blurb: "Белый корпус, тёмный визор, оранжевая маркировка. Собраны для службы, которой больше нет.",
    painter: "synth",
    stats: { intellect: 2, endurance: 1, will: 1, agility: -1 },
    skins: ["#e6e6ee", "#d2d6e0", "#efece2", "#c4c8d4", "#b4b8c6"],
    hairs: ["none", "antenna", "fin"],
    hairLabel: "Навеска",
    faces: ["Заводское", "Маркировка", "Скол", "Роспись"],
  },
];

/** Прежние расы и чем они стали. Нужно для старых сохранений. */
export const RACE_MIGRATION: Record<string, string> = { horned: "giant", grey: "dusk", stone: "clay", machine: "synth" };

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
