import { clamp, derive, foeAt, heroLook, pick, soak } from "../core/formulas";
import { ABILITY, CLASS } from "../data/classes";
import { FOE } from "../data/foes";
import { ITEM } from "../data/items";
import type { Ability, Foe, GameState, Look, WeaponLook } from "../types";

export const BW = 10, BH = 6;
export type Unit = {
  id: number; hero: boolean; foe: Foe | null; name: string; level: number; look: Look | null; weapon: WeaponLook;
  x: number; y: number; hp: number; max: number; en: number; maxEn: number; ap: number; maxAp: number;
  dmg: number; mind: number; def: number; acc: number; eva: number; crit: number; range: number; speed: number;
  guard: number; stun: number; mark: number; markBonus: number; burn: number; burnDmg: number; cool: number; summoned: boolean; dead: boolean;
  /* только для отрисовки */
  ox: number; oy: number; face: 1 | -1; flash: number; alpha: number; swing: number; walk: boolean;
};
export type Field = { kind: "fire" | "acid"; turns: number; dmg: number };
export type Threat = { unit: Unit; cells: number[]; dmg: number; name: string };
export type Float = { x: number; y: number; text: string; color: string; t: number };
export type Shot = { x0: number; y0: number; x1: number; y1: number; k: number; color: string; arc: boolean };
export type Boom = { x: number; y: number; t: number; color: string; r: number };
export type Reward = { xp: number; crowns: number; score: number; items: [string, number][]; flawless: boolean; quick: boolean };
export type BattleSetup = { foes: { id: string; level: number }[]; theme: "town" | "waste" | "mine" | "ruins"; boss: boolean; canFlee: boolean; weather: string; mult: number };
type Hooks = { changed(): void; sfx(n: string): void; over(r: "won" | "lost" | "fled", b: Battle): void; shake(n: number): void; spend(id: string): void };

export const idx = (x: number, y: number) => y * BW + x;
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < BW && y < BH;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

export class Battle {
  units: Unit[] = [];
  hero: Unit;
  block = new Uint8Array(BW * BH);
  covers: { x: number; y: number; s: number }[] = [];
  fields = new Map<number, Field>();
  threats: Threat[] = [];
  floats: Float[] = [];
  shots: Shot[] = [];
  booms: Boom[] = [];
  lines: string[] = [];
  round = 1;
  phase: "hero" | "busy" | "foes" | "won" | "lost" | "fled" = "busy";
  ability = "strike";
  item: string | null = null;
  cursor = { x: 3, y: 3 };
  hurt = false;
  reward: Reward | null = null;
  time = 0;
  private waits: { left: number; total: number; step?: (k: number) => void; done: () => void }[] = [];
  private nextId = 1;

  constructor(readonly s: GameState, readonly setup: BattleSetup, private hook: Hooks) {
    const d = derive(s), look = heroLook(s), w = s.equip.weapon ? ITEM[s.equip.weapon]?.weapon : null;
    this.hero = this.unit({ hero: true, name: s.name, level: s.level, look, weapon: w?.look ?? "none", x: 1, y: 2 + Math.floor(Math.random() * 2), hp: s.hp, max: d.maxHp, en: s.en, maxEn: d.maxEn, ap: d.ap, maxAp: d.ap, dmg: d.dmg, mind: d.mind, def: d.def, acc: d.acc, eva: d.eva, crit: d.crit, range: d.range });
    this.units.push(this.hero);
    const spots = [[8, 2], [7, 4], [8, 0], [6, 1], [8, 5]];
    if (setup.foes.length === 1) spots[0] = [7, 3];
    setup.foes.forEach((f, i) => this.spawn(f.id, f.level, spots[i][0], spots[i][1]));
    // укрытия ставятся так, чтобы путь к противникам всегда оставался
    for (let guard = 0; this.covers.length < 6 && guard < 80; guard++) {
      const x = 2 + Math.floor(Math.random() * 6), y = Math.floor(Math.random() * BH);
      if (this.block[idx(x, y)] || this.at(x, y) || this.covers.some((c) => Math.abs(c.x - x) + Math.abs(c.y - y) < 2)) continue;
      this.block[idx(x, y)] = 1;
      const reach = this.flood(this.hero.x, this.hero.y, 99, true);
      if (this.units.some((u) => !u.hero && !DIRS.some(([a, b]) => reach.has(idx(u.x + a, u.y + b)) && inside(u.x + a, u.y + b)))) { this.block[idx(x, y)] = 0; continue; }
      this.covers.push({ x, y, s: Math.floor(Math.random() * 3) });
    }
    this.cursor = { x: this.hero.x, y: this.hero.y };
    this.say(setup.boss ? `Путь закрывает ${this.units[1].name}.` : `Противников: ${setup.foes.length}. Ваш ход.`);
    void this.sleep(650).then(() => { this.phase = "hero"; this.hook.changed(); });
  }

