import type { Item, ShopDef } from "../types";

const list: Item[] = [
  /* оружие */
  { id: "knife", name: "Зазубренный нож", desc: "Держится за поясом и не звенит.", icon: "knife", kind: "weapon", slot: "weapon", price: 18, tier: 0, weapon: { dmg: 6, range: 1, look: "knife", stat: "agility", acc: 8 } },
  { id: "blade", name: "Ржавый клинок", desc: "Точили чаще, чем чистили.", icon: "blade", kind: "weapon", slot: "weapon", price: 24, tier: 0, weapon: { dmg: 8, range: 1, look: "blade", stat: "might" } },
  { id: "hammer", name: "Кувалда", desc: "Рабочий инструмент. Работа бывает разной.", icon: "hammer", kind: "weapon", slot: "weapon", price: 30, tier: 0, weapon: { dmg: 10, range: 1, look: "hammer", stat: "might", acc: -3 } },
  { id: "pipeRifle", name: "Трубная винтовка", desc: "Собрана из водопровода. Стреляет, если вежливо попросить.", icon: "rifle", kind: "weapon", slot: "weapon", price: 42, tier: 0, weapon: { dmg: 5, range: 5, look: "rifle", stat: "agility", acc: -2 } },
  { id: "boneStaff", name: "Костяной посох", desc: "Череп на навершии смотрит туда же, куда и вы.", icon: "staff", kind: "weapon", slot: "weapon", price: 38, tier: 0, weapon: { dmg: 5, range: 2, look: "staff", stat: "will", mind: 3 } },
  { id: "pistol", name: "Разрядник", desc: "Гудит в кобуре. Греет бок.", icon: "pistol", kind: "weapon", slot: "weapon", price: 46, tier: 1, weapon: { dmg: 5, range: 4, look: "pistol", stat: "intellect", mind: 2 } },
  { id: "steelBlade", name: "Кованый клинок", desc: "Работа Гренны. Клеймо на гарде, гарантия на словах.", icon: "blade", kind: "weapon", slot: "weapon", price: 105, tier: 1, weapon: { dmg: 15, range: 1, look: "blade", stat: "might", acc: 4 } },
  { id: "warHammer", name: "Шахтный молот", desc: "Дробил породу двадцать лет. К шлемам привык быстро.", icon: "hammer", kind: "weapon", slot: "weapon", price: 120, tier: 1, weapon: { dmg: 19, range: 1, look: "hammer", stat: "might", acc: -3 } },
  { id: "glassKnife", name: "Чёрный нож", desc: "Сколот с камня из руин. Режет раньше, чем замечаешь.", icon: "knife", kind: "weapon", slot: "weapon", price: 125, tier: 2, weapon: { dmg: 15, range: 1, look: "knife", stat: "agility", acc: 10 } },
  { id: "longRifle", name: "Длинная винтовка", desc: "Ствол прямой. По здешним меркам это роскошь.", icon: "rifle", kind: "weapon", slot: "weapon", price: 135, tier: 2, weapon: { dmg: 9, range: 6, look: "rifle", stat: "agility", acc: 2 } },
  { id: "tunedPistol", name: "Перегретый разрядник", desc: "Ограничитель снят. Инженер просил этого не говорить.", icon: "pistol", kind: "weapon", slot: "weapon", price: 145, tier: 2, weapon: { dmg: 11, range: 5, look: "pistol", stat: "intellect", mind: 5 } },
  { id: "oldStaff", name: "Посох из глубины", desc: "Кость холоднее воздуха вокруг.", icon: "staff", kind: "weapon", slot: "weapon", price: 150, tier: 2, weapon: { dmg: 11, range: 3, look: "staff", stat: "will", mind: 8 } },

  /* одежда и броня */
  { id: "overalls", name: "Рабочая роба", desc: "Карманов больше, чем вещей. Прибавляет стойкости.", icon: "overalls", kind: "armor", slot: "body", price: 12, tier: 0, armor: 2, stats: { endurance: 1 }, outfit: "overalls" },
  { id: "coat", name: "Дорожный плащ", desc: "Помнит дождь на трёх планетах. Прибавляет ловкости.", icon: "coat", kind: "armor", slot: "body", price: 14, tier: 0, armor: 2, stats: { agility: 1 }, outfit: "coat" },
  { id: "robe", name: "Ряса паломника", desc: "В ней пускают в храм без вопросов. Прибавляет воли.", icon: "robe", kind: "armor", slot: "body", price: 14, tier: 0, armor: 1, stats: { will: 2 }, outfit: "robe" },
  { id: "jacket", name: "Куртка механика", desc: "Пахнет маслом. Прибавляет интеллекта.", icon: "jacket", kind: "armor", slot: "body", price: 14, tier: 0, armor: 2, stats: { intellect: 1 }, outfit: "jacket" },
  { id: "plate", name: "Мятая кираса", desc: "Вмятина на груди чужая. Прежний хозяин не жаловался.", icon: "plate", kind: "armor", slot: "body", price: 115, tier: 1, armor: 10, stats: { endurance: 1, agility: -1 }, outfit: "plate", dye: "#6d2433" },
  { id: "ancientArmor", name: "Бронза древних", desc: "Подогнана не под человека. Садится всё равно.", icon: "ancientArmor", kind: "armor", slot: "body", price: 420, tier: 3, armor: 13, stats: { will: 2, endurance: 2 }, outfit: "ancient", dye: "#3f7f76" },
  { id: "hood", name: "Тёмный капюшон", desc: "Лицо в тени, вопросы мимо.", icon: "hood", kind: "armor", slot: "head", price: 22, tier: 0, armor: 1, stats: { agility: 1 }, headgear: "hood", dye: "#453e4e" },
  { id: "goggles", name: "Латунные очки", desc: "Пыль видно, глазам не больно.", icon: "goggles", kind: "armor", slot: "head", price: 34, tier: 1, armor: 1, stats: { intellect: 1, agility: 1 }, headgear: "goggles" },
  { id: "mask", name: "Дыхательная маска", desc: "Фильтр меняли при прежнем регистраторе.", icon: "mask", kind: "armor", slot: "head", price: 40, tier: 1, armor: 2, stats: { endurance: 1 }, headgear: "mask" },
  { id: "crestHelm", name: "Шлем с гребнем", desc: "Списан со склада. Часовые делают вид, что не узнали.", icon: "crestHelm", kind: "armor", slot: "head", price: 95, tier: 2, armor: 6, stats: { might: 1 }, headgear: "crestHelm" },
  { id: "sunAmulet", name: "Солнечный амулет", desc: "Латунь стёрта пальцами до блеска.", icon: "sunAmulet", kind: "armor", slot: "trinket", price: 70, tier: 1, stats: { will: 2 }, hp: 8 },
  { id: "ring", name: "Кольцо с бирюзой", desc: "Камень светлеет рядом с руинами.", icon: "ring", kind: "armor", slot: "trinket", price: 95, tier: 2, stats: { intellect: 2 }, en: 8 },

  /* расходники */
  { id: "redVial", name: "Красный флакон", desc: "Возвращает 40 здоровья.", icon: "redVial", kind: "consumable", price: 14, tier: 1, use: { hp: 40 } },
  { id: "blueVial", name: "Синий флакон", desc: "Возвращает 24 энергии.", icon: "blueVial", kind: "consumable", price: 14, tier: 1, use: { en: 24 } },
  { id: "bandage", name: "Бинт", desc: "Возвращает 20 здоровья, тушит огонь и смывает кислоту.", icon: "bandage", kind: "consumable", price: 6, tier: 0, use: { hp: 20, cure: true } },
  { id: "ration", name: "Паёк", desc: "Возвращает 14 здоровья и 8 энергии. Состав не указан.", icon: "ration", kind: "consumable", price: 7, tier: 0, use: { hp: 14, en: 8 } },
  { id: "firebomb", name: "Зажигательная смесь", desc: "Бросок до 4 клеток. Поджигает клетку и соседние.", icon: "firebomb", kind: "consumable", price: 16, tier: 1, use: { throw: { dmg: 8, radius: 1, fire: 3 } } },
  { id: "grenade", name: "Граната", desc: "Бросок до 4 клеток. Взрыв задевает соседние клетки.", icon: "grenade", kind: "consumable", price: 22, tier: 1, use: { throw: { dmg: 22, radius: 1 } } },

  /* ресурсы */
  { id: "ore", name: "Медная руда", desc: "Тяжёлая и нужна всем.", icon: "ore", kind: "resource", price: 6, tier: 0 },
  { id: "shard", name: "Бирюзовый осколок", desc: "Растёт там, где под землёй ещё что-то работает.", icon: "shard", kind: "resource", price: 14, tier: 1 },
  { id: "mushroom", name: "Сизый гриб", desc: "Светится ночью. Доктор Илва варит из него лекарство.", icon: "mushroom", kind: "resource", price: 5, tier: 0 },
  { id: "herbs", name: "Сухие травы", desc: "Пучок горечи. Бабка Нэн берёт связками.", icon: "herbs", kind: "resource", price: 4, tier: 0 },
  { id: "scrap", name: "Лом", desc: "Шестерни, болты, чьи-то планы.", icon: "scrap", kind: "resource", price: 5, tier: 0 },
  { id: "slime", name: "Едкая слизь", desc: "Банка потеет. Не открывать.", icon: "slime", kind: "resource", price: 9, tier: 1 },

  /* предметы заданий */
  { id: "cell", name: "Силовой элемент", desc: "Деталь для насоса. Держит заряд.", icon: "cell", kind: "quest", price: 0, tier: 1 },
  { id: "box", name: "Опечатанный ящик", desc: "Сургуч с черепом. В накладной ящика нет.", icon: "box", kind: "quest", price: 0, tier: 2 },
  { id: "waybill", name: "Накладная курьера", desc: "Одна строка о силовом элементе. Вторая стёрта ногтем.", icon: "letter", kind: "quest", price: 0, tier: 0 },
  { id: "tablet", name: "Бронзовая табличка", desc: "Знак на ней тёплый на ощупь. Читать его никто не берётся.", icon: "tablet", kind: "quest", price: 0, tier: 3 },
];

