import { sound } from "./audio";
import { BASE } from "./base";
import { Battle, type BattleSetup } from "./battle/battle";
import { baseStats, clamp, derive, FACTIONS, heroLook, isNight, pick, plural, xpNeed } from "./core/formulas";
import { bestScore, loadGame, loadSettings, saveGame, storeBest, storeSettings, type Settings } from "./core/save";
import { ABILITY, CLASS } from "./data/classes";
import { DIALOGUES } from "./data/dialogues";
import { FOE } from "./data/foes";
import { ITEM, NODES, SHOPS } from "./data/items";
import { CHATTER, NIGHT_CHATTER, NPC, NPCS, RAIN_BARKS } from "./data/npcs";
import { count, EPILOGUE, QUEST, QUESTS, stageOf } from "./data/quests";
import type { IconName, PortraitName } from "./render/atlas";
import { loadAssets } from "./render/assets";
import { BattleView, C } from "./render/battleView";
import { Weather, WEATHER_NAME } from "./render/effects";
import { paintGround } from "./render/ground";
import { drawWorld } from "./render/worldView";
import type { Dir, FactionId, FoeSpawn, GameApi, GameState, HeroLook, LogTone, Look, MapData, Node, NpcDef, Prop, Slot, StatId } from "./types";
import { getMap, PLACE } from "./world/maps";

export type Screen = "loading" | "title" | "create" | "play";
export type Panel = "inventory" | "hero" | "journal" | "map" | "shop" | "menu" | "settings" | "help" | "hall" | "slots";
export type TalkOpt = { label: string; note?: string; off?: boolean; /** ответ, который безопасно выбрать по Esc */ exit?: boolean; go: () => void };
export type Talk = { who: string; role: string; portrait: PortraitName | null; /** для жителей без написанного портрета */ look?: Look; text: string; opts: TalkOpt[]; key: number };
export type LogLine = { id: number; text: string; tone: LogTone };
export type Toast = { id: number; title: string; text: string; icon: IconName };
export type Guest = { name: string; raceId: string; classId: string; level: number; floor: number; score: number; look: Look };
export type Actor = {
  id: string; kind: "hero" | "npc" | "foe" | "guest"; x: number; y: number; dir: Dir; look: Look | null; sprite: string | null; moving: boolean; t: number; speed: number;
  path: { x: number; y: number }[]; home: { x: number; y: number }; wait: number; route: number; def: NpcDef | null; spawn: FoeSpawn | null; guest: Guest | null; say: string; sayT: number; greetT: number; chase: boolean; leaving: boolean;
};
type Target = { kind: "npc"; a: Actor; x: number; y: number; label: string } | { kind: "prop"; p: Prop; x: number; y: number; label: string } | { kind: "node"; n: Node; x: number; y: number; label: string };
export type Contractor = { name: string; raceId: string; classId: string; look: HeroLook; outfit: string };

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `h${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`);
const HERO_SPEED = 86;

export class Game implements GameApi {
  version = 0;
  screen: Screen = "loading";
  panel: Panel | null = null;
  s!: GameState;
  map!: MapData;
  ground!: HTMLCanvasElement;
  mini: HTMLCanvasElement | null = null;
  explored = new Uint8Array(0);
  hero!: Actor;
  actors: Actor[] = [];
  birds: { x: number; y: number; z: number; vx: number; dir: 1 | -1; home: { x: number; y: number }; rest: number }[] = [];
  guests: Guest[] = [];
  talk: Talk | null = null;
  battle: Battle | null = null;
  view: BattleView | null = null;
  shopId = "";
  lines: LogLine[] = [];
  toasts: Toast[] = [];
  banner = { text: "", sub: "", t: 0 };
  target: Target | null = null;
  gather: { n: Node; t: number; len: number } | null = null;
  goal: { x: number; y: number; t: number } | null = null;
  fade = { k: 0, dir: 0 as -1 | 0 | 1, then: null as (() => void) | null };
  settings: Settings = { music: 0.5, sfx: 0.7, shake: true, weather: true, touch: "auto" };
  best = 0;
  touch = false;
  hinted = false;
  calm = false;
  slotMode: "save" | "load" = "load";
  weather = new Weather();
  time = 0;
  vw = 480;
  vh = 270;
  zoom = 4;
  dpr = 1;
  cam = { x: 0, y: 0 };
  shake = 0;
  stick = { x: 0, y: 0 };
  insets = { top: 60, bottom: 130 };
  private cv: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private subs = new Set<() => void>();
  private keys = new Set<string>();
  private pass = new Uint8Array(0);
  private raf = 0;
  private last = 0;
  private seq = 1;
  private onWin: (() => void) | null = null;
  private later: (() => void) | null = null;
  private area = "";
  private weatherT = 90;
  private chatT = 5;
  private armed: { x: number; y: number } | null = null;
  private after: Target | null = null;

  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  emit = () => { this.version++; for (const f of this.subs) f(); };

