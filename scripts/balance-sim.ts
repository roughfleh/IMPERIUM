// Симулятор баланса: прогоняет каждый класс через типовые встречи и печатает долю побед.
// Запуск: npx tsx scripts/balance-sim.ts [число боёв на клетку таблицы] [раса]
// Герой играет простым правилом (лечится при 40% здоровья, бьёт самым выгодным приёмом),
// поэтому числа показывают относительную силу классов и встреч, а не игру живого человека.
import { Battle, BH, BW, dist, type Unit } from "../src/game/battle/battle";
import { baseStats, derive } from "../src/game/core/formulas";
import { CLASS, CLASSES } from "../src/game/data/classes";
import { ITEM } from "../src/game/data/items";
import type { Ability, GameState, StatId } from "../src/game/types";

const N = Number(process.argv[2] ?? 40), RACE_ID = process.argv[3] ?? "human";
const UP: Record<string, string> = { knife: "glassKnife", blade: "steelBlade", hammer: "warHammer", pipeRifle: "longRifle", boneStaff: "oldStaff", pistol: "tunedPistol" };

/** Герой нужного уровня в снаряжении, которое к этому уровню реально купить. */
export function makeHero(classId: string, level: number, raceId = RACE_ID): GameState {
  const c = CLASS[classId], stats = baseStats(raceId, classId);
  const start = c.items.map(([id]) => id).find((id) => ITEM[id]?.weapon) ?? null;
  // два очка за уровень идут в характеристику оружия, одно в стойкость: так вкладывается осторожный игрок
  const main: StatId = (start && ITEM[start].weapon?.stat) || (Object.entries(c.stats) as [StatId, number][]).sort((a, b) => b[1] - a[1])[0][0];
  for (let l = 1; l < level; l++) { stats[main] += 2; stats.endurance += 1; }
  const equip = { weapon: start && level >= 5 ? UP[start] ?? start : start, body: level >= 5 ? "plate" : "coat", head: level >= 6 ? "crestHelm" : level >= 3 ? "mask" : null, trinket: null };
  const s = { v: 1, id: "sim", name: "Сим", raceId, classId, level, stats, equip, tune: level >= 7 ? 1 : 0, inv: [], hp: 1, en: 1, look: { skin: 0, hair: 0, hairColor: 0, face: 0, broad: false, dye: 0 }, flags: {}, rep: {} } as unknown as GameState;
  const d = derive(s); s.hp = d.maxHp; s.en = d.maxEn;
  return s;
}

export const ENCOUNTERS: { name: string; hero: number; foes: [string, number][]; boss?: boolean }[] = [
  { name: "пёс", hero: 1, foes: [["hound", 1]] },
  { name: "2 пса", hero: 1, foes: [["hound", 1], ["hound", 1]] },
  { name: "мародёр", hero: 1, foes: [["marauder", 1]] },
  { name: "дрон+пёс", hero: 2, foes: [["drone", 2], ["hound", 2]] },
  { name: "ползун+пёс", hero: 2, foes: [["crawler", 2], ["hound", 2]] },
  { name: "слизень+полз", hero: 3, foes: [["slug", 3], ["crawler", 3]] },
  { name: "автомат", hero: 4, foes: [["automaton", 4]] },
  { name: "руины-1", hero: 4, foes: [["drone", 4], ["crawler", 4], ["hound", 4]] },
  { name: "руины-3", hero: 6, foes: [["guardian", 6], ["wraith", 6], ["drone", 6]] },
  { name: "привратник", hero: 8, foes: [["gatekeeper", 8]], boss: true },
  { name: "руины-6", hero: 9, foes: [["guardian", 9], ["automaton", 9], ["wraith", 9]] },
  { name: "руины-6×4", hero: 9, foes: [["guardian", 9], ["automaton", 9], ["wraith", 9], ["guardian", 9]] },
  { name: "руины-9", hero: 12, foes: [["guardian", 12], ["automaton", 12], ["wraith", 12], ["drone", 12]] },
];

const heals = (a: Ability) => !!a.effects?.some((e) => e.kind === "heal");

async function pump(b: Battle, p: Promise<unknown> | void) {
  let done = false;
  Promise.resolve(p).then(() => { done = true; }, () => { done = true; });
  for (let i = 0; i < 4000; i++) { b.update(400); await new Promise<void>((r) => setImmediate(r)); if (done && (b.phase === "hero" || b.phase === "won" || b.phase === "lost" || b.phase === "fled")) return; }
}