export const ITEM = Object.fromEntries(list.map((i) => [i.id, i])) as Record<string, Item>;

export const SHOPS: Record<string, ShopDef> = {
  caravan: { id: "caravan", name: "Тюки каравана", keeper: "Тохра", portrait: "merchant", look: { painter: "mammoth", skin: "#9a8474", hair: "none", hairColor: "#2a2230", face: 0, broad: true, outfit: "coat", dye: "#84283a", headgear: "none" }, faction: "free", rate: 0.6, stock: ["ration", "bandage", "redVial", "blueVial", "firebomb", "grenade", "mask", "sunAmulet", "goggles"], buys: ["resource", "consumable", "armor", "weapon"] },
  orush: { id: "orush", name: "Лавка Оруша", keeper: "Оруш", portrait: "merchant", faction: "free", rate: 0.5, stock: ["ration", "bandage", "redVial", "blueVial", "hood", "goggles", "coat", "robe", "overalls", "jacket", "ring"], buys: ["resource", "consumable", "armor", "weapon"] },
  grenna: { id: "grenna", name: "Кузня Гренны", keeper: "Гренна", portrait: "smith", faction: "free", rate: 0.55, stock: ["knife", "blade", "hammer", "pipeRifle", "steelBlade", "warHammer", "longRifle", "plate", "crestHelm"], buys: ["weapon", "armor", "resource"] },
  hoarse: { id: "hoarse", name: "Товар Сиплого", keeper: "Сиплый", portrait: "smuggler", faction: "free", rate: 0.6, stock: ["firebomb", "grenade", "mask", "pistol", "glassKnife", "tunedPistol", "oldStaff", "blueVial"], buys: ["resource", "consumable", "armor", "weapon"] },
  nan: { id: "nan", name: "Лоток бабки Нэн", keeper: "Бабка Нэн", portrait: "elder", faction: "free", rate: 0.7, stock: ["ration", "bandage"], buys: ["resource"] },
};

/** Что лежит в узлах сбора: предмет, количество, спрайт на карте. */
export const NODES: Record<string, { name: string; verb: string; item: string; n: [number, number]; sprite?: string; icon?: string; xp: number; score: number; back: number }> = {
  ore: { name: "Медная жила", verb: "Добыть", item: "ore", n: [1, 2], sprite: "ore", xp: 4, score: 10, back: 600 },
  crystals: { name: "Бирюзовая друза", verb: "Сколоть", item: "shard", n: [1, 2], sprite: "crystals", xp: 6, score: 18, back: 900 },
  mushroom: { name: "Сизый гриб", verb: "Сорвать", item: "mushroom", n: [1, 1], icon: "mushroom", xp: 3, score: 8, back: 480 },
  herbs: { name: "Сухие травы", verb: "Собрать", item: "herbs", n: [1, 2], icon: "herbs", xp: 3, score: 8, back: 480 },
  scrap: { name: "Куча лома", verb: "Разобрать", item: "scrap", n: [1, 3], icon: "scrap", xp: 3, score: 8, back: 600 },
};