  private unit(o: Partial<Unit>): Unit {
    return { id: this.nextId++, hero: false, foe: null, name: "", level: 1, look: null, weapon: "none", x: 0, y: 0, hp: 1, max: 1, en: 0, maxEn: 0, ap: 0, maxAp: 0, dmg: 1, mind: 1, def: 0, acc: 80, eva: 0, crit: 6, range: 1, speed: 2, guard: 0, stun: 0, mark: 0, markBonus: 0, burn: 0, burnDmg: 0, cool: 0, summoned: false, dead: false, ox: 0, oy: 0, face: 1, flash: 0, alpha: 1, swing: 0, walk: false, ...o };
  }
  private spawn(id: string, level: number, x: number, y: number) {
    const f = FOE[id], q = foeAt(f, level);
    const u = this.unit({ foe: f, name: f.name, level, x, y, hp: q.hp, max: q.hp, dmg: q.dmg, mind: q.dmg, def: q.def, acc: q.acc, eva: q.eva, range: f.range, speed: f.speed, face: -1 });
    this.units.push(u);
    return u;
  }

  /* ---------- время и сообщения ---------- */
  sleep(ms: number, step?: (k: number) => void) { return new Promise<void>((done) => this.waits.push({ left: ms, total: ms, step, done })); }
  update(ms: number) {
    this.time += ms;
    for (const w of [...this.waits]) { w.left -= ms; w.step?.(clamp(1 - w.left / w.total, 0, 1)); if (w.left <= 0) { this.waits.splice(this.waits.indexOf(w), 1); w.done(); } }
    for (const f of this.floats) f.t += ms; this.floats = this.floats.filter((f) => f.t < 1100);
    for (const b of this.booms) b.t += ms; this.booms = this.booms.filter((b) => b.t < 420);
    for (const u of this.units) u.flash = Math.max(0, u.flash - ms);
  }
  say(t: string) { this.lines = [...this.lines.slice(-5), t]; this.hook.changed(); }
  private pop(u: { x: number; y: number }, text: string, color: string) { this.floats.push({ x: u.x, y: u.y - this.floats.filter((f) => f.x === u.x && f.t < 250).length * 0.35, text, color, t: 0 }); }