export async function fight(classId: string, e: (typeof ENCOUNTERS)[number], raceId = RACE_ID) {
  const s = makeHero(classId, e.hero, raceId);
  let vials = e.hero >= 3 ? 3 : 2, result = "";
  const b = new Battle(s, { foes: e.foes.map(([id, level]) => ({ id, level })), theme: "waste", boss: !!e.boss, canFlee: false, weather: "clear", mult: 1 } as never, { changed() {}, sfx() {}, shake() {}, spend() {}, over(r) { result = r; } });
  await pump(b);
  for (let turn = 0; turn < 60 && !result; turn++) {
    for (let step = 0; step < 14 && b.phase === "hero" && !result; step++) {
      const h = b.hero, foes = b.units.filter((u) => !u.hero && !u.dead), known = b.skills.filter((k) => !k.locked).map((k) => k.a);
      if (!foes.length) break;
      if (h.hp < h.max * 0.4) {
        const heal = known.find((a) => heals(a) && b.canPay(a));
        if (heal) { b.choose(heal.id); await pump(b); continue; }
        if (vials > 0 && h.ap >= 2) { vials--; b.chooseItem("redVial"); await pump(b); continue; }
      }
      let best: { score: number; go: () => Promise<unknown> | void } | null = null;
      const offer = (score: number, go: () => Promise<unknown> | void) => { if (!best || score > best.score) best = { score, go }; };
      for (const a of known) {
        if (!b.canPay(a) || heals(a)) continue;
        if (a.target === "around") { const near = foes.filter((t) => dist(h, t) === 1); if (near.length) offer(near.reduce((v, t) => v + b.estimate(a, t), 0) / a.ap, () => b.choose(a.id)); continue; }
        if (a.target === "self") continue;
        for (const t of foes) {
          if (a.target === "cell") { if (!a.dash && dist(h, t) <= b.rangeOf(a)) offer((h.mind * a.power + 8) / a.ap, () => { b.choose(a.id); return b.act(t.x, t.y); }); continue; }
          // approach ищет только клетки, куда надо идти: цель в дальности проверяется отдельно
          const path = dist(h, t) <= b.rangeOf(a) ? [] : b.approach(a, t);
          if (!path || path.length + a.ap > h.ap) continue;
          const dmg = b.estimate(a, t), hit = Math.min(100, b.chance(h, t, a.accuracy ?? 0)) / 100;
          const extra = a.effects?.some((x) => x.kind === "stun") ? t.dmg * 0.8 : a.effects?.some((x) => x.kind === "mark") && t.mark === 0 && t.hp > dmg * 3 ? t.hp * 0.12 : 0;
          offer(((dmg + (dmg >= t.hp ? 6 : 0)) * hit + extra) / (a.ap + path.length * 0.6), () => { b.choose(a.id); return b.act(t.x, t.y); });
        }
      }
      const pickd = best as { score: number; go: () => Promise<unknown> | void } | null;
      if (pickd) { await pump(b, pickd.go()); continue; }
      // бить нечем: подойти или встать в оборону
      const guard = known.find((a) => a.effects?.some((x) => x.kind === "guard") && b.canPay(a));
      const near = [...foes].sort((p, q) => dist(h, p) - dist(h, q))[0] as Unit, strike = known.find((a) => a.id === "strike")!;
      if (h.range <= 2 && dist(h, near) > h.range && h.ap > 0) {
        // approach знает только клетки, достижимые в этот ход; к далёкой цели идём по кратчайшему пути
        let path = b.approach(strike, near);
        if (!path || !path.length) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const tx = near.x + dx, ty = near.y + dy; if (tx < 0 || ty < 0 || tx >= BW || ty >= BH || b.at(tx, ty)) continue; const q = b.route(h, tx, ty, 99); if (q.length && (!path || !path.length || q.length < path.length)) path = q; }
        if (path && path.length) { const [x, y] = path[Math.min(h.ap, path.length) - 1]; await pump(b, b.act(x, y)); if (guard && b.canPay(guard) && b.phase === "hero") { b.choose(guard.id); await pump(b); } break; } }
      if (guard && foes.some((t) => dist(h, t) <= 2)) { b.choose(guard.id); await pump(b); }
      break;
    }
    if (result) break;
    if (b.phase === "hero") await pump(b, b.endTurn());
    else await pump(b);
  }
  return { won: result === "won", stalled: !result, hp: b.hero.hp / b.hero.max, rounds: b.round, crowns: b.reward?.crowns ?? 0 };
}

async function main() {
  console.log(`раса: ${RACE_ID}, боёв на клетку: ${N}. В клетке: доля побед / остаток здоровья при победе, %`);
  console.log("класс".padEnd(12) + ENCOUNTERS.map((e) => e.name.slice(0, 9).padStart(10)).join("") + "   среднее");
  const cols = ENCOUNTERS.map(() => 0), gold = ENCOUNTERS.map(() => 0), wins = ENCOUNTERS.map(() => 0); let stalls = 0;
  for (const c of CLASSES) {
    let row = c.id.padEnd(12), sum = 0;
    for (const [i, e] of ENCOUNTERS.entries()) {
      let w = 0, hp = 0;
      for (let k = 0; k < N; k++) { const r = await fight(c.id, e); if (r.stalled) stalls++; if (r.won) { w++; hp += r.hp; gold[i] += r.crowns; wins[i]++; } }
      row += `${Math.round((w / N) * 100)}/${w ? Math.round((hp / w) * 100) : 0}`.padStart(10); sum += w / N; cols[i] += w / N;
    }
    console.log(row + String(Math.round((sum / ENCOUNTERS.length) * 100)).padStart(9));
  }
  console.log(`боёв, не закончившихся за 60 ходов: ${stalls}`);
  console.log("крон за бой".padEnd(12) + gold.map((v, i) => String(wins[i] ? Math.round(v / wins[i]) : 0).padStart(10)).join(""));
  console.log("встреча".padEnd(12) + cols.map((v) => String(Math.round((v / CLASSES.length) * 100)).padStart(10)).join(""));
}
if (process.argv[1]?.includes("balance-sim")) void main();
