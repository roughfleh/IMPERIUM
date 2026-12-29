import type { Foe } from "../types";

/** Показатели указаны для первого уровня. Рост с уровнем считает core/formulas.ts. */
const list: Foe[] = [
  { id: "hound", anim: "beast", name: "Пепельный пёс", desc: "Прыгает через две клетки и кусает с ходу.", sprite: "hound", hp: 22, dmg: 7, def: 0, acc: 84, eva: 9, speed: 4, range: 1, ai: "rusher", skill: "pounce", xp: 14, score: 20, crowns: [1, 4], loot: [["ration", 0.12, 1]] },
  { id: "marauder", anim: "heavy", name: "Мародёр", desc: "Стреляет издалека и бережёт расстояние.", sprite: "marauder", hp: 26, dmg: 7, def: 2, acc: 76, eva: 6, speed: 3, range: 4, ai: "shooter", xp: 18, score: 28, crowns: [6, 14], loot: [["bandage", 0.35, 1], ["scrap", 0.5, 2], ["firebomb", 0.12, 1]] },
  { id: "crawler", anim: "beast", name: "Ржавый ползун", desc: "Панцирь держит удар. Подходит медленно.", sprite: "crawler", hp: 37, dmg: 9, def: 7, acc: 80, eva: 2, speed: 2, range: 1, ai: "brute", xp: 20, score: 32, crowns: [1, 4], loot: [["scrap", 0.6, 2], ["ore", 0.3, 1]] },
  { id: "drone", anim: "machine", name: "Бесхозный дрон", desc: "Помечает линию и простреливает её на следующем ходу.", sprite: "drone", hp: 20, dmg: 8, def: 3, acc: 82, eva: 13, speed: 3, range: 4, ai: "shooter", skill: "beam", xp: 20, score: 34, crowns: [2, 6], loot: [["scrap", 0.8, 2], ["blueVial", 0.15, 1]], floats: true },
  { id: "slug", anim: "ooze", name: "Штрековый слизень", desc: "Плюёт кислотой, лужа жжёт два хода.", sprite: "slug", hp: 44, dmg: 8, def: 1, acc: 78, eva: 0, speed: 2, range: 1, ai: "brute", skill: "acid", xp: 22, score: 36, crowns: [1, 4], loot: [["slime", 0.6, 1], ["mushroom", 0.4, 2]] },
  { id: "automaton", anim: "heavy", name: "Проходческий автомат", desc: "Заносит бур, затем бьёт по всем вокруг себя.", sprite: "automaton", hp: 64, dmg: 13, def: 9, acc: 80, eva: 1, speed: 2, range: 1, ai: "brute", skill: "slam", xp: 36, score: 60, crowns: [6, 14], loot: [["scrap", 1, 3], ["ore", 0.6, 2], ["cell", 0, 1]] },
  { id: "guardian", anim: "heavy", name: "Бронзовый страж", desc: "Достаёт алебардой через клетку и бьёт по прямой.", sprite: "guardian", hp: 66, dmg: 14, def: 8, acc: 84, eva: 3, speed: 2, range: 2, ai: "brute", skill: "beam", xp: 40, score: 70, crowns: [8, 16], loot: [["shard", 0.7, 2]] },
  { id: "wraith", anim: "float", name: "Отголосок", desc: "Тянет энергию на расстоянии. Попасть по нему трудно.", sprite: "wraith", hp: 37, dmg: 11, def: 2, acc: 86, eva: 18, speed: 3, range: 3, ai: "shooter", skill: "drain", xp: 38, score: 66, crowns: [3, 9], loot: [["shard", 0.5, 1], ["blueVial", 0.2, 1]], floats: true },
  { id: "gatekeeper", anim: "heavy", name: "Привратник", desc: "Бьёт по площади и поднимает стражей, когда ранен.", sprite: "gatekeeper", hp: 150, dmg: 13, def: 8, acc: 86, eva: 2, speed: 2, range: 1, ai: "brute", skill: "summon", xp: 170, score: 400, crowns: [40, 70], loot: [["shard", 1, 4], ["ancientArmor", 0.35, 1], ["ring", 0.3, 1]], boss: true },
  // Существа по присланным референсам. Рисунки собраны из имеющихся спрайтов: см. VARIANTS в scripts/build-art.mjs.
  { id: "bloodhound", anim: "beast", name: "Багровая гончая", desc: "Длинная безглазая морда и голые жилы. Прыгает дальше пепельного пса и кусает сильнее.", sprite: "bloodhound", hp: 30, dmg: 9, def: 1, acc: 86, eva: 12, speed: 4, range: 1, ai: "rusher", skill: "pounce", xp: 22, score: 34, crowns: [1, 5], loot: [["ration", 0.15, 1]] },
  { id: "palebeast", anim: "beast", name: "Бледная тварь", desc: "Гора бледных мышц. Идёт не торопясь и бьёт по всем, кто рядом.", sprite: "palebeast", hp: 62, dmg: 12, def: 4, acc: 80, eva: 3, speed: 3, range: 1, ai: "brute", skill: "slam", xp: 34, score: 56, crowns: [2, 6], loot: [["slime", 0.4, 1]] },
  { id: "iceCrawler", anim: "beast", name: "Седой ползун", desc: "Панцирь в сером налёте перевала. Родня ржавому, только крупнее и злее.", sprite: "iceCrawler", hp: 46, dmg: 10, def: 9, acc: 80, eva: 2, speed: 2, range: 1, ai: "brute", xp: 26, score: 40, crowns: [1, 4], loot: [["ore", 0.4, 1], ["scrap", 0.4, 2]] },
  { id: "deserter", anim: "heavy", name: "Дезертир", desc: "Чёрная имперская броня без знаков различия. Стреляет по уставу и бережёт расстояние.", sprite: "deserter", hp: 34, dmg: 9, def: 5, acc: 82, eva: 8, speed: 3, range: 4, ai: "shooter", xp: 28, score: 46, crowns: [10, 20], loot: [["bandage", 0.4, 1], ["redVial", 0.2, 1], ["grenade", 0.1, 1]] },
  { id: "leech", anim: "ooze", name: "Чёрная пиявка", desc: "Заполняет собой проход. Плюётся едким и не чувствует ударов.", sprite: "leech", hp: 52, dmg: 9, def: 2, acc: 80, eva: 2, speed: 2, range: 1, ai: "brute", skill: "acid", xp: 28, score: 44, crowns: [1, 4], loot: [["slime", 0.7, 2]] },
  { id: "shade", anim: "float", name: "Обугленный отголосок", desc: "Тень с опалёнными крыльями. Тянет силы на расстоянии. В руинах таких стало больше.", sprite: "shade", hp: 44, dmg: 12, def: 3, acc: 88, eva: 20, speed: 3, range: 3, ai: "shooter", skill: "drain", xp: 46, score: 80, crowns: [4, 10], loot: [["shard", 0.6, 1], ["blueVial", 0.25, 1]], floats: true },
  { id: "stoneGolem", anim: "heavy", name: "Замшелый голем", desc: "Груда валунов, которая помнит, как быть стеной. Бьёт по площади.", sprite: "stoneGolem", hp: 78, dmg: 13, def: 11, acc: 78, eva: 0, speed: 2, range: 1, ai: "brute", skill: "slam", xp: 42, score: 72, crowns: [3, 9], loot: [["ore", 0.8, 3], ["shard", 0.3, 1]] },
  { id: "lavaGolem", anim: "heavy", name: "Скованный", desc: "Расплавленный камень в раскалённых цепях. Бьёт по всем вокруг и не устаёт.", sprite: "lavaGolem", hp: 190, dmg: 15, def: 9, acc: 86, eva: 2, speed: 2, range: 1, ai: "brute", skill: "slam", xp: 240, score: 600, crowns: [70, 110], loot: [["shard", 1, 5], ["ring", 0.4, 1], ["ancientArmor", 0.3, 1]], boss: true },
];
export const FOE = Object.fromEntries(list.map((f) => [f.id, f])) as Record<string, Foe>;

/** Кто встречается на ярусе руин. Чем глубже, тем больше и злее группы. */
export function ruinsGroup(floor: number, rnd: () => number): string[] {
  const pool = ["drone", "crawler", "hound"];
  if (floor >= 2) pool.push("wraith", "drone");
  if (floor >= 3) pool.push("guardian", "wraith");
  if (floor >= 5) pool.push("guardian", "automaton");
  if (floor >= 2) pool.push("leech");
  if (floor >= 3) pool.push("bloodhound");
  if (floor >= 4) pool.push("shade", "deserter");
  if (floor >= 6) pool.push("stoneGolem", "shade");
  if (floor >= 8) pool.push("palebeast", "stoneGolem");
  // группа растёт на одного каждые четыре яруса: трое с шестого, четверо с десятого
  const size = Math.min(5, 1 + Math.floor((floor + 2) / 4) + (rnd() < 0.45 ? 1 : 0));
  return Array.from({ length: Math.max(1, size) }, () => pool[Math.floor(rnd() * pool.length)]);
}