  /* ---------- запросы ---------- */
  at(x: number, y: number) { return this.units.find((u) => !u.dead && u.x === x && u.y === y) ?? null; }
  get foes() { return this.units.filter((u) => !u.hero && !u.dead); }
  get skills(): { a: Ability; locked: number }[] {
    const c = CLASS[this.s.classId];
    return [{ a: ABILITY.strike, locked: 0 }, ...(c?.abilities ?? []).map((q) => ({ a: ABILITY[q.id], locked: q.level > this.s.level ? q.level : 0 })).filter((q) => q.a)];
  }
  rangeOf(a: Ability) { return a.range === "weapon" ? this.hero.range : a.range; }
  flood(x: number, y: number, max: number, ignoreUnits = false) {
    const cost = new Map<number, number>([[idx(x, y), 0]]), q: [number, number][] = [[x, y]];
    while (q.length) { const [cx, cy] = q.shift()!, c = cost.get(idx(cx, cy))!; if (c >= max) continue; for (const [a, b] of DIRS) { const nx = cx + a, ny = cy + b, k = idx(nx, ny); if (!inside(nx, ny) || cost.has(k) || this.block[k] || (!ignoreUnits && this.at(nx, ny))) continue; cost.set(k, c + 1); q.push([nx, ny]); } }
    return cost;
  }
  route(from: { x: number; y: number }, tx: number, ty: number, max = 99): [number, number][] {
    const cost = this.flood(from.x, from.y, max), end = cost.get(idx(tx, ty));
    if (end === undefined) return [];
    const out: [number, number][] = []; let x = tx, y = ty, c = end;
    while (c > 0) { out.unshift([x, y]); const p = DIRS.find(([a, b]) => inside(x - a, y - b) && cost.get(idx(x - a, y - b)) === c - 1)!; x -= p[0]; y -= p[1]; c--; }
    return out;
  }
  /** Есть ли препятствие на линии выстрела. */
  covered(a: { x: number; y: number }, b: { x: number; y: number }) {
    const n = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    for (let i = 1; i < n; i++) if (this.block[idx(Math.round(a.x + ((b.x - a.x) * i) / n), Math.round(a.y + ((b.y - a.y) * i) / n))]) return true;
    return false;
  }
  chance(a: Unit, t: Unit, bonus = 0) {
    const d = dist(a, t), far = d > 1;
    return clamp(Math.round(a.acc + bonus - t.eva - (far && this.covered(a, t) ? 33 : 0) - (far && this.setup.weather === "storm" ? 10 : 0) - Math.max(0, d - 4) * 3), 10, 98);
  }
  /** Путь до ближайшей клетки, с которой цель попадает в дальность приёма. */
  approach(a: Ability, t: Unit): [number, number][] | null {
    const h = this.hero, left = h.ap - a.ap, range = this.rangeOf(a); if (a.target !== "foe" || left < 1) return null;
    let best: { x: number; y: number } | null = null, top = 1e9;
    for (const [k, c] of this.flood(h.x, h.y, left)) {
      const q = { x: k % BW, y: Math.floor(k / BW) }, d = dist(q, t); if (!c || d > range) continue;
      const v = c + (d > 1 && this.covered(q, t) ? 1.5 : 0) + (this.fields.has(k) ? 3 : 0) + (this.threats.some((z) => z.cells.includes(k)) ? 3 : 0); if (v < top) { top = v; best = q; }
    }
    return best ? this.route(h, best.x, best.y, left) : null;
  }
  canPay(a: Ability) { return this.hero.ap >= a.ap && this.hero.en >= a.en; }
  estimate(a: Ability, t: Unit) { return Math.max(1, Math.round((a.scale === "mind" ? this.hero.mind : this.hero.dmg) * a.power * (1 - soak(t.def * (1 - (a.pierce ?? 0)))) * (t.mark > 0 ? 1 + t.markBonus : 1))); }

  /* ---------- урон ---------- */
  private hit(from: Unit | null, t: Unit, raw: number, o: { pierce?: number; crit?: boolean; color?: string } = {}) {
    if (t.dead) return;
    let v = raw * (0.9 + Math.random() * 0.2) * (o.crit ? 1.6 : 1);
    if (t.mark > 0) v *= 1 + t.markBonus;
    if (t.guard > 0) v *= 1 - t.guard;
    v = Math.max(1, Math.round(v * (1 - soak(t.def * (1 - (o.pierce ?? 0))))));
    t.hp = Math.max(0, t.hp - v); t.flash = 170;
    // отдача: цель отлетает на пару пикселей от атакующего и возвращается
    if (!t.hero && from && t.hp > 0) { const dx = Math.sign(t.x - from.x) * 4, dy = Math.sign(t.y - from.y) * 2; void this.sleep(150, (k) => { t.ox = dx * (1 - k); t.oy = dy * (1 - k); }); }
    if (t.hero) { this.hurt = true; this.hook.shake(o.crit ? 5 : 3); }
    this.pop(t, (o.crit ? "!" : "") + v, o.color ?? (t.hero ? "#ff6a52" : o.crit ? "#ffd75e" : "#fff2cc"));
    this.hook.sfx(t.hero ? "hurt" : o.crit ? "crit" : "hit");
    if (t.hp <= 0) this.kill(t, from);
    this.hook.changed();
  }
  private kill(t: Unit, _from: Unit | null) {
    t.dead = true; this.threats = this.threats.filter((q) => q.unit !== t);
    this.say(t.hero ? "Вы падаете." : `${t.name}: повержен.`); this.hook.sfx("die");
    // падение: тело заваливается и проваливается в клетку
    const fall = t.foe ? 0 : 6; void this.sleep(460, (k) => { t.alpha = 1 - Math.max(0, k - 0.3) / 0.7; t.oy = k * (fall + 8); t.ox = (t.face * 6 * k) * (t.hero ? 0 : 1); });
  }
  private async lunge(a: Unit, t: { x: number; y: number }, far: boolean, color = "#ffd75e", arc = false) {
    a.face = t.x === a.x ? a.face : t.x > a.x ? 1 : -1;
    if (!far) { const dx = Math.sign(t.x - a.x) * 13, dy = Math.sign(t.y - a.y) * 9; await this.sleep(150, (k) => { a.swing = k; const q = Math.sin(k * Math.PI * 0.5); a.ox = dx * q; a.oy = dy * q; }); void this.sleep(130, (k) => { a.ox = dx * (1 - k); a.oy = dy * (1 - k); a.swing = 1 - k; }); return; }
    this.hook.sfx(arc ? "throw" : "shot"); a.swing = 1;
    const s: Shot = { x0: a.x, y0: a.y, x1: t.x, y1: t.y, k: 0, color, arc }; this.shots.push(s);
    await this.sleep(arc ? 320 : 90 + dist(a, t) * 26, (k) => { s.k = k; a.ox = -a.face * 3 * (1 - k); });
    this.shots.splice(this.shots.indexOf(s), 1); a.swing = 0; a.ox = 0;
  }
  private async walk(u: Unit, path: [number, number][]) {
    u.walk = true;
    for (const [x, y] of path) {
      const dx = x - u.x, dy = y - u.y; if (dx) u.face = dx > 0 ? 1 : -1;
      u.x = x; u.y = y; u.ox = -dx * 32; u.oy = -dy * 32;
      if (u.hero) this.hook.sfx("step");
      await this.sleep(u.hero ? 105 : 125, (k) => { u.ox = -dx * 32 * (1 - k); u.oy = -dy * 32 * (1 - k); });
      const f = this.fields.get(idx(x, y));
      if (f && !u.foe?.floats) { this.scorch(u, f); if (u.dead) break; }
    }
    u.walk = false; u.ox = u.oy = 0;
  }
  private scorch(u: Unit, f: Field) { this.hit(null, u, f.dmg, { pierce: 1, color: f.kind === "fire" ? "#ff9a3a" : "#a8e05a" }); if (f.kind === "fire") { u.burn = 2; u.burnDmg = Math.max(2, Math.round(f.dmg * 0.6)); } }

