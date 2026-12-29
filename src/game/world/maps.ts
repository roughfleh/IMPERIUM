import { rng } from "../core/formulas";
import { ruinsGroup } from "../data/foes";
import { FRAMES } from "../render/atlas";
import { noise, T } from "../render/ground";
import type { Dir, FoeSpawn, MapData, Prop } from "../types";

export const GROUND = { cobble: 0, mud: 1, ash: 2, cracked: 3, mine: 4, slab: 5, wood: 6, iron: 7, temple: 8 } as const;
const WALL = { cliff: 0, mine: 1, ancient: 2, brick: 3, timber: 4, iron: 5, clinic: 6, gothic: 7 } as const;
const AMBER = "#ffb14a", TEAL = "#4fe0c4";

class Builder {
  m: MapData;
  private carve: [number, number, number, number][] = [];
  constructor(id: string, name: string, w: number, h: number, ground: number, o: Partial<MapData>) {
    this.m = {
      id, name, w, h, ground: new Uint8Array(w * h).fill(ground), wall: new Uint8Array(w * h), block: new Uint8Array(w * h * 4),
      wallTex: WALL.brick, rough: false, props: [], nodes: [], foes: [], exits: [], spots: {}, areas: [], lamps: [], outdoor: false, dark: null, theme: "town", music: "town", weathers: ["clear"], ...o,
    };
  }
  in(x: number, y: number) { return x >= 0 && y >= 0 && x < this.m.w && y < this.m.h; }
  g(x: number, y: number, w: number, h: number, v: number) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.in(i, j)) this.m.ground[j * this.m.w + i] = v; }
  wall(x: number, y: number, w: number, h: number, v = 1) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.in(i, j)) this.m.wall[j * this.m.w + i] = v; }
  isWall(x: number, y: number) { return !this.in(x, y) || this.m.wall[y * this.m.w + x] === 1; }
  prop(sprite: string, x: number, y: number, o: Partial<Prop> = {}) { this.m.props.push({ sprite, x: Math.round(x * T), y: Math.round(y * T), ...o }); return this; }
  solid(sprite: string, x: number, y: number, w: number, h = 8, o: Partial<Prop> = {}) { return this.prop(sprite, x, y, { solid: { w, h }, ...o }); }
  spot(k: string, x: number, y: number, dir: Dir) { this.m.spots[k] = { x: Math.round(x * T), y: Math.round(y * T), dir }; }
  area(name: string, x: number, y: number, w: number, h: number) { this.m.areas.push({ name, x: x * T, y: y * T, w: w * T, h: h * T }); }
  lamp(x: number, y: number) { this.solid("lamp", x, y, 10, 6); }
  /** Здание: дверь находится над клеткой (dx, dy), вход ведёт в локацию to. */
  building(sprite: keyof typeof FRAMES, dx: number, dy: number, to: string, label: string) {
    const f = FRAMES[sprite];
    this.prop(sprite, dx + 0.5, dy, { solid: { w: f.w - 6, h: f.h - 34 }, label, door: { to, at: "door" } });
    this.carve.push([dx * T, (dy - 1) * T, T, T]);
    this.m.exits.push({ x: dx * T, y: dy * T - 13, w: T, h: 13, to, at: "door", label });
    this.spot("from:" + to, dx + 0.5, dy + 0.7, 0);
  }
  /** Прокладывает широкий проход по ломаной. */
  path(pts: [number, number][], radius: number, ground?: number) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n;
        for (let j = Math.floor(y - radius); j <= y + radius; j++) for (let q = Math.floor(x - radius); q <= x + radius; q++) if (this.in(q, j) && Math.hypot(q - x, j - y) <= radius + 0.3) { this.m.wall[j * this.m.w + q] = 0; if (ground !== undefined && Math.hypot(q - x, j - y) <= 1.3) this.m.ground[j * this.m.w + q] = ground; }
      }
    }
  }
  /** Убирает стены тоньше трёх клеток: у них не поместится лицевая сторона. */
  thicken() {
    const { w, h, wall } = this.m;
    for (let x = 0; x < w; x++) for (let y = 0; y < h; ) {
      if (!wall[y * w + x]) { y++; continue; }
      let n = 0; while (y + n < h && wall[(y + n) * w + x]) n++;
      if (n < 3 && y > 0 && y + n < h) for (let k = 0; k < n; k++) wall[(y + k) * w + x] = 0;
      y += n;
    }
  }
  done(): MapData {
    const { w, h, wall, block, props } = this.m, W = w * 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (wall[y * w + x]) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) block[(y * 2 + j) * W + x * 2 + i] = 1;
    const mark = (x0: number, y0: number, ww: number, hh: number, v: number) => { for (let j = Math.floor(y0 / 8); j < (y0 + hh) / 8; j++) for (let i = Math.floor(x0 / 8); i < (x0 + ww) / 8; i++) if (i >= 0 && j >= 0 && i < W && j < h * 2) { const cx = i * 8 + 4, cy = j * 8 + 4; if (cx >= x0 && cx < x0 + ww && cy >= y0 && cy < y0 + hh) block[j * W + i] = v; } };
    for (const p of props) if (p.solid) mark(p.x - p.solid.w / 2, p.y - p.solid.h, p.solid.w, p.solid.h, 1);
    for (const c of this.carve) mark(c[0], c[1], c[2], c[3], 0);
    return this.m;
  }
}

