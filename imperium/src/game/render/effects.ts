import { canvas } from "./assets";
import { noise } from "./ground";

/* ---------- свет ---------- */
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const lights = new Map<string, HTMLCanvasElement>();
const rgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Круг света со ступенчатым затуханием и растром на границах ступеней. */
function lightSprite(r: number, color: string) {
  const key = r + color;
  let c = lights.get(key);
  if (!c) {
    const [k, ctx] = canvas(r * 2, r * 2), img = ctx.createImageData(r * 2, r * 2), [cr, cg, cb] = rgb(color);
    for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) {
      const v = Math.max(0, 1 - Math.hypot(x - r + 0.5, y - r + 0.5) / r), q = Math.min(1, Math.floor(v * 7 + BAYER[y % 4][x % 4] / 16) / 7);
      const o = (y * r * 2 + x) * 4; img.data[o] = cr; img.data[o + 1] = cg; img.data[o + 2] = cb; img.data[o + 3] = Math.round(q ** 1.35 * 235);
    }
    ctx.putImageData(img, 0, 0); lights.set(key, (c = k));
  }
  return c;
}

export type Light = { x: number; y: number; r: number; color: string; a?: number };
let mapCv: HTMLCanvasElement | null = null, mapCtx: CanvasRenderingContext2D | null = null;

/** Умножает сцену на карту освещения: общий тон плюс источники. */
export function applyLight(ctx: CanvasRenderingContext2D, w: number, h: number, ambient: readonly number[], list: Light[]) {
  if (!mapCv || !mapCtx || mapCv.width !== w || mapCv.height !== h) [mapCv, mapCtx] = canvas(w, h);
  const m = mapCtx;
  m.globalCompositeOperation = "source-over"; m.globalAlpha = 1;
  m.fillStyle = `rgb(${ambient.map((v) => Math.round(v * 255)).join(",")})`; m.fillRect(0, 0, w, h);
  m.globalCompositeOperation = "lighter";
  for (const l of list) { if (l.x + l.r < 0 || l.y + l.r < 0 || l.x - l.r > w || l.y - l.r > h) continue; m.globalAlpha = l.a ?? 1; m.drawImage(lightSprite(l.r, l.color), Math.round(l.x - l.r), Math.round(l.y - l.r)); }
  ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.drawImage(mapCv, 0, 0); ctx.restore();
}

/** Цвет неба по часам: [час, r, g, b]. */
const SKY = [[0, 0.3, 0.3, 0.5], [4.5, 0.31, 0.31, 0.52], [6.5, 0.74, 0.58, 0.62], [9, 0.95, 0.9, 0.88], [15.5, 0.98, 0.93, 0.88], [18, 0.88, 0.66, 0.56], [19.6, 0.62, 0.45, 0.56], [21.5, 0.34, 0.32, 0.52], [24, 0.3, 0.3, 0.5]];
export function skyAt(clock: number): [number, number, number] {
  const h = (clock / 60) % 24; let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++;
  const a = SKY[i], b = SKY[i + 1], k = (h - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * k) as [number, number, number];
}

/* ---------- погода ---------- */
type P = { x: number; y: number; v: number; s: number; p: number };
let fogTile: HTMLCanvasElement | null = null;
function fog() {
  if (fogTile) return fogTile;
  const N = 256, [c, ctx] = canvas(N, N), img = ctx.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const wrap = (sx: number, sy: number) => noise(sx / 34, sy / 20, 21) * 0.62 + noise(sx / 12, sy / 9, 22) * 0.38, u = x / N, v = y / N;
    const n = (wrap(x, y) * (1 - u) + wrap(x - N, y) * u) * (1 - v) + (wrap(x, y - N) * (1 - u) + wrap(x - N, y - N) * u) * v;
    const q = Math.floor(Math.max(0, n - 0.4) * 11 + BAYER[y % 4][x % 4] / 16), o = (y * N + x) * 4;
    img.data[o] = 176; img.data[o + 1] = 170; img.data[o + 2] = 190; img.data[o + 3] = Math.min(4, q) * 26;
  }
  ctx.putImageData(img, 0, 0);
  return (fogTile = c);
}