  /* ---------- ход героя ---------- */
  choose(id: string) {
    if (this.phase !== "hero") return;
    const q = this.skills.find((k) => k.a.id === id);
    if (!q) return;
    if (q.locked) return this.say(`«${q.a.name}» откроется на ${q.locked} уровне.`);
    this.item = null;
    if (q.a.target === "self" || q.a.target === "around") { void this.cast(q.a, this.hero.x, this.hero.y); return; }
    this.ability = id; this.hook.sfx("tick"); this.hook.changed();
  }
  chooseItem(id: string) {
    if (this.phase !== "hero") return;
    const it = ITEM[id];
    if (!it?.use) return;
    if (it.use.throw) { this.item = this.item === id ? null : id; this.hook.changed(); return; }
    if (this.hero.ap < 2) return this.say("Нужно 2 очка действий.");
    this.hero.ap -= 2; this.hook.spend(id);
    if (it.use.hp) { const v = Math.min(it.use.hp, this.hero.max - this.hero.hp); this.hero.hp += v; this.pop(this.hero, "+" + v, "#8fe08a"); }
    if (it.use.en) { const v = Math.min(it.use.en, this.hero.maxEn - this.hero.en); this.hero.en += v; this.pop(this.hero, "+" + v, "#7ab8ff"); }
    if (it.use.cure) this.hero.burn = 0;
    this.hook.sfx("heal"); this.say(`${it.name}: использовано.`);
  }
  cycle(step: number) {
    const f = this.foes; if (!f.length) return;
    const i = f.findIndex((u) => u.x === this.cursor.x && u.y === this.cursor.y), n = f[(i + step + f.length) % f.length];
    this.cursor = { x: n.x, y: n.y }; this.hook.sfx("tick"); this.hook.changed();
  }
  /** Нажатие по клетке: атака выбранным приёмом, бросок, рывок или шаг. */
  async act(x: number, y: number) {
    if (this.phase !== "hero" || !inside(x, y)) return;
    this.cursor = { x, y };
    if (this.item) return this.toss(this.item, x, y);
    const a = ABILITY[this.ability], t = this.at(x, y);
    if (a.target === "cell") return this.cast(a, x, y);
    if (t && !t.hero) return this.cast(a, x, y);
    if (t?.hero) return;
    const path = this.route(this.hero, x, y, this.hero.ap);
    if (!path.length) return this.say(this.block[idx(x, y)] ? "Клетка занята укрытием." : "Не хватает очков действий, чтобы дойти.");
    this.phase = "busy"; this.hero.ap -= path.length; this.hook.changed();
    await this.walk(this.hero, path);
    this.settle();
  }
  private async toss(id: string, x: number, y: number) {
    const th = ITEM[id].use!.throw!;
    if (this.hero.ap < 2) return this.say("Нужно 2 очка действий.");
    if (dist(this.hero, { x, y }) > 4) return this.say("Слишком далеко: бросок до 4 клеток.");
    this.phase = "busy"; this.hero.ap -= 2; this.item = null; this.hook.spend(id);
    await this.lunge(this.hero, { x, y }, true, th.fire ? "#ff9a3a" : "#b9bcc4", true);
    this.blast(x, y, th.dmg + this.hero.level * 2, th.fire ?? 0, this.hero);
    await this.sleep(260); this.settle();
  }
  private blast(x: number, y: number, dmg: number, fire: number, from: Unit) {
    this.hook.sfx("boom"); this.hook.shake(4); this.booms.push({ x, y, t: 0, color: fire ? "#ff9a3a" : "#ffe08a", r: 1 });
    for (const [a, b] of [[0, 0], ...DIRS]) {
      const cx = x + a, cy = y + b; if (!inside(cx, cy)) continue;
      const u = this.at(cx, cy); if (u) this.hit(from, u, dmg * (a || b ? 0.75 : 1), { pierce: 0.4 });
      if (fire && !this.block[idx(cx, cy)]) this.fields.set(idx(cx, cy), { kind: "fire", turns: this.setup.weather === "rain" ? 1 : fire, dmg: 4 + this.hero.level });
    }
  }
  private async cast(a: Ability, x: number, y: number): Promise<void> {
    const h = this.hero;
    if (h.ap < a.ap) return this.say(`«${a.name}»: нужно очков действий: ${a.ap}.`);
    if (h.en < a.en) return this.say(`«${a.name}»: нужно энергии: ${a.en}.`);
    const d = dist(h, { x, y }), range = this.rangeOf(a), target = this.at(x, y);
    if (a.target === "foe") { if (!target || target.hero) return this.say("Здесь некого бить."); if (d > range) {
        const path = this.approach(a, target); if (!path?.length) return this.say(`Слишком далеко. Дальность приёма: ${range}.`);
        this.phase = "busy"; h.ap -= path.length; this.hook.changed(); await this.walk(h, path); if (h.dead) return this.settle(); this.phase = "hero"; return this.cast(a, target.x, target.y);
      } }
    if (a.target === "cell" && (d > range || d === 0)) return this.say(`Дальность приёма: ${range}.`);
    if (a.dash && (this.block[idx(x, y)] || target)) return this.say("Клетка занята.");
    this.phase = "busy"; h.ap -= a.ap; h.en -= a.en; this.hook.changed();
    if (a.dash) {
      const dx = x - h.x, dy = y - h.y; h.x = x; h.y = y; if (dx) h.face = dx > 0 ? 1 : -1; this.hook.sfx("dash");
      await this.sleep(190, (k) => { h.ox = -dx * 32 * (1 - k); h.oy = -dy * 32 * (1 - k); });
      const f = this.fields.get(idx(x, y)); if (f) this.scorch(h, f);
    } else if (a.target === "self") {
      for (const e of a.effects ?? []) {
        if (e.kind === "guard") { h.guard = e.bonus; this.pop(h, "оборона", "#9fc8ff"); this.hook.sfx("guard"); }
        if (e.kind === "heal") { const v = Math.min(h.max - h.hp, Math.round(e.base + derive(this.s).stats[e.stat] * e.mult)); h.hp += v; this.pop(h, "+" + v, "#8fe08a"); this.hook.sfx("heal"); }
      }
      this.say(`${a.name}.`); await this.sleep(200);
    } else if (a.target === "around") {
      await this.sleep(200, (k) => { h.swing = k; h.ox = Math.sin(k * 12) * 3; }); h.ox = 0; h.swing = 0; this.booms.push({ x: h.x, y: h.y, t: 0, color: "#fff2cc", r: 1.2 });
      for (const u of this.foes) if (Math.max(Math.abs(u.x - h.x), Math.abs(u.y - h.y)) <= 1) this.strike(a, u);
      await this.sleep(220);
    } else if (a.target === "cell") {
      await this.lunge(h, { x, y }, true, "#ff9a3a", true);
      const f = a.effects?.find((e) => e.kind === "fire"); this.blast(x, y, h.mind * a.power, f?.kind === "fire" ? f.turns : 0, h); await this.sleep(240);
    } else if (target) {
      await this.lunge(h, target, d > 1, a.scale === "mind" ? "#7dffe0" : "#ffd75e"); this.strike(a, target); await this.sleep(230);
    }
    if (this.foes.length && !this.canPay(ABILITY[this.ability])) this.ability = "strike";
    this.settle();
  }
  private strike(a: Ability, t: Unit) {
    const h = this.hero;
    if (Math.random() * 100 > this.chance(h, t, a.accuracy ?? 0)) { this.pop(t, "мимо", "#a3a2ab"); this.hook.sfx("miss"); this.say(`${a.name}: мимо.`); return; }
    if (a.power > 0) this.hit(h, t, (a.scale === "mind" ? h.mind : h.dmg) * a.power, { pierce: a.pierce, crit: Math.random() * 100 < h.crit });
    for (const e of a.effects ?? []) {
      if (t.dead) break;
      if (e.kind === "stun" && Math.random() < (t.foe?.boss ? e.chance * 0.5 : e.chance)) { t.stun = e.turns; this.threats = this.threats.filter((q) => q.unit !== t); this.pop(t, "оглушён", "#c9a0ff"); }
      if (e.kind === "mark") { t.mark = e.turns; t.markBonus = e.bonus; this.pop(t, "метка", "#ffb14a"); this.hook.sfx("mark"); }
      if (e.kind === "burn") { t.burn = e.turns; t.burnDmg = e.dmg; }
      if (e.kind === "push") this.push(t, Math.sign(t.x - h.x), Math.sign(t.y - h.y), e.cells);
    }
  }
  private push(t: Unit, dx: number, dy: number, n: number) {
    let moved = 0;
    while (moved < n) { const x = t.x + dx, y = t.y + dy, u = inside(x, y) ? this.at(x, y) : null; if (!inside(x, y) || this.block[idx(x, y)] || u) { this.hit(this.hero, t, this.hero.dmg * 0.7, { pierce: 0.5 }); if (u) this.hit(this.hero, u, this.hero.dmg * 0.4); break; } t.x = x; t.y = y; moved++; }
    if (moved) { void this.sleep(160, (k) => { t.ox = -dx * 32 * moved * (1 - k); t.oy = -dy * 32 * moved * (1 - k); }); const f = this.fields.get(idx(t.x, t.y)); if (f && !t.dead) this.scorch(t, f); }
  }
  private settle() {
    if (this.hero.dead) return this.finish("lost");
    if (!this.foes.length) return this.finish("won");
    this.phase = "hero"; this.hook.changed();
    if (this.hero.ap <= 0) void this.endTurn();
  }
  async flee() {
    if (this.phase !== "hero") return;
    if (!this.setup.canFlee) return this.say("Отступить нельзя.");
    if (this.hero.ap < 3) return this.say("Для отступления нужно 3 очка действий.");
    this.phase = "busy"; this.hero.ap = 0;
    if (Math.random() * 100 < 45 + this.hero.eva * 2) { this.say("Вы уходите."); this.hook.sfx("dash"); await this.sleep(300, (k) => { this.hero.ox = -80 * k; this.hero.alpha = 1 - k; }); this.finish("fled"); }
    else { this.say("Уйти не вышло."); await this.sleep(250); this.phase = "hero"; void this.endTurn(); }
  }