/* ---------- поселение ---------- */
function town(): MapData {
  const b = new Builder("town", "Поселение", 56, 48, GROUND.ash, { outdoor: true, wallTex: WALL.brick, theme: "town", music: "town", weathers: ["ash", "clear", "rain", "fog", "ash"] });
  b.wall(0, 0, 56, 4); b.wall(0, 0, 2, 48); b.wall(54, 0, 2, 48); b.wall(0, 45, 56, 3);
  b.wall(54, 31, 2, 3, 0); b.wall(27, 45, 3, 3, 0);
  b.g(17, 14, 23, 15, GROUND.cobble); b.g(10, 13, 6, 3, GROUND.cobble); b.g(16, 14, 24, 2, GROUND.cobble); b.g(40, 13, 7, 3, GROUND.cobble); b.g(25, 13, 7, 2, GROUND.cobble);
  b.g(2, 31, 54, 3, GROUND.mud); b.g(27, 28, 3, 20, GROUND.mud); b.g(8, 28, 3, 4, GROUND.mud); b.g(46, 28, 3, 4, GROUND.mud); b.g(12, 15, 2, 17, GROUND.mud); b.g(43, 15, 2, 17, GROUND.mud);
  b.g(17, 34, 2, 8, GROUND.mud); b.g(37, 34, 2, 8, GROUND.mud); b.g(6, 34, 2, 8, GROUND.mud); b.g(48, 34, 2, 9, GROUND.mud); b.g(6, 41, 44, 2, GROUND.mud); b.g(15, 41, 26, 2, GROUND.cobble);
  b.building("inn", 12, 13, "inn", "Гостиница"); b.building("temple", 28, 13, "temple", "Храм"); b.building("office", 44, 13, "office", "Имперское представительство");
  b.building("workshop", 9, 28, "workshop", "Мастерская инженера"); b.building("clinic", 47, 28, "clinic", "Лечебница");
  b.building("shop", 17, 41, "shopA", "Лавка Оруша"); b.building("shop", 38, 41, "shopB", "Кузня Гренны");
  b.building("house", 7, 41, "house", "Жилой дом"); b.building("hull", 49, 42, "hull", "Железный дом");
  b.solid("statue", 28.5, 21.4, 28, 14).solid("well", 21.5, 24.6, 34, 16, { use: "well", label: "Колодец с насосом" }).solid("stall", 34.5, 21.4, 56, 12);
  b.solid("board", 24, 17.6, 40, 8, { use: "board", label: "Доска подрядов" });
  for (const [x, y] of [[19, 15.6], [37.5, 15.6], [19, 28], [37.5, 28], [15, 30.6], [41.5, 30.6], [25.6, 36], [31.6, 36], [51, 34.8], [4.5, 30.6], [25.6, 41], [11, 36]]) b.lamp(x, y);
  b.solid("gatePost", 53.6, 31, 24, 14).solid("gatePost", 53.6, 36, 24, 14).solid("gatePost", 25.8, 45.2, 24, 14).solid("gatePost", 31.2, 45.2, 24, 14);
  b.solid("crates", 4.2, 27.4, 34, 14).solid("barrels", 15, 27.6, 32, 10).solid("crates", 22.6, 40.4, 34, 14).solid("barrels", 33.4, 40.5, 32, 10).solid("crates", 41, 29, 34, 14).solid("barrels", 53, 44, 32, 10).solid("crates", 44, 44, 34, 14);
  for (const [x, y] of [[4, 18], [20, 11.6], [36, 11.2], [52.4, 19], [3.6, 36.6], [23.4, 37.6], [33.6, 44], [12.6, 44.2], [42.6, 38]]) b.solid("tree", x, y, 16, 8);
  b.spot("start", 28.5, 25, 3); b.spot("fromWaste", 52, 32.7, 1); b.spot("fromMine", 28.5, 43.6, 3);
  b.m.exits.push({ x: 55 * T, y: 31 * T, w: T, h: 48, to: "waste", at: "west", label: "Пепельная пустошь" }, { x: 27 * T, y: 47 * T, w: 48, h: T, to: "mine", at: "gate", label: "Старая шахта" });
  b.area("Гостиный двор", 2, 4, 15, 14); b.area("Имперский квартал", 40, 4, 14, 14); b.area("Храмовые ступени", 18, 4, 22, 11); b.area("Центральная площадь", 17, 15, 23, 14); b.area("Мастерские", 2, 19, 15, 13); b.area("Лечебница", 40, 19, 14, 12); b.area("Торговый ряд", 12, 34, 30, 9); b.area("Жилой ряд", 2, 34, 10, 10); b.area("Железный угол", 42, 34, 12, 11); b.area("Нижний тракт", 2, 31, 52, 3);
  return b.done();
}

