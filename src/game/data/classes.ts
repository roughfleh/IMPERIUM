import type { Ability, GameClass } from "../types";

/**
 * Общие приёмы. Это нейтральная боевая механика, а не способности классов.
 * Классовые способности добавляются сюда же, когда появится их спецификация:
 * новая запись в ABILITIES и ссылка на неё в поле abilities нужного класса.
 */
export const ABILITIES: Ability[] = [
  { id: "strike", name: "Удар", desc: "Обычная атака оружием в руках.", icon: "blade", ap: 3, en: 0, target: "foe", range: "weapon", power: 1, scale: "weapon" },
  { id: "heavy", name: "Тяжёлый удар", desc: "Вложиться весом: полтора урона, но бить труднее.", icon: "hammer", ap: 4, en: 6, target: "foe", range: "weapon", power: 1.65, scale: "weapon", accuracy: -8 },
  { id: "aimed", name: "Точный выпад", desc: "Бьёт в щель доспеха: пропускает часть брони.", icon: "knife", ap: 4, en: 5, target: "foe", range: "weapon", power: 1.25, scale: "weapon", pierce: 0.4, accuracy: 15 },
  { id: "sweep", name: "Размах", desc: "Задевает всех противников на соседних клетках.", icon: "scrap", ap: 4, en: 8, target: "around", range: 1, power: 0.95, scale: "weapon" },
  { id: "shove", name: "Толчок", desc: "Отбрасывает на две клетки. Удар о препятствие добавит боли.", icon: "jacket", ap: 2, en: 4, target: "foe", range: 1, power: 0.4, scale: "weapon", accuracy: 10, effects: [{ kind: "push", cells: 2 }] },
  { id: "guard", name: "Оборона", desc: "Половина входящего урона до вашего следующего хода.", icon: "plate", ap: 2, en: 3, target: "self", range: 0, power: 0, scale: "weapon", effects: [{ kind: "guard", bonus: 0.5 }] },
  { id: "mend", name: "Перевязка", desc: "Остановить кровь прямо в бою.", icon: "bandage", ap: 3, en: 8, target: "self", range: 0, power: 0, scale: "mind", effects: [{ kind: "heal", base: 12, stat: "will", mult: 1.4 }] },
  { id: "dash", name: "Рывок", desc: "Переместиться до трёх клеток, не тратя очки на каждый шаг.", icon: "coat", ap: 1, en: 5, target: "cell", range: 3, power: 0, scale: "weapon", dash: true },
  { id: "pulse", name: "Импульс", desc: "Разряд средней дальности. Зависит от интеллекта и воли.", icon: "cell", ap: 3, en: 6, target: "foe", range: 4, power: 1.1, scale: "mind", accuracy: 8 },
  { id: "mark", name: "Метка", desc: "Помеченный противник два хода получает на треть больше урона.", icon: "tablet", ap: 2, en: 4, target: "foe", range: 5, power: 0, scale: "mind", accuracy: 25, effects: [{ kind: "mark", turns: 2, bonus: 0.35 }] },
  { id: "stagger", name: "Оглушение", desc: "Слабый удар, после которого противник пропускает ход.", icon: "ring", ap: 4, en: 9, target: "foe", range: "weapon", power: 0.6, scale: "weapon", effects: [{ kind: "stun", turns: 1, chance: 0.8 }] },
  { id: "ignite", name: "Поджог", desc: "Огонь на клетке и вокруг неё. Горит три хода.", icon: "firebomb", ap: 3, en: 8, target: "cell", range: 4, power: 0.5, scale: "mind", effects: [{ kind: "fire", turns: 3, dmg: 5 }] },
  { id: "tide", name: "Прилив", desc: "Затянуть раны и встать в оборону одним движением.", icon: "blueVial", ap: 3, en: 9, target: "self", range: 0, power: 0, scale: "mind", effects: [{ kind: "heal", base: 8, stat: "will", mult: 1.1 }, { kind: "guard", bonus: 0.35 }] },
  { id: "smite", name: "Кара", desc: "Сильный удар волей на средней дальности.", icon: "sunAmulet", ap: 4, en: 9, target: "foe", range: 3, power: 1.5, scale: "mind", accuracy: 5 },
  { id: "snare", name: "Подсечка", desc: "Сбивает с ног. Дешевле оглушения, но срабатывает через раз.", icon: "key", ap: 3, en: 6, target: "foe", range: "weapon", power: 0.7, scale: "weapon", effects: [{ kind: "stun", turns: 1, chance: 0.55 }] },
  { id: "rally", name: "Второе дыхание", desc: "Перевести дух. Чем крепче тело, тем больше сил возвращается.", icon: "ration", ap: 2, en: 7, target: "self", range: 0, power: 0, scale: "weapon", effects: [{ kind: "heal", base: 10, stat: "endurance", mult: 1.2 }] },
  { id: "pin", name: "Пригвоздить", desc: "Удар, после которого цель ход получает на четверть больше урона.", icon: "rifle", ap: 4, en: 7, target: "foe", range: "weapon", power: 1, scale: "weapon", pierce: 0.3, effects: [{ kind: "mark", turns: 1, bonus: 0.25 }] },
];
export const ABILITY = Object.fromEntries(ABILITIES.map((a) => [a.id, a])) as Record<string, Ability>;

/**
 * Классы из описания вселенной. Наборы приёмов предварительные (provisional: true):
 * они собраны из общих приёмов, чтобы игра работала, и не задают канон.
 */