export class Weather {
  kind = "clear";
  private ps: P[] = [];
  private t = 0;
  private flash = 0;
  private next = 9;
  set(kind: string) { if (kind !== this.kind) { this.kind = kind; this.ps = []; } }
  /** Возвращает true в момент раската грома. */
  update(dt: number, w: number, h: number, dx: number, dy: number, calm: boolean) {
    this.t += dt;
    const area = (w * h) / 90000, n = Math.round(({ ash: 60, rain: 190, dust: 26, storm: 170, motes: 34, fog: 8 }[this.kind] ?? 0) * area * (calm ? 0.35 : 1));
    while (this.ps.length < n) this.ps.push({ x: Math.random() * w, y: Math.random() * h, v: 0.6 + Math.random() * 0.8, s: Math.random() < 0.2 ? 2 : 1, p: Math.random() * 6.28 });
    this.ps.length = Math.min(this.ps.length, n);
    for (const p of this.ps) {
      p.x -= dx; p.y -= dy;
      if (this.kind === "ash") { p.x += (Math.sin(this.t + p.p) * 9 - 10) * dt; p.y += 17 * p.v * dt; }
      else if (this.kind === "rain") { p.x -= 70 * p.v * dt; p.y += 330 * p.v * dt; }
      else if (this.kind === "storm") { p.x += 250 * p.v * dt; p.y += Math.sin(this.t * 3 + p.p) * 24 * dt; }
      else if (this.kind === "motes") { p.x += Math.sin(this.t * 0.7 + p.p) * 6 * dt; p.y -= 9 * p.v * dt; }
      else { p.x += (4 + Math.sin(this.t + p.p) * 5) * dt; p.y += Math.cos(this.t * 0.8 + p.p) * 4 * dt; }
      p.x = ((p.x % w) + w) % w; p.y = ((p.y % h) + h) % h;
    }
    this.flash = Math.max(0, this.flash - dt * 2.4);
    if (this.kind === "rain" && !calm && (this.next -= dt) <= 0) { this.next = 14 + Math.random() * 20; this.flash = 0.42; return true; }
    return false;
  }
  draw(ctx: CanvasRenderingContext2D, w: number, h: number, cx: number, cy: number) {
    const k = this.kind;
    if (k === "fog" || k === "storm") {
      const f = fog(), sp = k === "storm" ? 60 : 9; ctx.globalAlpha = k === "storm" ? 0.5 : 0.66;
      for (const [m, off] of [[1, 0], [0.6, 97]]) { const ox = -(((cx * m + this.t * sp * m + off) % 256) + 256) % 256, oy = -(((cy * m + off) % 256) + 256) % 256; for (let y = oy; y < h; y += 256) for (let x = ox; x < w; x += 256) ctx.drawImage(f, Math.round(x), Math.round(y)); }
      ctx.globalAlpha = 1;
      if (k === "storm") { ctx.fillStyle = "rgba(150,86,44,0.2)"; ctx.fillRect(0, 0, w, h); }
    }
    for (const p of this.ps) {
      const x = Math.floor(p.x), y = Math.floor(p.y);
      if (k === "ash") { ctx.fillStyle = p.p > 5.6 ? "#e0703a" : p.p > 3 ? "#8d8794" : "#6b6472"; ctx.fillRect(x, y, p.s, 1); }
      else if (k === "rain") { ctx.fillStyle = p.p > 4 ? "rgba(168,190,220,0.62)" : "rgba(120,140,180,0.45)"; ctx.fillRect(x, y, 1, 4 + p.s * 2); if (p.p < 0.5) { ctx.fillRect(x - 1, y + 9, 1, 1); ctx.fillRect(x + 1, y + 9, 1, 1); } }
      else if (k === "storm") { ctx.fillStyle = p.p > 3 ? "rgba(214,150,96,0.7)" : "rgba(150,98,66,0.7)"; ctx.fillRect(x, y, 3 + p.s * 3, 1); }
      else if (k === "motes") { const a = 0.35 + 0.35 * Math.sin(this.t * 2 + p.p); ctx.fillStyle = `rgba(125,255,224,${a.toFixed(2)})`; ctx.fillRect(x, y, p.s, p.s); }
      else if (k === "dust") { ctx.fillStyle = "rgba(214,190,150,0.35)"; ctx.fillRect(x, y, 1, 1); }
    }
    if (this.flash > 0) { ctx.fillStyle = `rgba(190,196,230,${(this.flash * 0.5).toFixed(2)})`; ctx.fillRect(0, 0, w, h); }
  }
}
export const WEATHER_NAME: Record<string, string> = { clear: "Ясно", ash: "Пепел", rain: "Дождь", fog: "Туман", dust: "Пыль", storm: "Пыльная буря", motes: "Сияние" };

/* ---------- текст на холсте ---------- */
export function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, color: string, size = 8, align: CanvasTextAlign = "center") {
  ctx.font = `${size}px Tiny5, Unscii8, monospace`; ctx.textAlign = align; ctx.textBaseline = "alphabetic";
  const k = size / 8; x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = "#0a0710"; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) ctx.fillText(s, x + a * k, y + b * k);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
export function bubble(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, vw: number) {
  ctx.font = `${size}px Tiny5, Unscii8, monospace`;
  const max = Math.min(vw - 16, size * 16), words = s.split(" "), lines: string[] = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur);
  const wd = Math.ceil(Math.max(...lines.map((l) => ctx.measureText(l).width))) + size, lh = size + 1, hh = lines.length * lh + Math.round(size * 0.6);
  const bx = Math.round(Math.max(4, Math.min(vw - wd - 4, x - wd / 2))), by = Math.max(4, Math.round(y - hh - 4));
  ctx.fillStyle = "#0a0710"; ctx.fillRect(bx - 1, by, wd + 2, hh); ctx.fillRect(bx, by - 1, wd, hh + 2);
  ctx.fillStyle = "#e6d3a7"; ctx.fillRect(bx, by, wd, hh); ctx.fillStyle = "#c2ab7c"; ctx.fillRect(bx, by + hh - 1, wd, 1);
  const tx = Math.round(Math.max(bx + 3, Math.min(bx + wd - 6, x))); ctx.fillStyle = "#0a0710"; ctx.fillRect(tx - 2, by + hh, 5, 2); ctx.fillRect(tx - 1, by + hh + 2, 3, 1); ctx.fillStyle = "#e6d3a7"; ctx.fillRect(tx - 1, by + hh, 3, 1); ctx.fillRect(tx, by + hh + 1, 1, 1);
  ctx.fillStyle = "#1a1420"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  lines.forEach((l, i) => ctx.fillText(l, bx + Math.round(size / 2), by + Math.round(size * 0.95) + i * lh));
}