/* ---------- помещения ---------- */
type Room = { id: string; name: string; w: number; h: number; floor: number; wall: number; music?: string; dark?: [number, number, number]; fill: (b: Builder) => void };
const ROOMS: Room[] = [
  { id: "inn", name: "Гостиница", w: 17, h: 13, floor: GROUND.wood, wall: WALL.timber, fill: (b) => { b.solid("counter", 4.5, 6.6, 62, 12).solid("shelf", 2.4, 4.4, 36, 12).solid("shelf", 6.8, 4.4, 36, 12).solid("bed", 11.4, 5.7, 34, 24, { use: "bed", label: "Кровать" }).solid("bed", 14.6, 5.7, 34, 24, { use: "bed", label: "Кровать" }).solid("table", 4, 10.2, 34, 12).solid("table", 13.4, 10.4, 34, 12).solid("barrels", 2.4, 8.4, 32, 8); b.m.lamps.push({ x: 8.5 * T, y: 4 * T, r: 90, color: AMBER }); } },
  { id: "clinic", name: "Лечебница", w: 14, h: 10, floor: GROUND.temple, wall: WALL.clinic, fill: (b) => { b.solid("bed", 2.6, 5.7, 34, 24).solid("bed", 5.4, 5.7, 34, 24).solid("terminal", 11.6, 5, 38, 14, { use: "terminal", label: "Лечебный терминал" }).solid("shelf", 8.6, 4.4, 36, 12); b.m.lamps.push({ x: 7 * T, y: 4 * T, r: 90, color: TEAL }, { x: 3 * T, y: 4 * T, r: 60, color: AMBER }); } },
  { id: "temple", name: "Храм", w: 17, h: 14, floor: GROUND.temple, wall: WALL.gothic, music: "temple", dark: [0.4, 0.36, 0.5], fill: (b) => { b.prop("rug", 8.5, 9.6, { flat: true }).solid("altar", 8.5, 5.6, 50, 20, { use: "altar", label: "Алтарь" }); for (const [x, y] of [[3.6, 8], [13.4, 8], [3.6, 10.4], [13.4, 10.4]]) b.solid("pew", x, y, 42, 10); b.m.lamps.push({ x: 2.5 * T, y: 4.4 * T, r: 60, color: AMBER }, { x: 14.5 * T, y: 4.4 * T, r: 60, color: AMBER }); } },
  { id: "workshop", name: "Мастерская", w: 15, h: 11, floor: GROUND.iron, wall: WALL.iron, fill: (b) => { b.solid("generator", 3.2, 6, 48, 20).solid("generator", 11.8, 6, 48, 20).solid("terminal", 7.5, 4.9, 38, 12).solid("crates", 12.6, 9.4, 34, 14).solid("barrels", 2.4, 9.4, 32, 10); b.m.lamps.push({ x: 7.5 * T, y: 5 * T, r: 100, color: AMBER }); } },
  { id: "office", name: "Имперское представительство", w: 16, h: 12, floor: GROUND.temple, wall: WALL.brick, fill: (b) => { b.prop("rug", 8, 9.4, { flat: true }).solid("counter", 8, 6.6, 62, 12).solid("shelf", 2.3, 4.4, 36, 12).solid("shelf", 4.8, 4.4, 36, 12).solid("shelf", 13.7, 4.4, 36, 12).solid("terminal", 11, 4.9, 38, 12); b.m.lamps.push({ x: 4 * T, y: 4 * T, r: 80, color: AMBER }, { x: 12 * T, y: 4 * T, r: 80, color: AMBER }); } },
  { id: "shopA", name: "Лавка Оруша", w: 13, h: 10, floor: GROUND.wood, wall: WALL.brick, fill: (b) => { b.solid("counter", 6.5, 6.5, 62, 12).solid("shelf", 2.3, 4.4, 36, 12).solid("shelf", 10.7, 4.4, 36, 12).solid("crates", 2.4, 8.3, 34, 12).solid("barrels", 10.8, 8.2, 32, 10); b.m.lamps.push({ x: 6.5 * T, y: 4 * T, r: 90, color: AMBER }); } },
  { id: "shopB", name: "Кузня Гренны", w: 13, h: 10, floor: GROUND.iron, wall: WALL.brick, fill: (b) => { b.solid("counter", 8, 6.5, 62, 12).solid("generator", 3, 5.9, 48, 18).solid("crates", 10.9, 8.4, 34, 12).solid("barrels", 2.2, 8.4, 32, 8); b.m.lamps.push({ x: 3 * T, y: 5 * T, r: 90, color: "#ff7a3a" }, { x: 9 * T, y: 4 * T, r: 70, color: AMBER }); } },
  { id: "house", name: "Жилой дом", w: 11, h: 9, floor: GROUND.wood, wall: WALL.timber, fill: (b) => { b.solid("bed", 2.4, 5.6, 34, 24, { use: "bed", label: "Чужая кровать" }).solid("shelf", 5.5, 4.4, 36, 12).solid("table", 8.4, 6.4, 34, 12); b.m.lamps.push({ x: 5 * T, y: 4 * T, r: 70, color: AMBER }); } },
  { id: "hull", name: "Железный дом", w: 13, h: 10, floor: GROUND.iron, wall: WALL.iron, dark: [0.4, 0.4, 0.46], fill: (b) => { b.solid("terminal", 2.6, 4.9, 38, 12).solid("crates", 10.6, 5.2, 34, 14).solid("crates", 11, 8.4, 34, 12).solid("barrels", 2.3, 8.4, 32, 8).solid("bed", 8.4, 5.6, 34, 22); b.m.lamps.push({ x: 6 * T, y: 4 * T, r: 60, color: "#ff7a3a" }); } },
];
function room(r: Room): MapData {
  const b = new Builder(r.id, r.name, r.w, r.h, r.floor, { wallTex: r.wall, dark: r.dark ?? [0.56, 0.5, 0.54], music: r.music ?? "town", theme: "town", weathers: ["dust"] });
  const cx = Math.floor(r.w / 2);
  b.wall(0, 0, r.w, 3); b.wall(0, 0, 1, r.h); b.wall(r.w - 1, 0, 1, r.h); b.wall(0, r.h - 1, r.w, 1); b.wall(cx, r.h - 1, 1, 1, 0);
  b.prop("doorLight", cx + 0.5, r.h - 0.2, { flat: true });
  r.fill(b);
  b.spot("door", cx + 0.5, r.h - 1.3, 3);
  b.m.exits.push({ x: cx * T, y: (r.h - 1) * T + 6, w: T, h: 10, to: "town", at: "from:" + r.id, label: "Выйти" });
  return b.done();
}

