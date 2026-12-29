import type { Foe } from "../types";

/** Показатели указаны для первого уровня. Рост с уровнем считает core/formulas.ts. */
const list: Foe[] = [
  { id: "hound", name: "Пепельный пёс", desc: "Прыгает через две клетки и кусает с ходу.", sprite: "hound", hp: 20, dmg: 6, def: 0, acc: 84, eva: 9, speed: 4, range: 1, ai: "rusher", skill: "pounce", xp: 14, score: 20, crowns: [0, 3], loot: [["ration", 0.12, 1]] },
  { id: "marauder", name: "Мародёр", desc: "Стреляет издалека и бережёт расстояние.", sprite: "marauder", hp: 24, dmg: 6, def: 2, acc: 76, eva: 6, speed: 3, range: 4, ai: "shooter", xp: 18, score: 28, crowns: [4, 12], loot: [["bandage", 0.35, 1], ["scrap", 0.5, 2], ["firebomb", 0.12, 1]] },
  { id: "crawler", name: "Ржавый ползун", desc: "Панцирь держит удар. Подходит медленно.", sprite: "crawler", hp: 34, dmg: 8, def: 7, acc: 80, eva: 2, speed: 2, range: 1, ai: "brute", xp: 20, score: 32, crowns: [0, 2], loot: [["scrap", 0.6, 2], ["ore", 0.3, 1]] },
  { id: "drone", name: "Бесхозный дрон", desc: "Помечает линию и простреливает её на следующем ходу.", sprite: "drone", hp: 18, dmg: 7, def: 3, acc: 82, eva: 13, speed: 3, range: 4, ai: "shooter", skill: "beam", xp: 20, score: 34, crowns: [0, 4], loot: [["scrap", 0.8, 2], ["blueVial", 0.15, 1]], floats: true },
  { id: "slug", name: "Штрековый слизень", desc: "Плюёт кислотой, лужа жжёт два хода.", sprite: "slug", hp: 40, dmg: 7, def: 1, acc: 78, eva: 0, speed: 2, range: 1, ai: "brute", skill: "acid", xp: 22, score: 36, crowns: [0, 0], loot: [["slime", 0.6, 1], ["mushroom", 0.4, 2]] },
  { id: "automaton", name: "Проходческий автомат", desc: "Заносит бур, затем бьёт по всем вокруг себя.", sprite: "automaton", hp: 58, dmg: 11, def: 9, acc: 80, eva: 1, speed: 2, range: 1, ai: "brute", skill: "slam", xp: 36, score: 60, crowns: [2, 8], loot: [["scrap", 1, 3], ["ore", 0.6, 2], ["cell", 0, 1]] },
  { id: "guardian", name: "Бронзовый страж", desc: "Достаёт алебардой через клетку и бьёт по прямой.", sprite: "guardian", hp: 60, dmg: 10.5, def: 8, acc: 84, eva: 3, speed: 2, range: 2, ai: "brute", skill: "beam", xp: 40, score: 70, crowns: [4, 12], loot: [["shard", 0.7, 2]] },
  { id: "lavaGolem", name: "Лавовый голем", desc: "Тяжёлый и пышет жаром. Бьёт по площади, оставляя тлеющие клетки.", sprite: "automaton", tint: "#ff5a2a", hp: 70, dmg: 12, def: 9, acc: 82, eva: 1, speed: 2, range: 1, ai: "brute", skill: "slam", xp: 44, score: 80, crowns: [4, 12], loot: [["shard", 0.6, 2], ["scrap", 1, 2], ["firebomb", 0.3, 1]] },
  { id: "mossStalker", name: "Мшистый страж", desc: "Стоит неподвижно, пока не почувствует шаг. Бьёт вдоль прямой.", sprite: "guardian", tint: "#6fa45a", hp: 58, dmg: 12, def: 8, acc: 84, eva: 4, speed: 2, range: 2, ai: "brute", skill: "beam", xp: 40, score: 72, crowns: [4, 11], loot: [["herbs", 0.8, 3], ["mushroom", 0.6, 2], ["steelBlade", 0.05, 1]] },
  { id: "deepSlug", name: "Глубинный слизень", desc: "Выполз из затопленного штрека. Плюёт кислотой.", sprite: "slug", tint: "#4fb8c4", hp: 44, dmg: 8, def: 2, acc: 80, eva: 0, speed: 2, range: 1, ai: "brute", skill: "acid", xp: 24, score: 40, crowns: [2, 6], loot: [["slime", 0.7, 1], ["shard", 0.3, 1]] },
  { id: "whisperer", name: "Шепчущий", desc: "Тянет силы на расстоянии. Чем ближе, тем тише вокруг.", sprite: "wraith", tint: "#b58cff", hp: 38, dmg: 11, def: 2, acc: 88, eva: 20, speed: 3, range: 3, ai: "shooter", skill: "drain", xp: 42, score: 72, crowns: [2, 8], loot: [["blueVial", 0.4, 1], ["shard", 0.5, 1]], floats: true },
  { id: "winged", name: "Крылатый охотник", desc: "Не летает, но прыгает через всё. Перепонки звенят на ветру.", sprite: "hound", tint: "#8a5ab8", hp: 30, dmg: 9, def: 1, acc: 86, eva: 12, speed: 4, range: 1, ai: "rusher", skill: "pounce", xp: 26, score: 40, crowns: [2, 6], loot: [["ration", 0.3, 1], ["scrap", 0.5, 1]] },
  { id: "boneCrawler", name: "Костяной ползун", desc: "Панцирь светлый, как кость. Медленный, но упрямый.", sprite: "crawler", tint: "#d8cba6", hp: 36, dmg: 9, def: 8, acc: 80, eva: 2, speed: 2, range: 1, ai: "brute", xp: 22, score: 36, crowns: [1, 5], loot: [["ore", 0.6, 2], ["scrap", 0.5, 2]] },
  { id: "tarcrawler", name: "Смоляной ползун", desc: "Тянется по дну пустоши и оставляет за собой липкий след. Панцирь мягче, чем у родичей.", sprite: "crawler", hp: 28, dmg: 7, def: 4, acc: 80, eva: 4, speed: 3, range: 1, ai: "brute", xp: 18, score: 26, crowns: [0, 2], loot: [["slime", 0.5, 1], ["scrap", 0.4, 1]] },
  { id: "wraith", name: "Отголосок", desc: "Тянет энергию на расстоянии. Попасть по нему трудно.", sprite: "wraith", hp: 34, dmg: 10, def: 2, acc: 86, eva: 18, speed: 3, range: 3, ai: "shooter", skill: "drain", xp: 38, score: 66, crowns: [0, 6], loot: [["shard", 0.5, 1], ["blueVial", 0.2, 1]], floats: true },
  { id: "gatekeeper", name: "Привратник", desc: "Бьёт по площади и поднимает стражей, когда ранен.", sprite: "gatekeeper", hp: 110, dmg: 10, def: 8, acc: 86, eva: 2, speed: 2, range: 1, ai: "brute", skill: "summon", xp: 170, score: 400, crowns: [40, 70], loot: [["shard", 1, 4], ["ancientArmor", 0.35, 1], ["ring", 0.3, 1]], boss: true },
];
export const FOE = Object.fromEntries(list.map((f) => [f.id, f])) as Record<string, Foe>;

/** Кто встречается на ярусе руин. Чем глубже, тем больше и злее группы. */
export function ruinsGroup(floor: number, rnd: () => number): string[] {
  const pool = ["drone", "crawler", "hound", "tarcrawler"];
  if (floor >= 2) pool.push("wraith", "drone");
  if (floor >= 3) pool.push("guardian", "wraith", "mossStalker", "winged");
  if (floor >= 4) pool.push("whisperer", "boneCrawler");
  if (floor >= 5) pool.push("guardian", "automaton", "lavaGolem");
  const size = Math.min(5, 1 + Math.floor((floor + 1) / 3) + (rnd() < 0.5 ? 1 : 0));
  return Array.from({ length: Math.max(1, size) }, () => pool[Math.floor(rnd() * pool.length)]);
}