  /* ---------- ход противников ---------- */
  async endTurn() {
    if (this.phase !== "hero") return;
    this.phase = "foes"; this.item = null; this.hook.changed(); await this.sleep(160);
    for (const u of [...this.foes]) {
      if (this.hero.dead) break;
      if (u.dead) continue;
      if (u.burn > 0) { u.burn--; this.hit(null, u, u.burnDmg, { pierce: 1, color: "#ff9a3a" }); await this.sleep(150); if (u.dead) continue; }
      const f = this.fields.get(idx(u.x, u.y)); if (f && !u.foe?.floats) { this.scorch(u, f); await this.sleep(150); if (u.dead) continue; }
      await this.think(u); await this.sleep(150);
      if (u.mark > 0) u.mark--;
      if (u.cool > 0) u.cool--;
    }
    if (this.hero.dead) { await this.sleep(500); return this.finish("lost"); }
    if (!this.foes.length) return this.finish("won");
    for (const [k, f] of [...this.fields]) if (--f.turns <= 0) this.fields.delete(k);
    this.round++; const h = this.hero; h.guard = 0; h.ap = h.maxAp; h.en = Math.min(h.maxEn, h.en + 2);
    if (h.burn > 0) { h.burn--; this.hit(null, h, h.burnDmg, { pierce: 1, color: "#ff9a3a" }); }
    const f = this.fields.get(idx(h.x, h.y)); if (f && !h.dead) this.scorch(h, f);
    if (h.dead) { await this.sleep(500); return this.finish("lost"); }
    this.phase = "hero"; this.hook.sfx("turn"); this.hook.changed();
  }
  private async think(u: Unit) {
    const h = this.hero, f = u.foe!;
    if (u.stun > 0) { u.stun--; this.pop(u, "пропуск", "#c9a0ff"); return; }
    const th = this.threats.find((q) => q.unit === u);
    if (th) {
      this.threats = this.threats.filter((q) => q !== th); this.hook.sfx("boom"); this.hook.shake(5);
      for (const c of th.cells) this.booms.push({ x: c % BW, y: Math.floor(c / BW), t: 0, color: "#ff5140", r: 0.7 });
      await this.sleep(160);
      if (th.cells.includes(idx(h.x, h.y))) { this.say(`${u.name}: ${th.name}.`); this.hit(u, h, th.dmg); } else this.say(`${u.name} бьёт в пустоту.`);
      return;
    }
    if (f.skill === "summon" && !u.summoned && u.hp < u.max * 0.55) {
      u.summoned = true; const free = [...this.flood(u.x, u.y, 4).keys()].filter((k) => k !== idx(u.x, u.y)); this.say(`${u.name} поднимает стражу.`); this.hook.sfx("boom");
      for (let i = 0; i < (u.level >= 12 ? 2 : 1) && free.length; i++) { const k = free.splice(Math.floor(Math.random() * free.length), 1)[0], g = this.spawn("guardian", Math.max(1, u.level - 4), k % BW, Math.floor(k / BW)); g.alpha = 0; void this.sleep(400, (q) => { g.alpha = q; }); }
      await this.sleep(420); return;
    }
    if (f.skill === "pounce" && u.cool === 0 && dist(u, h) > 1 && dist(u, h) <= 4) {
      const land = DIRS.map(([a, b]) => ({ x: h.x + a, y: h.y + b })).filter((c) => inside(c.x, c.y) && !this.block[idx(c.x, c.y)] && !this.at(c.x, c.y)).sort((a, b) => dist(a, u) - dist(b, u))[0];
      if (land) { const dx = land.x - u.x, dy = land.y - u.y; u.x = land.x; u.y = land.y; u.face = dx > 0 ? 1 : -1; u.cool = 3; this.hook.sfx("dash"); await this.sleep(240, (k) => { u.ox = -dx * 32 * (1 - k); u.oy = -dy * 32 * (1 - k) - Math.sin(k * Math.PI) * 16; }); await this.foeHit(u, 1.15); return; }
    }
    // перемещение
    const reach = this.flood(u.x, u.y, u.speed), cells = [...reach.keys()].map((k) => ({ x: k % BW, y: Math.floor(k / BW), k }));
    const danger = (k: number) => (this.fields.has(k) && !f.floats ? 6 : 0);
    let best = { x: u.x, y: u.y, k: idx(u.x, u.y) }, top = -1e9;
    const far = f.ai === "shooter" ? null : this.flood(h.x, h.y, 99, true);
    for (const c of cells) {
      const d = dist(c, h); let v = -danger(c.k);
      if (f.ai === "shooter") v += (d <= u.range ? 10 : -d * 2) - Math.abs(d - Math.min(u.range, 3)) * 1.5 + (d > 1 && this.covered(h, c) ? 2 : 0) - (d <= u.range && this.covered(c, h) ? 1 : 0) - (reach.get(c.k) ?? 0) * 0.1;
      else v += (d <= u.range ? 12 : 0) - (far?.get(c.k) ?? 40) - (reach.get(c.k) ?? 0) * 0.05;
      if (v > top) { top = v; best = c; }
    }
    if (best.x !== u.x || best.y !== u.y) await this.walk(u, this.route(u, best.x, best.y, u.speed));
    if (u.dead) return;
    const d = dist(u, h), near = Math.max(Math.abs(u.x - h.x), Math.abs(u.y - h.y)) <= 1;
    if ((f.skill === "slam" || f.skill === "summon") && near && u.cool === 0) {
      const cs: number[] = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && inside(u.x + i, u.y + j)) cs.push(idx(u.x + i, u.y + j));
      u.cool = 3; this.threats.push({ unit: u, cells: cs, dmg: u.dmg * 1.6, name: "удар по площади" }); this.say(`${u.name} замахивается. Отойдите с красных клеток.`); this.hook.sfx("charge"); await this.sleep(260); return;
    }
    if (f.skill === "beam" && u.cool === 0 && (u.x === h.x || u.y === h.y) && d <= 6) {
      const dx = Math.sign(h.x - u.x), dy = Math.sign(h.y - u.y), cs: number[] = []; for (let i = 1; i <= 7; i++) { const x = u.x + dx * i, y = u.y + dy * i; if (!inside(x, y) || this.block[idx(x, y)]) break; cs.push(idx(x, y)); }
      if (cs.includes(idx(h.x, h.y))) { u.cool = 3; if (dx) u.face = dx as 1 | -1; this.threats.push({ unit: u, cells: cs, dmg: u.dmg * 1.55, name: "удар по прямой" }); this.say(`${u.name} целится по прямой. Уйдите с линии.`); this.hook.sfx("charge"); await this.sleep(260); return; }
    }
    if (f.skill === "acid" && u.cool === 0 && d > 1 && d <= 4) {
      u.cool = 2; await this.lunge(u, h, true, "#a8e05a", true); this.hook.sfx("acid"); this.fields.set(idx(h.x, h.y), { kind: "acid", turns: 2, dmg: 3 + u.level });
      this.say(`${u.name} плюёт кислотой.`); this.hit(u, h, u.dmg * 0.6, { color: "#a8e05a" }); await this.sleep(160); return;
    }
    if (d <= u.range) await this.foeHit(u, 1);
  }
  private async foeHit(u: Unit, mult: number) {
    const h = this.hero, far = dist(u, h) > 1;
    await this.lunge(u, h, far, u.foe?.skill === "drain" ? "#7dffe0" : "#ff9a5a");
    if (Math.random() * 100 > this.chance(u, h)) { this.pop(h, "мимо", "#a3a2ab"); this.hook.sfx("miss"); return; }
    this.hit(u, h, u.dmg * mult, { crit: Math.random() < 0.06, pierce: u.foe?.skill === "drain" ? 0.4 : 0 });
    if (u.foe?.skill === "drain" && !h.dead) { const v = Math.min(h.en, 5); if (v) { h.en -= v; u.hp = Math.min(u.max, u.hp + v); this.pop({ x: h.x, y: h.y - 0.4 }, "-" + v + " эн.", "#7ab8ff"); } }
    await this.sleep(140);
  }

  /* ---------- итог ---------- */
  private finish(r: "won" | "lost" | "fled") {
    if (this.phase === "won" || this.phase === "lost" || this.phase === "fled") return;
    this.phase = r; this.fields.clear(); this.threats = [];
    if (r === "won") {
      const items = new Map<string, number>(); let xp = 0, crowns = 0, score = 0;
      for (const u of this.units) {
        if (!u.foe) continue;
        const q = foeAt(u.foe, u.level); xp += q.xp; score += q.score; crowns += Math.round((u.foe.crowns[0] + Math.random() * (u.foe.crowns[1] - u.foe.crowns[0])) * (1.5 + u.level * 0.14));
        for (const [id, chance, max] of u.foe.loot) if (Math.random() < chance) items.set(id, (items.get(id) ?? 0) + 1 + Math.floor(Math.random() * max));
      }
      const flawless = !this.hurt, quick = this.round <= 3;
      this.reward = { xp, crowns, score: Math.round(score * this.setup.mult * (flawless ? 1.3 : 1) * (quick ? 1.15 : 1)), items: [...items], flawless, quick };
      this.say(pick(["Тихо.", "Бой окончен.", "Больше никто не шевелится."])); this.hook.sfx("win");
    }
    this.hook.over(r, this); this.hook.changed();
  }
}