/* ---------- Пепельная пустошь ---------- */
function scatter(b: Builder, r: () => number, kind: string, n: number, shade: boolean, avoid: [number, number][]) {
  let left = n, guard = 900;
  while (left > 0 && guard-- > 0) {
    const x = 3 + Math.floor(r() * (b.m.w - 6)), y = 4 + Math.floor(r() * (b.m.h - 7));
    if (b.isWall(x, y) || b.isWall(x, y + 1) || b.isWall(x - 1, y) || b.isWall(x + 1, y)) continue;
    if (shade !== b.isWall(x, y - 1)) continue;
    if (avoid.some(([ax, ay]) => Math.hypot(ax - x, ay - y) < 3) || b.m.nodes.some((q) => Math.hypot(q.x / T - x, q.y / T - y) < 3) || b.m.props.some((p) => Math.abs(p.x / T - x) < 3 && Math.abs(p.y / T - y) < 3)) continue;
    b.m.nodes.push({ key: `${b.m.id}:${kind}:${x}:${y}`, kind, x: (x + 0.5) * T, y: (y + 0.9) * T }); left--;
  }
}
const foe = (b: Builder, x: number, y: number, foes: string[], level: number, keeper = false) => b.m.foes.push({ key: `${b.m.id}:foe:${x}:${y}`, x: (x + 0.5) * T, y: (y + 0.8) * T, foes, level, keeper });