export const CLASSES: GameClass[] = [
  {
    id: "shaman", name: "Шаман", icon: "staff", provisional: true,
    blurb: "Держит дистанцию, метит цель и перевязывает себя сам.",
    stats: { will: 4, intellect: 2 },
    abilities: [{ id: "pulse", level: 1 }, { id: "mark", level: 1 }, { id: "mend", level: 3 }, { id: "ignite", level: 5 }],
    items: [["boneStaff", 1], ["redVial", 1], ["blueVial", 2]],
  },
  {
    id: "fanatic", name: "Фанатик", icon: "robe", provisional: true,
    blurb: "Лезет в середину строя и бьёт всех, до кого дотянется.",
    stats: { might: 3, will: 3 },
    abilities: [{ id: "sweep", level: 1 }, { id: "heavy", level: 1 }, { id: "ignite", level: 3 }, { id: "guard", level: 5 }],
    items: [["blade", 1], ["redVial", 2]],
  },
  {
    id: "mercenary", name: "Наёмник", icon: "rifle", provisional: true,
    blurb: "Стреляет из-за укрытия и вовремя меняет позицию.",
    stats: { agility: 4, might: 1, endurance: 1 },
    abilities: [{ id: "aimed", level: 1 }, { id: "dash", level: 1 }, { id: "mark", level: 3 }, { id: "heavy", level: 5 }],
    items: [["pipeRifle", 1], ["bandage", 2]],
  },
  {
    id: "anarchist", name: "Анархист", icon: "firebomb", provisional: true,
    blurb: "Огонь под ноги, толчок в огонь.",
    stats: { agility: 3, intellect: 3 },
    abilities: [{ id: "ignite", level: 1 }, { id: "shove", level: 1 }, { id: "dash", level: 3 }, { id: "stagger", level: 5 }],
    items: [["knife", 1], ["firebomb", 3], ["bandage", 1]],
  },
  {
    id: "warrior", name: "Воитель", icon: "blade", provisional: true,
    blurb: "Ближний бой без хитростей: тяжёлые удары и широкий размах.",
    stats: { might: 4, endurance: 2 },
    abilities: [{ id: "heavy", level: 1 }, { id: "sweep", level: 1 }, { id: "shove", level: 3 }, { id: "stagger", level: 5 }],
    items: [["blade", 1], ["bandage", 2]],
  },
  {
    id: "imperial", name: "Воитель-Империум", icon: "crestHelm", provisional: true,
    blurb: "Стоит под огнём, оглушает и не даёт пройти мимо.",
    stats: { endurance: 4, might: 2 },
    abilities: [{ id: "guard", level: 1 }, { id: "stagger", level: 1 }, { id: "heavy", level: 3 }, { id: "sweep", level: 5 }],
    items: [["hammer", 1], ["bandage", 2]],
  },
  {
    id: "engineer", name: "Инженер", icon: "goggles", provisional: true,
    blurb: "Разряды на расстоянии и запас расходников на поясе.",
    stats: { intellect: 4, agility: 2 },
    abilities: [{ id: "pulse", level: 1 }, { id: "stagger", level: 1 }, { id: "guard", level: 3 }, { id: "ignite", level: 5 }],
    items: [["pistol", 1], ["grenade", 2], ["blueVial", 1]],
  },
  {
    id: "paladin", name: "Паладин", icon: "sunAmulet", provisional: true,
    blurb: "Принимает удар на себя, лечится и бьёт в ответ.",
    stats: { endurance: 2, will: 2, might: 2 },
    abilities: [{ id: "guard", level: 1 }, { id: "mend", level: 1 }, { id: "heavy", level: 3 }, { id: "mark", level: 5 }],
    items: [["hammer", 1], ["redVial", 1]],
  },
  {
    id: "keeper", name: "Хранитель", icon: "ring", provisional: true,
    blurb: "Бережёт то, что осталось: затягивает раны, держит оборону и бьёт издалека.",
    stats: { will: 3, endurance: 2, intellect: 1 },
    abilities: [{ id: "tide", level: 1 }, { id: "pulse", level: 1 }, { id: "guard", level: 3 }, { id: "smite", level: 5 }],
    items: [["boneStaff", 1], ["blueVial", 2], ["bandage", 1]],
  },
  {
    id: "inquisitor", name: "Дознаватель", icon: "mask", provisional: true,
    blurb: "Метит, сбивает с ног и карает. Вопросы задаёт после.",
    stats: { will: 3, might: 2, intellect: 1 },
    abilities: [{ id: "smite", level: 1 }, { id: "mark", level: 1 }, { id: "snare", level: 3 }, { id: "ignite", level: 5 }],
    items: [["blade", 1], ["redVial", 1], ["bandage", 1]],
  },
  {
    id: "hunter", name: "Следопыт", icon: "herbs", provisional: true,
    blurb: "Расстояние и терпение. Одна цель, пока она не ляжет.",
    stats: { agility: 4, endurance: 1, will: 1 },
    abilities: [{ id: "aimed", level: 1 }, { id: "pin", level: 1 }, { id: "dash", level: 3 }, { id: "snare", level: 5 }],
    items: [["pipeRifle", 1], ["ration", 2], ["bandage", 1]],
  },
  {
    id: "caravaneer", name: "Караванщик", icon: "coins", provisional: true,
    blurb: "Долго идёт, тяжело бьёт и знает цену всему. Покупает дешевле, продаёт дороже.",
    stats: { endurance: 3, might: 2, will: 1 },
    abilities: [{ id: "shove", level: 1 }, { id: "rally", level: 1 }, { id: "heavy", level: 3 }, { id: "guard", level: 5 }],
    items: [["hammer", 1], ["ration", 3], ["bandage", 1]],
  },
];
export const CLASS = Object.fromEntries(CLASSES.map((c) => [c.id, c])) as Record<string, GameClass>;