  /* ================= запуск ================= */
  attach(cv: HTMLCanvasElement) {
    this.cv = cv; this.ctx = cv.getContext("2d")!;
    this.settings = loadSettings(); this.best = bestScore(); sound.volume(this.settings.music, this.settings.sfx);
    this.touch = this.settings.touch === "on" || (this.settings.touch === "auto" && window.matchMedia("(pointer: coarse)").matches);
    this.calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = () => this.resize(), down = (e: KeyboardEvent) => this.keyDown(e), up = (e: KeyboardEvent) => this.keys.delete(e.code), blur = () => { this.keys.clear(); this.stick = { x: 0, y: 0 }; };
    const hide = () => { sound.pause(document.hidden); if (document.hidden) { blur(); if (this.screen === "play" && !this.battle) this.autosave(); } };
    window.addEventListener("resize", size); window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur); document.addEventListener("visibilitychange", hide);
    this.resize(); this.last = performance.now();
    const tick = (now: number) => { this.raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.update(dt); this.render(dt); };
    this.raf = requestAnimationFrame(tick);
    void loadAssets().then(() => { if (this.screen === "loading") { this.screen = "title"; sound.play("title"); this.emit(); } });
    void this.loadGuests();
    return () => { cancelAnimationFrame(this.raf); window.removeEventListener("resize", size); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); document.removeEventListener("visibilitychange", hide); };
  }
  resize() {
    const cv = this.cv; if (!cv) return;
    const w = window.innerWidth, h = window.innerHeight; this.dpr = Math.min(4, window.devicePixelRatio || 1);
    const pw = w * this.dpr, ph = h * this.dpr, tall = h > w;
    this.zoom = this.battle ? Math.max(1, Math.floor(Math.min(pw / 332, (ph - (this.insets.top + this.insets.bottom) * this.dpr) / 212))) : Math.max(1, Math.round(tall ? pw / 262 : Math.min(ph / 236, pw / 330)));
    this.vw = Math.ceil(pw / this.zoom); this.vh = Math.ceil(ph / this.zoom);
    cv.width = this.vw; cv.height = this.vh; cv.style.width = `${(this.vw * this.zoom) / this.dpr}px`; cv.style.height = `${(this.vh * this.zoom) / this.dpr}px`;
    this.ctx!.imageSmoothingEnabled = false;
  }
  private async loadGuests() {
    try { const r = await fetch(`${BASE}/api/hall?guests=1`, { cache: "no-store" }); if (r.ok) { const d = (await r.json()) as { guests?: Guest[] }; this.guests = (d.guests ?? []).filter((g) => g?.look && typeof g.name === "string").slice(0, 5); } } catch { /* без сети площадь просто тише */ }
  }
  setSettings(p: Partial<Settings>) { this.settings = { ...this.settings, ...p }; storeSettings(this.settings); sound.volume(this.settings.music, this.settings.sfx); if (p.touch) this.touch = p.touch === "on" || (p.touch === "auto" && window.matchMedia("(pointer: coarse)").matches); this.emit(); }

  /* ================= начало, загрузка, сохранение ================= */
  /** Переносит чужое автосохранение в свободную ячейку. false: свободной ячейки нет, и запись будет заменена. */
  keepAuto(): boolean {
    const old = loadGame("auto"); if (!old) return true;
    const slots = ["1", "2", "3"], all = slots.map((k) => loadGame(k)); if (all.some((q) => q?.id === old.id && q.played >= old.played - 5)) return true;
    const free = slots[all.findIndex((q) => !q)]; if (!free) return false; return saveGame(free, old, PLACE[old.loc] ?? old.loc);
  }
  newGame(c: Contractor) {
    const cls = CLASS[c.classId], id = uid();
    const s: GameState = {
      v: 1, id, name: c.name, raceId: c.raceId, classId: c.classId, look: c.look, played: 0, level: 1, xp: 0, points: 0, stats: baseStats(c.raceId, c.classId), hp: 1, en: 1, crowns: 6,
      inv: [], equip: { weapon: null, body: c.outfit, head: null, trinket: null }, belt: [null, null, null, null], tune: 0, quests: { courier: { stage: 0, n: 0, done: false } }, flags: {}, rep: { empire: 0, inquisition: 0, temple: 0, free: 0 },
      contract: null, contracts: 0, loc: "town", x: 0, y: 0, dir: 3, clock: 17 * 60 + 30, weather: "ash", floor: 0, maxFloor: 0, seed: Math.floor(Math.random() * 1e9), score: 0, kills: 0, spent: {}, seen: ["town"],
    };
    for (const [it, n] of cls.items) { if (ITEM[it].slot === "weapon" && !s.equip.weapon) s.equip.weapon = it; else s.inv.push({ id: it, n }); }
    s.inv.filter((i) => ITEM[i.id].use).slice(0, 4).forEach((i, k) => { s.belt[k] = i.id; });
    this.s = s; const d = derive(s); s.hp = d.maxHp; s.en = d.maxEn; this.lines = []; this.toasts = []; this.hinted = false;
    this.screen = "play"; this.panel = null; this.enter("town", "start");
    this.log("Третьи сутки в поселении. Деньги кончились вчера.", "plain");
    this.ask("Поселение", "Планета Империум", null, `Вас зовут ${s.name}. Пророчеств о вас нет, наследства тоже. Есть комната в гостинице, за которую не плачено трое суток, и площадь, на которой никто не ждёт.\n\nХозяйка гостиницы велела зайти. Гостиница на северо-западе, под синей крышей.`, [{ label: "Осмотреться", go: () => this.closeTalk() }]);
    this.autosave();
  }
  load(slot: string) {
    const s = loadGame(slot); if (!s) return false;
    this.s = s; this.lines = []; this.toasts = []; this.hinted = true; this.battle = null; this.view = null; this.talk = null; this.screen = "play"; this.panel = null;
    const { x, y, dir } = s; this.enter(s.loc, "", { x, y, dir }); this.log("Игра загружена.", "good"); return true;
  }
  save(slot: string) { if (!this.s || this.battle) return false; this.s.x = this.hero.x; this.s.y = this.hero.y; this.s.dir = this.hero.dir; const ok = saveGame(slot, this.s, this.placeName()); storeBest(this.s.score); this.best = bestScore(); return ok; }
  autosave() { if (this.s && this.hero && !this.battle) this.save("auto"); }
  toTitle() { this.autosave(); this.screen = "title"; this.panel = null; this.talk = null; this.battle = null; this.view = null; this.resize(); sound.play("title"); void this.loadGuests(); this.emit(); }
  placeName() { return this.s.loc === "ruins" ? `Руины, ярус ${this.s.floor}` : (PLACE[this.s.loc] ?? this.s.loc); }

  /* ================= перемещение между локациями ================= */
  private enter(loc: string, at: string, pos?: { x: number; y: number; dir: Dir }) {
    const s = this.s; s.loc = loc; this.map = getMap(loc, s.floor, s.seed); this.ground = paintGround(this.map);
    const m = this.map, sp = pos ?? m.spots[at] ?? Object.values(m.spots)[0];
    this.pass = new Uint8Array(m.w * m.h); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) this.pass[y * m.w + x] = this.blocked(x * 16 + 8, y * 16 + 13) ? 0 : 1;
    this.hero = this.actor({ id: "hero", kind: "hero", x: sp.x, y: sp.y, dir: sp.dir, look: heroLook(s), speed: HERO_SPEED });
    if (pos && this.blocked(sp.x, sp.y)) { const f = m.spots[at] ?? Object.values(m.spots)[0]; this.hero.x = f.x; this.hero.y = f.y; }
    this.explored = new Uint8Array(m.w * m.h); if (m.id !== "ruins" && m.id !== "mine") this.explored.fill(1);
    this.populate(); this.flock(); this.buildMini(); this.gather = null; this.goal = null; this.target = null; this.after = null; this.area = "";
    s.weather = m.weathers.includes(s.weather) ? s.weather : m.weathers[0]; this.weather.set(s.weather); this.weatherT = 80 + Math.random() * 80;
    this.cam = this.camAt(); sound.play(m.music);
    this.banner = { text: m.name, sub: m.id === "ruins" ? `Противники уровня ${3 + s.floor}` : m.id === "waste" ? "Противники уровня 1–3" : m.id === "mine" ? "Противники уровня 3–5" : "", t: 3.2 };
    if (!s.seen.includes(loc)) { s.seen.push(loc); this.score(50, `Новое место: ${m.name}`); this.xp(15); }
    this.emit();
  }
  travel(loc: string, at: string) {
    if (this.fade.dir) return;
    if (loc === "ruins") { this.hero.y += 12; this.goal = null; this.hero.path = []; this.askFloor(); return; }
    sound.sfx("door"); this.fade = { k: 0, dir: 1, then: () => { this.enter(loc, at); this.autosave(); } };
  }
  private askFloor() {
    const top = this.s.maxFloor;
    if (top < 2) { this.descend(1); return; }
    const picks = [...new Set([1, Math.max(1, top - 2), top])].sort((a, b) => a - b);
    this.ask("Арка руин", "Подъёмник помнит пройденные ярусы", null, `Самый глубокий ярус, до которого вы дошли: ${top}. Куда спуститься?`, [...picks.map((n) => ({ label: `Ярус ${n}`, note: `противники ${3 + n} ур.`, go: () => { this.closeTalk(); this.descend(n); } })), { label: "Остаться наверху", go: () => this.closeTalk() }]);
  }
  descend(floor: number) {
    if (this.fade.dir) return;
    sound.sfx("door");
    this.fade = { k: 0, dir: 1, then: () => {
      const s = this.s; for (const k of Object.keys(s.spent)) if (k.startsWith("ruins:") || k.startsWith("chest:")) delete s.spent[k];
      s.floor = floor; this.enter("ruins", "lift");
      if (floor > s.maxFloor) { s.maxFloor = floor; this.score(100 * floor, `Ярус ${floor}`); this.xp(20 + floor * 12); }
      for (const q of QUESTS) { const st = this.active(q.id); if (st?.goal.type === "floor" && floor >= Number(st.goal.target)) this.next(q.id); }
      this.autosave();
    } };
  }

  /* ================= жители ================= */
  private actor(o: Partial<Actor>): Actor { return { id: "", kind: "npc", x: 0, y: 0, dir: 0, look: null, sprite: null, moving: false, t: Math.random() * 9, speed: 26, path: [], home: { x: o.x ?? 0, y: o.y ?? 0 }, wait: 1 + Math.random() * 4, route: 0, def: null, spawn: null, guest: null, say: "", sayT: 0, greetT: 0, chase: false, leaving: false, ...o }; }
  private populate() {
    const s = this.s, night = isNight(s.clock); this.actors = [];
    for (const n of NPCS) {
      const h = night && n.nightHome ? n.nightHome : { loc: n.loc, x: n.x, y: n.y }; if (h.loc !== s.loc) continue;
      this.actors.push(this.actor({ id: n.id, x: h.x * 16, y: h.y * 16, dir: n.dir ?? 0, look: n.look, def: n, home: { x: h.x * 16, y: h.y * 16 } }));
    }
    for (const f of this.map.foes) { if ((s.spent[f.key] ?? 0) > s.clock) continue; const lead = f.foes.map((id) => FOE[id]).sort((a, b) => b.hp - a.hp)[0]; this.actors.push(this.actor({ id: f.key, kind: "foe", x: f.x, y: f.y, sprite: lead.sprite, spawn: f, speed: 24 })); }
    if (s.loc === "town" && !night) this.guests.filter((g) => g.name !== s.name).slice(0, 4).forEach((g, i) => { const x = (21 + i * 4.4) * 16, y = (19 + (i % 2) * 6.4) * 16; this.actors.push(this.actor({ id: "guest" + i, kind: "guest", x, y, look: g.look, guest: g, home: { x, y } })); });
  }
  /** Вороны клюют на земле и взлетают, если подойти. */
  private flock() {
    this.birds = []; if (!this.map.outdoor) return;
    for (let i = 0, k = 0; i < 9 && k < 200; k++) { const x = (4 + Math.random() * (this.map.w - 8)) * 16, y = (6 + Math.random() * (this.map.h - 10)) * 16; if (this.blocked(x, y)) continue; const n = 1 + Math.floor(Math.random() * 3); for (let j = 0; j < n && i < 9; j++, i++) { const q = { x: x + j * 13 - 6, y: y + ((j * 7) % 11) }; this.birds.push({ ...q, z: 0, vx: 0, dir: Math.random() < 0.5 ? 1 : -1, home: q, rest: 0 }); } }
  }
  private birdsStep(dt: number) {
    const h = this.hero;
    for (const b of this.birds) {
      if (b.rest > 0) { if ((b.rest -= dt) <= 0 && Math.hypot(b.home.x - h.x, b.home.y - h.y) > 110) { b.x = b.home.x; b.y = b.home.y; b.z = 0; b.vx = 0; } else if (b.rest <= 0) b.rest = 4; if (b.vx) { b.x += b.vx * dt; b.z += 62 * dt; } }
      else if (Math.hypot(b.x - h.x, b.y - h.y) < 44) { b.dir = b.x > h.x ? 1 : -1; b.vx = b.dir * (60 + Math.random() * 40); b.z = 1; b.rest = 14 + Math.random() * 12; if (Math.random() < 0.6) sound.sfx("caw"); }
    }
  }
  private buildMini() {
    const m = this.map, c = document.createElement("canvas"); c.width = m.w; c.height = m.h; const x = c.getContext("2d")!, col = ["#6b6580", "#5a4030", "#3c3440", "#6b3a28", "#3a3650", "#3d5250", "#5a4030", "#454552", "#3a3c4a"];
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const w = m.wall[j * m.w + i], b = m.block[(j * 2 + 1) * m.w * 2 + i * 2 + 1]; x.fillStyle = w ? "#17121f" : b ? "#a08a62" : col[m.ground[j * m.w + i]]; x.fillRect(i, j, 1, 1); }
    this.mini = c;
  }

  /* ================= проходимость и путь ================= */
  blocked(x: number, y: number) {
    const m = this.map, W = m.w * 2;
    for (const px of [x - 5, x, x + 4.9]) for (const py of [y - 5, y - 0.1]) { const i = Math.floor(px / 8), j = Math.floor(py / 8); if (i < 0 || j < 0 || i >= W || j >= m.h * 2 || m.block[j * W + i]) return true; }
    return false;
  }
  private clear(ax: number, ay: number, bx: number, by: number) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4); for (let i = 0; i <= n; i++) if (this.blocked(ax + ((bx - ax) * i) / Math.max(1, n), ay + ((by - ay) * i) / Math.max(1, n))) return false; return true; }
  private findPath(ax: number, ay: number, bx: number, by: number): { x: number; y: number }[] {
    const { w, h } = this.map, cx = (v: number) => clamp(Math.floor(v / 16), 0, w - 1), cy = (v: number) => clamp(Math.floor((v - 3) / 16), 0, h - 1);
    const start = cy(ay) * w + cx(ax), prev = new Int32Array(w * h).fill(-1), q = [start]; prev[start] = start; let goal = -1, best = 1e9; const gx = cx(bx), gy = cy(by);
    for (let i = 0; i < q.length; i++) {
      const n = q[i], x = n % w, y = Math.floor(n / w), d = Math.hypot(x - gx, y - gy); if (d < best) { best = d; goal = n; if (d === 0) break; }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y >= h || prev[k] >= 0 || !this.pass[k]) continue; prev[k] = n; q.push(k); }
    }
    if (goal < 0 || best > 4) return [];
    const pts: { x: number; y: number }[] = []; for (let n = goal; n !== start; n = prev[n]) pts.unshift({ x: (n % w) * 16 + 8, y: Math.floor(n / w) * 16 + 13 });
    if (best === 0 && !this.blocked(bx, by)) pts.push({ x: bx, y: by });
    const out: { x: number; y: number }[] = []; let px = ax, py = ay;
    for (let i = 0; i < pts.length; ) { let j = Math.min(pts.length - 1, i + 9); while (j > i && !this.clear(px, py, pts[j].x, pts[j].y)) j--; out.push(pts[j]); px = pts[j].x; py = pts[j].y; i = j + 1; }
    return out;
  }
  private face(a: Actor, dx: number, dy: number) { a.dir = Math.abs(dx) > Math.abs(dy) * 0.9 ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3; }
  private follow(a: Actor, dt: number) {
    const p = a.path[0]; if (!p) { a.moving = false; return true; }
    const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy), st = a.speed * dt;
    if (d <= st) { a.x = p.x; a.y = p.y; a.path.shift(); } else { a.x += (dx / d) * st; a.y += (dy / d) * st; this.face(a, dx, dy); }
    a.moving = true; return false;
  }

  /* ================= кадр ================= */
  private update(dt: number) {
    this.time += dt; this.shake = Math.max(0, this.shake - dt * 18);
    if (this.fade.dir) { this.fade.k += dt * this.fade.dir * 4.2; if (this.fade.dir > 0 && this.fade.k >= 1) { this.fade.k = 1; const f = this.fade.then; this.fade = { k: 1, dir: -1, then: null }; f?.(); } else if (this.fade.k <= 0) this.fade = { k: 0, dir: 0, then: null }; }
    if (this.screen !== "play" || !this.s) return;
    this.s.played += dt;
    if (this.battle) { this.battle.update(dt * 1000); return; }
    if (this.banner.t > 0) this.banner.t -= dt;
    if (this.panel || this.talk || this.fade.dir > 0) { this.hero.moving = false; return; }
    const s = this.s; s.clock += dt * 2;
    this.heroStep(dt); if (this.battle || this.fade.dir > 0) return;
    this.people(dt); if (this.battle) return; this.birdsStep(dt);
    this.discover(); this.findTarget(); this.gathering(dt); this.regen(dt);
    if ((this.weatherT -= dt) <= 0) { this.weatherT = 100 + Math.random() * 120; const w = pick(this.map.weathers); if (w !== s.weather) { s.weather = w; this.weather.set(w); if (this.map.outdoor) this.log(`Погода: ${WEATHER_NAME[w].toLowerCase()}.`); } }
  }
  private heroStep(dt: number) {
    const h = this.hero, k = this.keys; let dx = this.stick.x, dy = this.stick.y;
    if (k.has("ArrowLeft") || k.has("KeyA")) dx -= 1; if (k.has("ArrowRight") || k.has("KeyD")) dx += 1; if (k.has("ArrowUp") || k.has("KeyW")) dy -= 1; if (k.has("ArrowDown") || k.has("KeyS")) dy += 1;
    const len = Math.hypot(dx, dy); h.t += dt;
    if (len > 0.2) {
      h.path = []; this.goal = null; this.after = null; this.gather = null; this.hinted = true; dx /= Math.max(1, len); dy /= Math.max(1, len); const st = h.speed * dt; let moved = false;
      if (dx && !this.blocked(h.x + dx * st, h.y)) { h.x += dx * st; moved = true; } else if (dx && Math.abs(dy) < 0.3) for (const q of [6, -6]) if (!this.blocked(h.x + dx * st, h.y + q)) { if (!this.blocked(h.x, h.y + Math.sign(q) * st * 0.7)) h.y += Math.sign(q) * st * 0.7; moved = true; break; }
      if (dy && !this.blocked(h.x, h.y + dy * st)) { h.y += dy * st; moved = true; } else if (dy && Math.abs(dx) < 0.3) for (const q of [6, -6]) if (!this.blocked(h.x + q, h.y + dy * st)) { if (!this.blocked(h.x + Math.sign(q) * st * 0.7, h.y)) h.x += Math.sign(q) * st * 0.7; moved = true; break; }
      this.face(h, dx, dy); h.moving = moved || len > 0.2;
    } else if (h.path.length) { this.hinted = true; if (this.follow(h, dt) && this.after) { const a = this.after; this.after = null; this.goal = null; this.interact(a); } else if (!h.path.length && !this.after) this.goal = null; }
    else { h.moving = false; if (this.after) { const a = this.after; this.after = null; this.goal = null; this.interact(a); } }
    if (h.moving && Math.floor(h.t * 3.4) !== Math.floor((h.t - dt) * 3.4)) sound.sfx("step");
    for (const e of this.map.exits) if (h.x >= e.x && h.x < e.x + e.w && h.y >= e.y && h.y < e.y + e.h) { this.travel(e.to, e.at); return; }
    const a = this.map.areas.find((q) => h.x >= q.x && h.x < q.x + q.w && h.y >= q.y && h.y < q.y + q.h); if (a && a.name !== this.area) { if (this.banner.t <= 0 || !this.area) { if (this.area) this.banner = { text: a.name, sub: "", t: 2.4 }; } this.area = a.name; this.emit(); }
  }
  private people(dt: number) {
    const h = this.hero, s = this.s, night = isNight(s.clock);
    for (const a of [...this.actors]) {
      a.t += dt; if (a.sayT > 0) a.sayT -= dt; if (a.greetT > 0) a.greetT -= dt;
      const d = Math.hypot(a.x - h.x, a.y - h.y);
      if (a.kind === "foe") {
        const see = s.weather === "storm" || s.weather === "fog" ? 52 : 84;
        if (a.greetT > 0) { a.moving = false; continue; }
        if (!a.chase && d < see && this.clear(a.x, a.y, h.x, h.y)) { a.chase = true; a.say = "!"; a.sayT = 0.9; sound.sfx("charge"); }
        if (a.chase && (d > 170 || (a.spawn?.keeper && Math.hypot(h.x - a.home.x, h.y - a.home.y) > 90))) { a.chase = false; a.path = this.findPath(a.x, a.y, a.home.x, a.home.y); }
        if (d < 15) { this.fight(a.spawn!.foes.map((id) => ({ id, level: a.spawn!.level })), { spawn: a.spawn!, boss: a.spawn!.foes.some((f) => FOE[f].boss) }); return; }
        if (a.chase) { a.speed = 58; if (!a.path.length || (a.wait -= dt) <= 0) { a.wait = 0.4; a.path = this.clear(a.x, a.y, h.x, h.y) ? [{ x: h.x, y: h.y }] : this.findPath(a.x, a.y, h.x, h.y); } this.follow(a, dt); }
        else { a.speed = 22; if (this.follow(a, dt) && !a.spawn?.keeper && (a.wait -= dt) <= 0) { a.wait = 2 + Math.random() * 4; const x = a.home.x + (Math.random() - 0.5) * 90, y = a.home.y + (Math.random() - 0.5) * 70; if (!this.blocked(x, y) && this.clear(a.x, a.y, x, y)) a.path = [{ x, y }]; } }
        continue;
      }
      const def = a.def;
      // вечером часть жителей расходится по домам, утром возвращается
      if (def?.nightHome && s.loc === "town" && night && !a.leaving) { const e = this.map.exits.find((q) => q.to === def.nightHome!.loc); if (e) { a.leaving = true; a.path = this.findPath(a.x, a.y, e.x + 8, e.y + 20); a.wait = 40; } }
      if (a.leaving) { if (this.follow(a, dt) || (a.wait -= dt) < 0) this.actors.splice(this.actors.indexOf(a), 1); continue; }
      if (d < 30 && !a.path.length) { this.face(a, h.x - a.x, h.y - a.y); a.moving = false; }
      // здороваются только с тем, кто остановился рядом, и нечасто
      if (d < 40 && a.greetT <= 0 && a.sayT <= 0 && !a.moving && !h.moving) { a.greetT = 70 + Math.random() * 50; this.speak(a, this.greeting(a)); }
      if (d < 22 && a.path.length) { a.moving = false; this.face(a, h.x - a.x, h.y - a.y); continue; }
      if (!this.follow(a, dt)) continue;
      if ((a.wait -= dt) > 0) continue;
      a.wait = 2.5 + Math.random() * 5; const mode = a.kind === "guest" ? "wander" : def?.behave;
      if (mode === "wander") { const r = (def?.radius ?? 4) * 16; for (let i = 0; i < 6; i++) { const x = a.home.x + (Math.random() - 0.5) * 2 * r, y = a.home.y + (Math.random() - 0.5) * 2 * r; if (!this.blocked(x, y)) { a.path = this.findPath(a.x, a.y, x, y); if (a.path.length > 7) a.path = []; break; } } }
      else if (mode === "patrol" && def?.route) { a.route = (a.route + 1) % def.route.length; const [x, y] = def.route[a.route]; a.path = this.findPath(a.x, a.y, x * 16 + 8, y * 16 + 13); a.wait = 1.5 + Math.random() * 3; }
    }
    if (s.loc === "town" && !night) for (const n of NPCS) if (n.loc === "town" && n.nightHome && !this.actors.some((a) => a.id === n.id)) { const e = this.map.exits.find((q) => q.to === n.nightHome!.loc)!, a = this.actor({ id: n.id, x: e.x + 8, y: e.y + 22, look: n.look, def: n, home: { x: n.x * 16, y: n.y * 16 } }); a.path = this.findPath(a.x, a.y, a.home.x, a.home.y); this.actors.push(a); }
    // соседи переговариваются между собой
    if ((this.chatT -= dt) <= 0) {
      // переговариваются только стоящие рядом с героем, редко: реплики над идущими мешали обзору
      this.chatT = 28 + Math.random() * 24; const near = this.actors.filter((a) => a.kind !== "foe" && a.sayT <= 0 && !a.moving && Math.hypot(a.x - h.x, a.y - h.y) < 120);
      for (const a of near) { const b = near.find((q) => q !== a && Math.hypot(q.x - a.x, q.y - a.y) < 58); if (!b) continue; const [p, q] = pick(night ? NIGHT_CHATTER : CHATTER); this.face(a, b.x - a.x, b.y - a.y); this.face(b, a.x - b.x, a.y - b.y); this.speak(a, p); window.setTimeout(() => { if (this.actors.includes(b)) this.speak(b, q); }, 2600); return; }
    }
  }
  private speak(a: Actor, t: string) { a.say = t; a.sayT = 2.6 + t.length * 0.045; }
  private greeting(a: Actor) {
    const s = this.s, d = a.def; if (!d) return a.guest!.floor > 0 ? `Мой лучший ярус: ${a.guest!.floor}. А твой?` : "Тоже ждёшь, пока вода пойдёт?";
    if (d.faction === "empire" && s.rep.empire <= -2) return "Слежу за тобой."; if (d.faction === "empire" && s.rep.empire >= 4) return "Моё почтение.";
    if (s.hp < derive(s).maxHp * 0.35) return pick(["На тебе лица нет. К доктору иди.", "Ты кровью пол закапал."]);
    if (s.equip.head === "crestHelm" && d.portrait !== "guard" && Math.random() < 0.5) return "Шлем-то казённый.";
    if (stageOf(s, "courier") >= 5 && Math.random() < 0.35) return "Вода пошла. Слышишь, как стучит?";
    if (s.level >= 6 && Math.random() < 0.3) return "Про тебя уже рассказывают."; return pick(d.greet ?? d.barks);
  }
  private discover() {
    const m = this.map, hx = Math.floor(this.hero.x / 16), hy = Math.floor(this.hero.y / 16);
    for (let y = hy - 6; y <= hy + 6; y++) for (let x = hx - 8; x <= hx + 8; x++) if (x >= 0 && y >= 0 && x < m.w && y < m.h) this.explored[y * m.w + x] = 1;
  }
  private regen(dt: number) {
    const s = this.s; if (s.loc === "ruins") return; const d = derive(s), hp = Math.floor(s.hp), en = Math.floor(s.en);
    s.hp = Math.min(d.maxHp, s.hp + d.maxHp * 0.011 * dt); s.en = Math.min(d.maxEn, s.en + d.maxEn * 0.018 * dt); if (Math.floor(s.hp) !== hp || Math.floor(s.en) !== en) this.emit();
  }

  /* ================= взаимодействие ================= */
  nodeReady(n: Node) { return (this.s.spent[n.key] ?? 0) <= this.s.clock; }
  chestOpen(p: Prop) { return !!p.use?.startsWith("chest:") && !!this.s.spent[p.use]; }
  private targets(): Target[] {
    const out: Target[] = [];
    for (const a of this.actors) if (a.kind !== "foe" && !a.leaving) out.push({ kind: "npc", a, x: a.x, y: a.y, label: `Говорить: ${a.def?.name ?? a.guest!.name}` });
    for (const p of this.map.props) if (p.use && !this.chestOpen(p)) out.push({ kind: "prop", p, x: p.x, y: p.y, label: p.label ?? "Осмотреть" });
    for (const n of this.map.nodes) if (this.nodeReady(n)) out.push({ kind: "node", n, x: n.x, y: n.y, label: `${NODES[n.kind].verb}: ${NODES[n.kind].name.toLowerCase()}` });
    return out;
  }
  private reach(t: Target) { return t.kind === "npc" ? 47 : t.kind === "prop" ? 26 + (t.p.solid?.w ?? 30) / 2 : 26; }
  private findTarget() {
    const h = this.hero, f = [[0, 1], [-1, 0], [1, 0], [0, -1]][h.dir]; let best: Target | null = null, top = 1e9;
    for (const t of this.targets()) { const dx = t.x - h.x, dy = t.y - h.y, d = Math.hypot(dx, dy * 1.15); if (d > this.reach(t)) continue; const v = d - ((dx * f[0] + dy * f[1]) / (d || 1)) * 9 - (t.kind === "npc" ? 2 : 0); if (v < top) { top = v; best = t; } }
    if (best?.label !== this.target?.label) { this.target = best; this.emit(); } else this.target = best;
  }
  action() { if (this.screen !== "play" || this.panel || this.talk || this.battle || this.fade.dir > 0) return; if (this.target) this.interact(this.target); }
  private interact(t: Target) {
    const h = this.hero; if (Math.hypot(t.x - h.x, (t.y - h.y) * 1.15) > this.reach(t) + 8) return;
    this.face(h, t.x - h.x, t.y - h.y); h.moving = false; h.path = []; this.goal = null;
    if (t.kind === "npc") { this.face(t.a, h.x - t.a.x, h.y - t.a.y); t.a.path = []; sound.sfx("ok"); if (t.a.def) this.openTalk(t.a.def); else this.guestTalk(t.a.guest!); }
    else if (t.kind === "node") { if (!this.gather) this.gather = { n: t.n, t: 0, len: 0.9 }; }
    else this.useProp(t.p);
  }
  private gathering(dt: number) {
    const g = this.gather; if (!g) return; const was = Math.floor(g.t * 4); g.t += dt; if (Math.floor(g.t * 4) !== was) sound.sfx("dig");
    if (g.t < g.len) return; this.gather = null; const k = NODES[g.n.kind], n = k.n[0] + Math.floor(Math.random() * (k.n[1] - k.n[0] + 1)); this.s.spent[g.n.key] = this.s.clock + k.back; this.give(k.item, n); this.xp(k.xp); this.score(k.score); this.target = null;
  }
  private useProp(p: Prop) {
    const s = this.s, use = p.use!, end = () => this.closeTalk();
    if (use.startsWith("chest:")) { s.spent[use] = 1e12; const f = s.floor; sound.sfx("door"); this.pay(18 + f * 9); this.give(pick(["redVial", "blueVial", "grenade", "firebomb"]), 1 + (f > 3 ? 1 : 0)); if (Math.random() < 0.25 + f * 0.04) this.give(pick(f >= 4 ? ["longRifle", "tunedPistol", "oldStaff", "glassKnife", "ring", "crestHelm"] : ["goggles", "mask", "sunAmulet", "steelBlade", "plate"])); this.score(30 * f); this.target = null; return; }
    switch (use) {
      case "board": this.contract(); break;
      case "bed": this.ask("Кровать", "", null, s.loc === "inn" ? "Комната записана на вас. Лечь спать до утра?" : "Кровать чужая, но хозяев нет. Прилечь до утра?", [{ label: "Спать до утра", go: () => { end(); this.rest(); } }, { label: "Не сейчас", go: end }]); break;
      case "well": this.ask("Колодец", "Ручной насос", null, stageOf(s, "courier") >= 5 ? "Насос стучит на каждом четвёртом такте. Вода холодная и пахнет железом. Лучшая вода за неделю." : "Рычаг ходит вхолостую. На дне темно и сухо.", stageOf(s, "courier") >= 5 ? [{ label: "Напиться", note: "+15 здоровья", go: () => { end(); s.hp = Math.min(derive(s).maxHp, s.hp + 15); sound.sfx("heal"); this.emit(); } }, { label: "Отойти", go: end }] : [{ label: "Отойти", go: end }]); break;
      case "altar": this.ask("Алтарь", "Местный храм", null, "Свечи горят ровно. Латунное солнце смотрит мимо вас.", [{ label: "Постоять молча", note: "+10 энергии", go: () => { end(); s.en = Math.min(derive(s).maxEn, s.en + 10); sound.sfx("heal"); this.emit(); } }, { label: "Отойти", go: end }]); break;
      case "terminal": { const d = derive(s), wait = s.flags.scan && s.flags.scan > s.clock; this.ask("Лечебный терминал", "Собственность Империи", null, `Осмотр: здоровье ${Math.floor(s.hp)} из ${d.maxHp}, энергия ${Math.floor(s.en)} из ${d.maxEn}. ${wait ? "Бесплатная процедура уже использована. Приходите завтра." : "Положена одна бесплатная процедура в сутки."}`, wait ? [{ label: "Отойти", go: end }] : [{ label: "Пройти процедуру", note: "+30 здоровья", go: () => { end(); s.flags.scan = s.clock + 1440; s.hp = Math.min(d.maxHp, s.hp + 30); sound.sfx("heal"); this.emit(); } }, { label: "Отойти", go: end }]); break; }
      case "wreck": {
        const q = stageOf(s, "courier");
        if (q <= 2) this.ask("Разбитый вездеход", "Место крушения", null, "Кабина пробита, груз под брезентом. Следы свежие. За камнями щёлкает затвор.", [{ label: "Принять бой", go: () => { end(); this.fight([{ id: "marauder", level: 1 }, { id: "hound", level: 1 }, { id: "hound", level: 1 }], { win: () => { this.event("wreck"); if (stageOf(s, "courier") < 3) this.stage("courier", 3); this.log("Мародёры разбиты. Осмотрите вездеход.", "quest"); } }); } }, { label: "Отступить", go: end }]);
        else if (q === 3) this.ask("Разбитый вездеход", "Груз курьера", null, "Под брезентом силовой элемент в промасленной бумаге. Под ним чёрный ящик с сургучной печатью. В накладной о нём ни слова. Курьера нигде нет, следы уходят к арке в скале.", [{ label: "Забрать груз", go: () => { end(); this.give("cell"); this.give("box"); this.give("waybill"); this.stage("courier", 4); this.score(150, "Груз курьера"); } }]);
        else this.ask("Разбитый вездеход", "", null, "Пусто. Брезент хлопает на ветру.", [{ label: "Отойти", go: end }]);
        break;
      }
      case "lift": this.ask("Подъёмник", `Руины, ярус ${s.floor}`, null, "Цепь уходит вверх, в серый свет. Подъёмник работает с любого яруса.", [{ label: "Подняться на поверхность", go: () => { end(); this.fade = { k: 0, dir: 1, then: () => { s.floor = 0; this.enter("waste", "arch"); this.autosave(); } }; sound.sfx("door"); } }, { label: "Остаться", go: end }]); break;
      case "stairs": {
        const guard = this.actors.find((a) => a.spawn?.keeper);
        if (guard) { this.log("Спуск охраняют. Сначала победите хранителя яруса.", "bad"); sound.sfx("no"); break; }
        this.ask("Спуск", `Ярус ${s.floor + 1}`, null, `Ступени уходят ниже. Противники там ${4 + s.floor} уровня, за победы дают больше очков. На ярусах раны не заживают сами.`, [{ label: "Спуститься", go: () => { end(); this.descend(s.floor + 1); } }, { label: "Остаться", go: end }]); break;
      }
      default:
    }
  }

  /* ================= разговоры ================= */
  ask(who: string, role: string, portrait: PortraitName | null, text: string, opts: TalkOpt[]) { const last = opts[opts.length - 1]; if (last && last.exit === undefined) last.exit = true; this.talk = { who, role, portrait, text, opts, key: this.seq++ }; this.keys.clear(); this.stick = { x: 0, y: 0 }; this.emit(); }
  closeTalk() { this.talk = null; const f = this.later; this.later = null; f?.(); this.emit(); }
  private openTalk(n: NpcDef) { const d = DIALOGUES[n.id]; if (d) this.node(n, d.start(this.s)); }
  private node(n: NpcDef, id: string) {
    const d = DIALOGUES[n.id], q = d.nodes[id]; if (!q) { this.closeTalk(); return; }
    const s = this.s, text = typeof q.say === "function" ? q.say(s) : q.say; q.run?.(this); if (this.fade.dir > 0) { this.talk = null; this.emit(); return; }
    const st = derive(s).stats, names: Record<StatId, string> = { might: "Сила", agility: "Ловкость", endurance: "Стойкость", intellect: "Интеллект", will: "Воля" };
    const opts = (q.opts ?? [{ t: "До встречи." }]).filter((o) => !o.if || o.if(s)).map<TalkOpt>((o) => ({
      label: o.t, note: o.need ? `${names[o.need.stat]} ${o.need.min}` : o.cost ? `${o.cost} кр.` : undefined, off: (!!o.need && st[o.need.stat] < o.need.min) || (!!o.cost && s.crowns < o.cost), exit: !o.to && !o.run,
      go: () => { if (o.cost) this.pay(-o.cost); o.run?.(this); if (o.to) this.node(n, o.to); else if (this.panel !== "shop" || !this.talk) this.closeTalk(); else this.closeTalk(); },
    }));
    this.ask(n.name, n.role, n.portrait, text, opts);
    if (this.talk && !n.portrait) this.talk.look = n.look;
  }
  private guestTalk(g: Guest) { this.ask(g.name, `${CLASS[g.classId]?.name ?? "Путник"}, ${g.level} уровень`, null, `Ещё один постоялец с большой дороги. ${g.floor > 0 ? `Лучший спуск в руины: ярус ${g.floor}.` : "В руинах пока не видели."} В летописи: ${g.score} ${plural(g.score, "очко", "очка", "очков")}.`, [{ label: "Кивнуть", go: () => this.closeTalk() }]); }

  /* ================= GameApi: предметы, деньги, опыт ================= */
  log(text: string, tone: LogTone = "plain") { this.lines = [...this.lines.slice(-39), { id: this.seq++, text, tone }]; this.emit(); }
  toast(title: string, text: string, icon: IconName) { const id = this.seq++; this.toasts = [...this.toasts.slice(-2), { id, title, text, icon }]; window.setTimeout(() => { this.toasts = this.toasts.filter((t) => t.id !== id); this.emit(); }, 4200); this.emit(); }
  has(id: string, n = 1) { return count(this.s, id) >= n; }
  give(id: string, n = 1) {
    const it = ITEM[id]; if (!it) return; const e = this.s.inv.find((i) => i.id === id); if (e) e.n += n; else this.s.inv.push({ id, n });
    if (it.use && !this.s.belt.includes(id)) { const k = this.s.belt.indexOf(null); if (k >= 0) this.s.belt[k] = id; }
    sound.sfx("pick"); this.log(`Получено: ${it.name}${n > 1 ? ` ×${n}` : ""}`, "good"); this.collected(id, n);
  }
  take(id: string, n = 1) { if (!this.has(id, n)) return false; const e = this.s.inv.find((i) => i.id === id)!; e.n -= n; if (e.n <= 0) { this.s.inv = this.s.inv.filter((i) => i !== e); this.s.belt = this.s.belt.map((b) => (b === id ? null : b)); } this.emit(); return true; }
  pay(n: number) { this.s.crowns = Math.max(0, this.s.crowns + n); sound.sfx("coin"); if (n > 0) this.log(`Получено крон: ${n}`, "gold"); else if (n < 0) this.log(`Потрачено крон: ${-n}`); }
  rep(f: FactionId, n: number) { this.s.rep[f] = clamp(this.s.rep[f] + n, -10, 10); this.log(`${FACTIONS[f]}: отношение ${n > 0 ? "лучше" : "хуже"} (${n > 0 ? "+" : ""}${n})`, n > 0 ? "good" : "bad"); }
  flag(k: string, v = 1) { this.s.flags[k] = v; }
  score(n: number, why?: string) { this.s.score += Math.round(n); if (why) this.log(`Очки +${Math.round(n)}. ${why}`, "gold"); storeBest(this.s.score); this.best = Math.max(this.best, this.s.score); this.emit(); }
  xp(n: number) {
    const s = this.s; s.xp += Math.round(n);
    while (s.xp >= xpNeed(s.level)) {
      s.xp -= xpNeed(s.level); s.level++; s.points += 3; const d = derive(s); s.hp = d.maxHp; s.en = d.maxEn; sound.sfx("level"); this.score(100 * s.level); this.toast(`Уровень ${s.level}`, "3 очка характеристик ждут в листе героя", "sunAmulet");
      for (const a of CLASS[s.classId]?.abilities ?? []) if (a.level === s.level) this.log(`Открыт приём «${ABILITY[a.id].name}»`, "quest");
    }
    this.emit();
  }
  shop(id: string) { this.shopId = id; this.panel = "shop"; this.emit(); }
  price(id: string, sell: boolean) { const sh = SHOPS[this.shopId], p = ITEM[id].price; /* караванщик знает цену всему: продаёт на десятую дороже, покупает на десятую дешевле */ const trader = this.s.classId === "caravaneer"; if (sell) return Math.max(1, Math.floor(p * sh.rate * (trader ? 1.1 : 1))); const k = 1 - (trader ? 0.1 : 0) - clamp(this.s.rep[sh.faction], -4, 4) * 0.04 + (sh.id === "hoarse" && this.s.flags.pip === 4 ? 0.2 : 0); return Math.max(1, Math.round(p * k)); }
  buy(id: string) { const p = this.price(id, false); if (this.s.crowns < p) { sound.sfx("no"); this.log("Не хватает крон.", "bad"); return; } this.pay(-p); this.give(id); }
  sell(id: string) { const p = this.price(id, true); if (this.take(id)) this.pay(p); }
  heal() { const d = derive(this.s); this.s.hp = d.maxHp; sound.sfx("heal"); this.log("Здоровье восстановлено.", "good"); }
  recharge() { this.s.en = derive(this.s).maxEn; sound.sfx("heal"); this.log("Энергия восстановлена.", "good"); }
  tune() { this.s.tune++; sound.sfx("dig"); this.score(60); this.log("Оружие подогнано: урон выше.", "good"); }
  rest() {
    this.talk = null; this.panel = null;
    this.fade = { k: 0, dir: 1, then: () => { const s = this.s, d = derive(s), day = Math.floor(s.clock / 1440); s.clock = (s.clock % 1440 < 420 ? day : day + 1) * 1440 + 420; s.hp = d.maxHp; s.en = d.maxEn; const { x, y, dir } = this.hero; this.enter(s.loc, "", { x, y, dir }); this.log("Утро. Здоровье и энергия восстановлены.", "good"); sound.sfx("heal"); this.autosave(); } };
  }

  /* ================= задания ================= */
  active(id: string) { const q = this.s.quests[id]; return q && !q.done ? QUEST[id].stages[q.stage] : null; }
  start(id: string) { if (this.s.quests[id]) return; this.s.quests[id] = { stage: 0, n: 0, done: false }; sound.sfx("quest"); this.toast("Новое задание", QUEST[id].title, "letter"); this.log(`Задание: ${QUEST[id].title}`, "quest"); const g = this.active(id)?.goal; if (g?.type === "collect") this.collected(g.target, 0); if (g?.type === "floor" && this.s.maxFloor >= Number(g.target)) this.next(id); this.autosave(); }
  stage(id: string, n: number) { const q = this.s.quests[id]; if (!q || q.done || q.stage >= n) return; q.stage = n; q.n = 0; sound.sfx("quest"); this.toast(QUEST[id].title, QUEST[id].stages[n].text, "letter"); this.autosave(); }
  private next(id: string) { const q = this.s.quests[id]; if (q && q.stage + 1 < QUEST[id].stages.length) this.stage(id, q.stage + 1); else this.finish(id); }
  finish(id: string) {
    const q = this.s.quests[id], d = QUEST[id]; if (!q || q.done) return; q.done = true; sound.sfx("quest"); this.toast("Задание выполнено", d.title, "sunAmulet"); this.log(d.outro, "quest");
    if (d.reward.crowns) this.pay(d.reward.crowns); for (const [i, n] of d.reward.items ?? []) this.give(i, n); this.score(d.reward.score, d.title); this.xp(d.reward.xp); this.autosave();
    if (id === "courier") this.later = () => this.ask("Поселение", "Неделю спустя", null, `${EPILOGUE[this.s.flags.box] ?? "Насос стучит, и к этому стуку уже привыкли."}\n\nНикто не спас мир. Зато у вас есть комната, немного крон и дорога в любую сторону. Дальше решаете вы: люди ждут помощи, на доске висят подряды, а в руинах горит свет.`, [{ label: "Жить дальше", go: () => this.closeTalk() }]);
  }
  event(name: string) { for (const q of QUESTS) { const st = this.active(q.id); if (st?.goal.type === "event" && st.goal.target === name) this.bump(q.id, 1, st.goal.count ?? 1); } }
  private bump(id: string, n: number, need: number) { const q = this.s.quests[id]; q.n += n; if (q.n >= need) this.next(id); else this.emit(); }
  private collected(item: string, n: number) {
    for (const q of QUESTS) { const st = this.active(q.id); if (st?.goal.type === "collect" && st.goal.target === item) { const have = count(this.s, item), need = st.goal.count ?? 1; this.s.quests[q.id].n = Math.min(have, need); if (have >= need) this.next(q.id); } }
    const c = this.s.contract; if (c?.kind === "collect" && c.target === item) c.got = Math.min(c.need, c.got + n);
  }
  private killed(id: string) {
    this.s.kills++; for (const q of QUESTS) { const g = this.active(q.id)?.goal; if (g?.type === "kill" && (g.target === "*" || g.target === id) && (!g.where || g.where === this.s.loc)) this.bump(q.id, 1, g.count ?? 1); }
    const c = this.s.contract; if (c?.kind === "kill" && c.target === id) c.got = Math.min(c.need, c.got + 1);
  }
  /** Доска подрядов: каждый новый подряд дороже и труднее. */
  contract() {
    const s = this.s, c = s.contract, end = () => this.closeTalk(), what = (q: NonNullable<typeof c>) => (q.kind === "kill" ? `Победить: ${FOE[q.target].name}, ${q.need} шт.` : `Собрать: ${ITEM[q.target].name}, ${q.need} шт.`);
    if (c && c.got >= c.need) { this.ask("Доска подрядов", "Подряд выполнен", null, `${what(c)} Печать стоит, расчёт на месте.`, [{ label: "Получить плату", note: `${c.crowns} кр.`, go: () => { s.contract = null; s.contracts++; end(); this.pay(c.crowns); this.score(c.score, "Подряд"); this.xp(c.xp); this.autosave(); } }]); return; }
    if (c) { this.ask("Доска подрядов", "Подряд в работе", null, `${what(c)} Сделано: ${c.got} из ${c.need}.`, [{ label: "Продолжаю", go: end }, { label: "Отказаться от подряда", go: () => { s.contract = null; end(); this.log("Подряд снят."); } }]); return; }
    const l = s.level + s.contracts, foes = l < 3 ? ["hound", "marauder"] : l < 5 ? ["marauder", "crawler", "drone", "slug"] : ["drone", "slug", "automaton", "wraith", "guardian"], res = l < 3 ? ["ore", "herbs", "scrap"] : ["ore", "shard", "scrap", "mushroom"];
    const make = (kind: "kill" | "collect") => ({ kind, target: pick(kind === "kill" ? foes : res), need: Math.min(6, 2 + Math.floor(l / 3)), got: 0, crowns: 20 + l * 8 + (kind === "kill" ? 8 : 0), xp: 24 + l * 12, score: 80 + l * 25 }), a = make("kill"), b = make("collect");
    this.ask("Доска подрядов", `Закрыто подрядов: ${s.contracts}`, null, "Среди имперских указов висят листки попроще. Платят по факту, спрашивают мало.", [a, b].map<TalkOpt>((q) => ({ label: what(q), note: `${q.crowns} кр.`, go: () => { s.contract = q; end(); sound.sfx("quest"); this.log(`Подряд взят. ${what(q)}`, "quest"); this.autosave(); } })).concat({ label: "Ничего не брать", go: end }));
  }
  /** Что показывать в трекере: текст текущей цели. */
  tracked() { const id = QUESTS.find((q) => this.active(q.id))?.id; if (!id) return null; const st = this.active(id)!, q = this.s.quests[id]; return { id, title: QUEST[id].title, text: st.text, n: q.n, need: st.goal.count ?? 0 }; }
  /** Точка текущей цели на этой карте либо выход, который ведёт к ней. */
  marker(): { x: number; y: number } | null {
    const t = this.tracked(); if (!t) return null; const g = this.active(t.id)!.goal; let loc = "", at: { x: number; y: number } | null = null;
    if (g.type === "talk") { const a = this.actors.find((q) => q.id === g.target); if (a) return { x: a.x, y: a.y - 52 }; const n = NPC[g.target]; loc = isNight(this.s.clock) && n.nightHome ? n.nightHome.loc : n.loc; }
    else if (g.target === "wreck" || g.target === "cargo") { loc = "waste"; const p = this.map.props.find((q) => q.use === "wreck"); if (p) at = { x: p.x, y: p.y - 66 }; }
    else if (g.type === "collect") loc = "waste"; else if (g.where) loc = g.where; else if (g.type === "floor" || g.target === "gatekeeper") loc = "ruins"; else return null;
    if (at) return at; if (loc === this.s.loc) return null;
    const home = (l: string) => (l === "ruins" ? "waste" : "town"), hop = this.s.loc === "town" ? (loc === "ruins" ? "waste" : loc) : this.s.loc === "waste" && loc === "ruins" ? "ruins" : home(this.s.loc), e = this.map.exits.find((q) => q.to === hop); return e ? { x: e.x + e.w / 2, y: e.y - 6 } : null;
  }
  questSign(id: string): "!" | "?" | null { for (const q of QUESTS) { if (q.giver === id && q.offered(this.s)) return "!"; const st = this.active(q.id); if ((st?.goal.type === "talk" && st.goal.target === id) || st?.goal.ask?.some(([who, f]) => who === id && !this.s.flags[f])) return "?"; } return null; }

  /* ================= инвентарь ================= */
  equip(id: string) { const it = ITEM[id]; if (!it?.slot || !this.take(id)) return; const old = this.s.equip[it.slot]; this.s.equip[it.slot] = id; if (old) this.s.inv.push(...(this.s.inv.some((i) => i.id === old) ? (this.s.inv.find((i) => i.id === old)!.n++, []) : [{ id: old, n: 1 }])); this.refit(); }
  unequip(slot: Slot) { const id = this.s.equip[slot]; if (!id) return; this.s.equip[slot] = null; const e = this.s.inv.find((i) => i.id === id); if (e) e.n++; else this.s.inv.push({ id, n: 1 }); this.refit(); }
  private refit() { const d = derive(this.s); this.s.hp = Math.min(this.s.hp, d.maxHp); this.s.en = Math.min(this.s.en, d.maxEn); if (this.hero) this.hero.look = heroLook(this.s); sound.sfx("ok"); this.emit(); }
  use(id: string) {
    const u = ITEM[id]?.use, d = derive(this.s), s = this.s; if (!u || !this.has(id)) return; if (u.throw) { this.log("Это бросают в бою.", "bad"); sound.sfx("no"); return; }
    if ((!u.hp || s.hp >= d.maxHp) && (!u.en || s.en >= d.maxEn)) { this.log("Сейчас это не нужно."); return; }
    this.take(id); s.hp = Math.min(d.maxHp, s.hp + (u.hp ?? 0)); s.en = Math.min(d.maxEn, s.en + (u.en ?? 0)); sound.sfx("heal"); this.log(`${ITEM[id].name}: использовано.`, "good");
  }
  toBelt(id: string) { const b = this.s.belt, at = b.indexOf(id); if (at >= 0) b[at] = null; else { const k = b.indexOf(null); b[k >= 0 ? k : 3] = id; } sound.sfx("tick"); this.emit(); }
  drop(id: string) { if (ITEM[id].kind === "quest") return; this.take(id); sound.sfx("back"); }
  raise(st: StatId) { if (this.s.points <= 0) return; this.s.points--; this.s.stats[st]++; sound.sfx("ok"); this.emit(); }

  /* ================= бой ================= */
  fight(foes: { id: string; level: number }[], o: { spawn?: FoeSpawn; boss?: boolean; win?: () => void }) {
    const s = this.s; this.hero.moving = false; this.hero.path = []; this.goal = null; this.target = null; this.gather = null; this.keys.clear(); this.stick = { x: 0, y: 0 };
    const setup: BattleSetup = { foes, theme: this.map.theme, boss: !!o.boss, canFlee: !o.boss && !o.win, weather: s.weather, mult: s.loc === "ruins" ? 1 + (s.floor - 1) * 0.25 : 1 };
    s.hp = Math.max(1, Math.floor(s.hp)); s.en = Math.floor(s.en); sound.sfx("charge");
    this.onWin = () => { if (o.spawn) { s.spent[o.spawn.key] = s.loc === "ruins" ? 1e12 : s.clock + 900; this.actors = this.actors.filter((a) => a.spawn !== o.spawn); } o.win?.(); };
    this.battle = new Battle(s, setup, {
      changed: this.emit, sfx: (n) => sound.sfx(n), shake: (n) => { if (this.settings.shake && !this.calm) this.shake = Math.max(this.shake, n); }, spend: (id) => { this.take(id); },
      over: (r, b) => { s.hp = Math.max(1, b.hero.hp); s.en = b.hero.en; if (r === "won" && b.reward) { const w = b.reward; for (const u of b.units) if (u.foe) this.killed(u.foe.id); this.score(w.score); if (w.crowns) this.s.crowns += w.crowns; for (const [i, n] of w.items) this.give(i, n); this.xp(w.xp); } if (r === "lost") { sound.play(""); sound.sfx("lose"); } this.emit(); },
    });
    if (!s.flags.tutor) { s.flags.tutor = 1; this.battle.say(this.touch ? "Шаг стоит 1 ОД, удар 3 ОД. Первое касание клетки показывает прогноз, второе действует." : "Шаг стоит 1 ОД, удар 3 ОД. Выберите клетку или противника. Конец хода: F."); }
    this.view = new BattleView(this.battle); sound.play(o.boss ? "boss" : "battle"); this.resize(); this.emit();
  }
  /** Закрывает итог боя и возвращает на карту. */
  leaveBattle() {
    const b = this.battle; if (!b || !["won", "lost", "fled"].includes(b.phase)) return; const s = this.s; this.battle = null; this.view = null; this.resize();
    if (b.phase === "won") { const f = this.onWin; this.onWin = null; sound.play(this.map.music); f?.(); this.autosave(); }
    else if (b.phase === "fled") { sound.play(this.map.music); for (const a of this.actors) if (a.kind === "foe" && Math.hypot(a.x - this.hero.x, a.y - this.hero.y) < 60) { a.greetT = 6; a.chase = false; } this.log("Вы оторвались от погони."); }
    else { const lost = Math.floor(s.crowns * 0.12); s.crowns -= lost; s.floor = 0; this.fade = { k: 1, dir: -1, then: null }; s.clock += 240; this.enter("clinic", "door"); s.hp = Math.round(derive(s).maxHp * 0.5); s.en = Math.round(derive(s).maxEn * 0.5); this.ask("Илва Ренн", "Доктор", "doctor", `Очнулись. Вас принёс Дорн и ничего не объяснил.${lost ? ` За бинты я взяла ${lost} ${plural(lost, "крону", "кроны", "крон")}.` : ""} В следующий раз уходите раньше, чем падаете.`, [{ label: "Постараюсь", go: () => this.closeTalk() }]); this.autosave(); }
    this.emit();
  }

  /* ================= ввод ================= */
  private keyDown(e: KeyboardEvent) {
    sound.unlock(); if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code;
    const same: Record<string, Panel> = { KeyI: "inventory", KeyC: "hero", KeyJ: "journal", KeyM: "map" };
    if (this.screen === "play" && this.panel && same[c] === this.panel && !e.repeat) { this.open(null); return; }
    if (this.screen !== "play" || this.talk || this.panel) return;
    if (this.battle) { this.battleKey(e); return; }
    if (/^(Arrow|Space|Key[WASD]|Tab)/.test(c)) e.preventDefault();
    if (e.repeat) return; this.keys.add(c);
    const open: Record<string, Panel> = { KeyI: "inventory", KeyC: "hero", KeyJ: "journal", KeyM: "map", Escape: "menu" };
    if (open[c]) { e.preventDefault(); this.open(open[c]); return; }
    if (c === "KeyE" || c === "Space" || c === "Enter") { e.preventDefault(); this.action(); }
    if (/^Digit[1-4]$/.test(c)) { const id = this.s.belt[Number(c[5]) - 1]; if (id) this.use(id); }
  }
  open(p: Panel | null) { this.panel = p; this.keys.clear(); this.stick = { x: 0, y: 0 }; sound.sfx(p ? "ok" : "back"); this.emit(); }
  private battleKey(e: KeyboardEvent) {
    const b = this.battle!, c = e.code, mv: Record<string, [number, number]> = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
    if (["won", "lost", "fled"].includes(b.phase)) return;
    if (mv[c]) { e.preventDefault(); b.cursor = { x: clamp(b.cursor.x + mv[c][0], 0, 9), y: clamp(b.cursor.y + mv[c][1], 0, 5) }; sound.sfx("tick"); this.emit(); return; }
    if (e.repeat) return;
    if (c === "Enter" || c === "Space" || c === "KeyE") { if (e.target instanceof HTMLButtonElement && c !== "KeyE") e.target.blur(); e.preventDefault(); void b.act(b.cursor.x, b.cursor.y); }
    else if (c === "Tab" || c === "KeyQ") { e.preventDefault(); b.cycle(e.shiftKey ? -1 : 1); }
    else if (c === "KeyF") void b.endTurn(); else if (c === "KeyR") void b.flee();
    else if (c === "Escape") { b.item = null; b.ability = "strike"; this.emit(); }
    else if (/^Digit[1-5]$/.test(c)) { const q = b.skills[Number(c[5]) - 1]; if (q) b.choose(q.a.id); }
    else if (/^Digit[6-9]$/.test(c)) { const id = this.s.belt[Number(c[5]) - 6]; if (id) b.chooseItem(id); }
  }
  private toView(cx: number, cy: number) { const k = this.dpr / this.zoom; return { x: cx * k, y: cy * k }; }
  pointer(cx: number, cy: number, kind: "down" | "move", mouse: boolean) {
    if (this.screen !== "play" || this.panel || this.talk || this.fade.dir > 0) return; const p = this.toView(cx, cy);
    if (this.battle && this.view) {
      const c = this.view.cellAt(p.x, p.y), b = this.battle; if (c.x < 0 || c.y < 0 || c.x > 9 || c.y > 5 || b.phase !== "hero") return;
      if (kind === "move") { if (mouse && (c.x !== b.cursor.x || c.y !== b.cursor.y)) { b.cursor = c; } return; }
      // на сенсорном экране первое касание показывает прогноз, второе подтверждает
      if (!mouse && !(this.armed && this.armed.x === c.x && this.armed.y === c.y)) { this.armed = c; b.cursor = c; sound.sfx("tick"); this.emit(); return; }
      this.armed = null; void b.act(c.x, c.y); return;
    }
    if (kind !== "down") return; const x = p.x + this.cam.x, y = p.y + this.cam.y; let hit: Target | null = null, top = 1e9;
    for (const t of this.targets()) { const w = t.kind === "prop" ? (t.p.solid?.w ?? 24) / 2 + 6 : 13, h = t.kind === "node" ? 28 : 40; if (Math.abs(x - t.x) < w && y < t.y + 8 && y > t.y - h) { const d = Math.hypot(x - t.x, y - t.y + 12); if (d < top) { top = d; hit = t; } } }
    this.gather = null; this.hinted = true;
    if (hit) { if (Math.hypot(hit.x - this.hero.x, (hit.y - this.hero.y) * 1.15) <= this.reach(hit)) { this.interact(hit); return; } this.after = hit; this.goal = { x: hit.x, y: hit.y, t: 0 }; this.hero.path = this.findPath(this.hero.x, this.hero.y, hit.x, hit.y + 12); }
    else { this.after = null; const door = this.map.props.find((q) => q.door && Math.abs(x - q.x) < 18 && y < q.y && y > q.y - 40), gx = door ? door.x : x, gy = door ? door.y - 6 : y; this.hero.path = this.findPath(this.hero.x, this.hero.y, gx, gy); this.goal = this.hero.path.length ? { x: gx, y: gy, t: 0 } : null; }
  }

  /* ================= отрисовка ================= */
  camAt() { const W = this.map.w * 16, H = this.map.h * 16, f = (v: number, size: number, max: number) => (max <= size ? (max - size) / 2 : clamp(v - size / 2, 0, max - size)); return { x: f(this.hero.x, this.vw, W), y: f(this.hero.y - 12 + (this.touch && this.vh > this.vw ? 26 : 0), this.vh, H + (this.touch && this.vh > this.vw ? 70 : 0)) }; }
  private render(dt: number) {
    const ctx = this.ctx; if (!ctx) return; const { vw, vh } = this;
    if (this.screen !== "play" || !this.map) { ctx.clearRect(0, 0, vw, vh); this.weather.set("ash"); this.weather.update(dt, vw, vh, 0, 0, this.calm); this.weather.draw(ctx, vw, vh, 0, 0); return; }
    ctx.save(); if (this.shake > 0.3) ctx.translate(Math.round((Math.random() - 0.5) * this.shake), Math.round((Math.random() - 0.5) * this.shake));
    const k = this.zoom / this.dpr >= 2.2 ? 1 : 2;
    if (this.battle && this.view) { const u = this.dpr / this.zoom; this.view.layout(vw, vh, this.insets.top * u, this.insets.bottom * u); if (this.settings.weather) { if (this.weather.update(dt, vw, vh, 0, 0, this.calm)) sound.sfx("thunder"); } this.view.draw(ctx, vw, vh, this.weather, k); }
    else {
      const c = this.camAt(), q = 1 - Math.exp(-dt * 9), ox = Math.round(this.cam.x), oy = Math.round(this.cam.y); this.cam.x += (c.x - this.cam.x) * q; this.cam.y += (c.y - this.cam.y) * q;
      if (this.settings.weather && this.weather.update(dt, vw, vh, Math.round(this.cam.x) - ox, Math.round(this.cam.y) - oy, this.calm)) sound.sfx("thunder"); drawWorld(ctx, this, k);
    }
    ctx.restore();
    if (this.fade.dir) { const n = Math.ceil(vh / 10); ctx.fillStyle = "#07060c"; for (let i = 0; i < n; i++) { const e = clamp(this.fade.k * 1.6 - (Math.abs(i - n / 2) / n) * 1.2, 0, 1), w = Math.ceil((vw / 2) * e); ctx.fillRect(0, i * 10, w, 10); ctx.fillRect(vw - w, i * 10, w, 10); } }
  }

  /* ================= летопись ================= */
  async publish(): Promise<string> {
    const s = this.s;
    try {
      const r = await fetch(`${BASE}/api/hall`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: s.id, name: s.name, raceId: s.raceId, classId: s.classId, level: s.level, floor: s.maxFloor, score: s.score, kills: s.kills, look: heroLook(s) }) });
      if (!r.ok) { const d = (await r.json().catch(() => ({}))) as { error?: string }; return d.error ?? "Летопись не ответила. Попробуйте позже."; } sound.sfx("quest"); return "";
    } catch { return "Нет связи с летописью. Результат останется в сохранении."; }
  }
}

export { C as CELL };
export const game = new Game();
// Для отладки и проверок: в консоли браузера игра доступна как window.imperium.
if (typeof window !== "undefined") (window as unknown as { imperium?: Game }).imperium = game;
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") (window as unknown as { __game: Game }).__game = game;