function waste(): MapData {
  const b = new Builder("waste", "Пепельная пустошь", 68, 48, GROUND.cracked, { outdoor: true, rough: true, wallTex: WALL.cliff, theme: "waste", music: "waste", weathers: ["dust", "ash", "clear", "storm"] });
  const { w, h } = b.m;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
    if (edge < 3 + noise(x / 5, y / 5, 11) * 4 || noise(x / 6.5, y / 5, 12) > 0.7) b.m.wall[y * w + x] = 1;
    if (noise(x / 8, y / 8, 13) > 0.56) b.m.ground[y * w + x] = GROUND.ash;
  }
  b.path([[0, 25], [10, 25], [18, 22], [28, 24], [40, 26], [52, 31], [61, 31]], 2.4, GROUND.mud);
  b.path([[28, 24], [34, 17], [43, 13]], 2.6, GROUND.mud); b.path([[18, 22], [16, 12], [24, 9]], 2.2); b.path([[18, 22], [20, 38], [34, 40]], 2.2); b.path([[40, 26], [42, 38], [34, 40]], 2.2); b.path([[52, 31], [56, 18], [50, 11], [43, 13]], 2.2);
  for (const [x, y, q] of [[43, 13, 4.4], [61, 31, 3.6], [20, 38, 4], [56, 18, 3.6], [24, 9, 3.4], [34, 40, 3.6]]) b.path([[x, y], [x + 0.1, y]], q);
  b.path([[24, 9], [24, 3]], 1.9, GROUND.mud); // тропа на перевал
  b.thicken();
  b.m.exits.push({ x: 22.5 * T, y: 3 * T, w: 3 * T, h: 12, to: "pass", at: "south", label: "Караванный перевал" }); b.spot("fromPass", 24, 6.4, 0);
  b.solid("wreck", 43.5, 13, 80, 26, { use: "wreck", label: "Разбитый вездеход" });
  b.wall(57, 24, 9, 5); b.wall(59, 29, 5, 1, 0); b.wall(57, 29, 2, 1, 0);
  b.prop("arch", 61.5, 29.1, { label: "Арка руин", solid: { w: 30, h: 1 } });
  b.m.exits.push({ x: 60.5 * T, y: 29 * T - 4, w: 32, h: 22, to: "ruins", at: "lift", label: "Руины" });
  b.spot("arch", 61.5, 30.8, 0); b.spot("west", 2, 25.6, 2);
  b.m.exits.push({ x: 0, y: 22 * T, w: 10, h: 6 * T, to: "town", at: "fromWaste", label: "Поселение" });
  const r = rng(90210), avoid: [number, number][] = [[43, 13], [61, 31], [2, 25]];
  for (let i = 0, g = 0; i < 13 && g < 400; g++) { const x = 5 + Math.floor(r() * (w - 10)), y = 7 + Math.floor(r() * (h - 12)); if ([-1, 0, 1].every((k) => !b.isWall(x + k, y) && !b.isWall(x + k, y - 1)) && b.m.ground[y * w + x] !== GROUND.mud && avoid.every(([ax, ay]) => Math.hypot(ax - x, ay - y) > 5)) { b.solid(i % 5 === 4 ? "barrels" : "tree", x + 0.5, y + 0.6, 16, 8); i++; } }
  scatter(b, r, "mushroom", 7, true, avoid); scatter(b, r, "ore", 6, true, avoid); scatter(b, r, "herbs", 7, false, avoid); scatter(b, r, "scrap", 5, false, avoid); scatter(b, r, "crystals", 2, true, avoid);
  foe(b, 14, 21, ["hound"], 1); foe(b, 17, 12, ["hound", "hound"], 1); foe(b, 27, 23, ["marauder"], 1); foe(b, 26, 11, ["drone", "hound"], 2); foe(b, 20, 37, ["crawler", "hound"], 2); foe(b, 41, 28, ["marauder", "hound"], 2); foe(b, 35, 39, ["marauder", "marauder"], 2); foe(b, 55, 18, ["drone", "crawler"], 3); foe(b, 52, 32, ["marauder", "marauder", "hound"], 3);
  b.area("Западный тракт", 0, 18, 24, 12); b.area("Место крушения", 36, 6, 14, 12); b.area("Подножие арки", 54, 26, 13, 10); b.area("Старая стоянка", 14, 33, 14, 11);
  return b.done();
}

/* ---------- Старая шахта ---------- */
/** Караванный перевал: стоянка мамонтидов выше пустоши. Противники сильнее, чем в пустоши, и слабее, чем в руинах. */
function pass(): MapData {
  const b = new Builder("pass", "Караванный перевал", 52, 38, GROUND.ash, { outdoor: true, rough: true, wallTex: WALL.cliff, theme: "waste", music: "waste", weathers: ["ash", "clear", "dust", "storm"] });
  const { w, h } = b.m;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
    if (edge < 3 + noise(x / 5, y / 5, 31) * 4 || noise(x / 6, y / 5.5, 32) > 0.72) b.m.wall[y * w + x] = 1;
    if (noise(x / 7, y / 7, 33) > 0.55) b.m.ground[y * w + x] = GROUND.cracked;
  }
  b.path([[26, 37], [26, 30], [24, 22], [26, 15], [34, 10]], 2.6, GROUND.mud);
  b.path([[24, 22], [12, 20], [9, 12]], 2.3); b.path([[24, 22], [38, 24], [44, 18]], 2.3); b.path([[26, 15], [16, 9]], 2.2);
  for (const [x, y, q] of [[26, 15, 6], [9, 12, 3.6], [44, 18, 3.8], [34, 10, 3.4], [12, 20, 3], [16, 9, 3]]) b.path([[x, y], [x + 0.1, y]], q);
  b.thicken();
  b.solid("wreck", 27.5, 12.4, 80, 26, { label: "Караванный вездеход" });
  b.solid("stall", 22.5, 14, 50, 14); b.solid("crates", 31.5, 16.5, 30, 10); b.solid("barrels", 20.5, 16.4, 26, 10); b.lamp(24.5, 17.6); b.lamp(29.5, 18);
  b.spot("south", 26, 34.6, 3);
  b.m.exits.push({ x: 23 * T, y: h * T - 10, w: 6 * T, h: 10, to: "waste", at: "fromPass", label: "Пепельная пустошь" });
  const r = rng(71077), avoid: [number, number][] = [[26, 15], [26, 34]];
  scatter(b, r, "ore", 6, true, avoid); scatter(b, r, "herbs", 5, false, avoid); scatter(b, r, "scrap", 4, false, avoid); scatter(b, r, "crystals", 3, true, avoid);
  foe(b, 12, 20, ["bloodhound"], 3); foe(b, 9, 12, ["iceCrawler", "bloodhound"], 4); foe(b, 16, 9, ["deserter", "iceCrawler"], 4); foe(b, 38, 24, ["bloodhound", "bloodhound"], 4); foe(b, 44, 18, ["palebeast"], 5); foe(b, 34, 9, ["deserter", "deserter"], 5);
  b.area("Стоянка каравана", 18, 9, 17, 12); b.area("Западный уступ", 5, 8, 12, 15); b.area("Восточный уступ", 36, 13, 12, 14); b.area("Тропа вниз", 21, 26, 10, 12);
  return b.done();
}

function mine(): MapData {
  const b = new Builder("mine", "Старая шахта", 54, 42, GROUND.mine, { rough: true, wallTex: WALL.mine, theme: "mine", music: "mine", dark: [0.31, 0.29, 0.42], weathers: ["dust"] });
  b.wall(0, 0, 54, 42);
  const rooms: [number, number, number][] = [[27, 8, 4], [14, 12, 4], [40, 13, 4.4], [27, 20, 4.6], [10, 24, 4.2], [44, 26, 4.4], [20, 33, 4.4], [35, 34, 4.4]];
  for (const [x, y, q] of rooms) b.path([[x - 2, y], [x + 2, y]], q);
  b.path([[27, 8], [14, 12], [10, 24], [20, 33], [35, 34], [44, 26], [40, 13], [27, 8]], 1.6); b.path([[27, 8], [27, 20], [20, 33]], 1.6); b.path([[27, 20], [44, 26]], 1.6);
  b.thicken();
  b.wall(24, 0, 7, 4); b.wall(25, 4, 5, 3, 0);
  b.prop("mineGate", 27.5, 4.2, { label: "Выход к поселению" });
  b.m.exits.push({ x: 26.5 * T, y: 4 * T - 4, w: 32, h: 20, to: "town", at: "fromMine", label: "Поселение" });
  b.spot("gate", 27.5, 5.9, 0);
  for (const [x, y] of [[24, 9], [38, 11], [12, 23], [29, 21.6], [43, 27.4], [18.6, 32], [36.4, 35.4]]) b.lamp(x, y);
  for (const [x, y] of rooms) b.m.lamps.push({ x: x * T, y: (y - 2) * T, r: 84, color: AMBER });
  for (const [x, y, s] of [[31, 9, "crates"], [16, 14, "barrels"], [42, 12, "crates"], [8.6, 26.6, "barrels"], [46, 28.4, "crates"], [22, 35.6, "crates"]] as [number, number, string][]) b.solid(s, x, y, 32, 10);
  const r = rng(5150), avoid: [number, number][] = [[27, 6]];
  scatter(b, r, "ore", 10, true, avoid); scatter(b, r, "crystals", 5, true, avoid); scatter(b, r, "scrap", 6, false, avoid); scatter(b, r, "mushroom", 4, true, avoid);
  foe(b, 27, 20, ["slug"], 3); foe(b, 14, 12, ["slug", "crawler"], 3); foe(b, 40, 14, ["drone", "drone"], 3); foe(b, 10, 24, ["slug", "slug"], 4); foe(b, 44, 26, ["automaton"], 4); foe(b, 20, 33, ["automaton", "drone"], 4); foe(b, 35, 34, ["automaton", "slug"], 5);
  b.area("Верхний штрек", 18, 3, 18, 9); b.area("Забой номер три", 34, 20, 18, 12); b.area("Нижний горизонт", 12, 29, 30, 10);
  return b.done();
}

/* ---------- руины: ярусы строятся по зерну и становятся труднее ---------- */
export function ruins(floor: number, seed: number): MapData {
  const r = rng(seed * 31 + floor * 7919), b = new Builder("ruins", `Руины, ярус ${floor}`, 50, 46, GROUND.slab, { wallTex: WALL.ancient, theme: "ruins", music: floor % 5 === 0 ? "boss" : "ruins", dark: [0.35, 0.43, 0.49], weathers: ["motes"] });
  b.wall(0, 0, 50, 46);
  type Cell = { x: number; y: number; w: number; h: number; cx: number; cy: number; on: boolean };
  const cells: Cell[] = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const w = 8 + Math.floor(r() * 4), h = 5 + Math.floor(r() * 3), x = 2 + i * 16 + Math.floor(r() * (13 - w)), y = 5 + j * 14 + Math.floor(r() * (8 - h)); cells.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2), on: false }); }
  // случайное остовное дерево по сетке 3x3 и пара петель
  const links: [number, number][] = [], stack = [Math.floor(r() * 9)]; cells[stack[0]].on = true; const first = stack[0];
  const near = (n: number) => [n % 3 > 0 ? n - 1 : -1, n % 3 < 2 ? n + 1 : -1, n - 3, n + 3].filter((k) => k >= 0 && k < 9);
  while (stack.length) { const n = stack[stack.length - 1], opts = near(n).filter((k) => !cells[k].on); if (!opts.length) { stack.pop(); continue; } const k = opts[Math.floor(r() * opts.length)]; cells[k].on = true; links.push([n, k]); stack.push(k); }
  for (let i = 0; i < 2; i++) { const n = Math.floor(r() * 9), o = near(n); links.push([n, o[Math.floor(r() * o.length)]]); }
  for (const c of cells) b.wall(c.x, c.y, c.w, c.h, 0);
  for (const [p, q] of links) {
    const a = cells[p], c = cells[q];
    if (p % 3 === q % 3) { const x = Math.max(a.x + 1, Math.min(a.x + a.w - 3, c.cx)), top = a.cy < c.cy ? a : c, bot = a.cy < c.cy ? c : a, mid = top.y + top.h + 2; const x2 = bot.cx; b.wall(x === a.cx ? x : top.cx, top.cy, 2, mid - top.cy, 0); b.wall(Math.min(top.cx, x2), mid, Math.abs(top.cx - x2) + 2, 2, 0); b.wall(x2, mid, 2, bot.cy - mid + 1, 0); }
    else { const l = a.cx < c.cx ? a : c, rr = a.cx < c.cx ? c : a, y = l.cy; b.wall(l.cx, y, rr.cx - l.cx + 1, 2, 0); if (rr.y > y + 1 || rr.y + rr.h <= y) b.wall(rr.cx, Math.min(y, rr.cy), 2, Math.abs(rr.cy - y) + 2, 0); }
  }
  // самый далёкий от входа зал получает спуск
  const far = [first], dist = new Map([[first, 0]]);
  for (let i = 0; i < far.length; i++) for (const [p, q] of links) { const o = p === far[i] ? q : q === far[i] ? p : -1; if (o >= 0 && !dist.has(o)) { dist.set(o, dist.get(far[i])! + 1); far.push(o); } }
  const last = far[far.length - 1], S = cells[first], E = cells[last], boss = floor % 5 === 0;
  // коридоры входят в зал по центру, поэтому подъёмник и лестница стоят сбоку
  const lx = S.x + 1.7, ex = E.x + E.w - 2.1;
  b.solid("lift", lx, S.y + 1.3, 40, 12, { use: "lift", label: "Подъёмник" }); b.spot("lift", lx, S.y + 2.6, 0);
  b.prop("stairs", ex, E.y + 2.1, { use: "stairs", label: "Спуск на следующий ярус" }); b.spot("stairs", ex, E.y + 3.4, 0);
  const level = 3 + floor;
  foe(b, E.x + E.w - 3, E.y + 3, boss ? [floor % 10 === 0 ? "lavaGolem" : "gatekeeper"] : [floor >= 3 ? "guardian" : "drone", ...ruinsGroup(floor, r)].slice(0, 5), level + (boss ? 0 : 1), true);
  const mids = far.slice(1, -1);
  mids.forEach((n, i) => {
    const c = cells[n];
    if (i < 3 + Math.min(3, Math.floor(floor / 2))) foe(b, c.cx, c.cy, ruinsGroup(floor, r), level);
    if (i % 3 === 1) b.solid("chest", c.x + 1.2, c.y + 1.4, 22, 10, { use: `chest:${floor}:${n}`, label: "Сундук" });
    if (i % 2 === 0) b.solid("statue", c.x + c.w - 1.2, c.y + 1.6, 26, 10);
  });
  const av: [number, number][] = [[S.x + 2, S.y + 2], [E.x + E.w - 2, E.y + 2]];
  scatter(b, r, "crystals", 4, true, av); scatter(b, r, "scrap", 2, false, av);
  for (const c of cells) b.m.lamps.push({ x: (c.cx + 0.5) * T, y: (c.y - 1) * T, r: 70, color: TEAL });
  b.m.exits = [];
  return b.done();
}

const cache = new Map<string, MapData>();
/** Новая локация: добавьте строителя сюда или запись в ROOMS. */
const BUILDERS: Record<string, () => MapData> = { town, waste, mine, pass, ...Object.fromEntries(ROOMS.map((r) => [r.id, () => room(r)])) };
export function getMap(id: string, floor = 1, seed = 1): MapData {
  if (id === "ruins") return ruins(floor, seed);
  let m = cache.get(id);
  if (!m) cache.set(id, (m = (BUILDERS[id] ?? town)()));
  return m;
}
export const PLACE: Record<string, string> = { town: "Поселение", waste: "Пепельная пустошь", mine: "Старая шахта", pass: "Караванный перевал", ruins: "Руины", ...Object.fromEntries(ROOMS.map((r) => [r.id, r.name])) };
export type { FoeSpawn };
