import { BASE } from "../base";
import { FRAMES as ATLAS, ICON_NAMES, type IconName, type LightKind } from "./atlas";

type Images = { sprites: HTMLImageElement; glow: HTMLImageElement; icons: HTMLImageElement; grounds: HTMLImageElement; walls: HTMLImageElement };
export let IMG: Images;

export const LIGHT_COLOR: Record<LightKind, string> = { 1: "#ffb14a", 2: "#4fe0c4", 3: "#9adf4a", 4: "#ff5140" };

export type Spr = { img: CanvasImageSource; glow: CanvasImageSource | null; x: number; y: number; w: number; h: number; lights: { x: number; y: number; r: number; color: string }[] };
const table = new Map<string, Spr>();
export const spr = (name: string): Spr => table.get(name) ?? table.get("crates")!;

export const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx] as const;
};

const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });

let ready: Promise<void> | null = null;
export function loadAssets(): Promise<void> {
  ready ??= (async () => {
    const [sprites, glow, icons, grounds, walls] = await Promise.all(["sprites", "sprites-glow", "icons", "grounds", "walls"].map((n) => load(`${BASE}/art/${n}.png`)));
    IMG = { sprites, glow, icons, grounds, walls };
    for (const [name, f] of Object.entries(ATLAS)) table.set(name, { img: sprites, glow, x: f.x, y: f.y, w: f.w, h: f.h, lights: f.lights.map((l) => ({ x: l.x, y: l.y, r: l.r, color: LIGHT_COLOR[l.k] })) });
    ICON_NAMES.forEach((n, i) => table.set("icon:" + n, { img: icons, glow: null, x: (i % 6) * 28, y: Math.floor(i / 6) * 28, w: 28, h: 28, lights: n === "mushroom" ? [{ x: 14, y: 10, r: 26, color: "#8fd8e8" }] : [] }));
    drawExtras();
    await Promise.all(["8px Tiny5", "16px Tiny5"].map((f) => document.fonts.load(f, "Жя09").catch(() => []))).catch(() => []);
  })();
  return ready;
}

/** Спрайт ставится серединой нижнего края в точку (x, y). */
export function drawSpr(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, flip = false, glow = false, tint?: string) {
  const s = spr(name), img = glow ? s.glow : tint ? tintedSprite(name, tint) : s.img;
  if (!img) return;
  const own = !glow && !!tint, sx = own ? 0 : s.x, sy = own ? 0 : s.y;
  const dx = Math.round(x - s.w / 2), dy = Math.round(y - s.h);
  if (flip) { ctx.save(); ctx.translate(dx + s.w, dy); ctx.scale(-1, 1); ctx.drawImage(img, sx, sy, s.w, s.h, 0, 0, s.w, s.h); ctx.restore(); }
  else ctx.drawImage(img, sx, sy, s.w, s.h, dx, dy, s.w, s.h);
}

const tints = new Map<string, HTMLCanvasElement>();
/** Однотонный силуэт для вспышки при попадании. */
export function silhouette(name: string, color: string) {
  const key = name + color;
  let c = tints.get(key);
  if (!c) {
    const s = spr(name), [k, ctx] = canvas(s.w, s.h);
    ctx.drawImage(s.img, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h);
    ctx.globalCompositeOperation = "source-in"; ctx.fillStyle = color; ctx.fillRect(0, 0, s.w, s.h);
    tints.set(key, (c = k));
  }
  return c;
}

const tinted = new Map<string, HTMLCanvasElement>();
/** Спрайт в новом оттенке: режим «цвет» переносит тон и сохраняет светотень. */
export function tintedSprite(name: string, color?: string): CanvasImageSource {
  const s = spr(name);
  if (!color) return s.img;
  const key = name + color;
  let c = tinted.get(key);
  if (!c) {
    const [k, ctx] = canvas(s.w, s.h);
    ctx.drawImage(s.img, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h);
    ctx.globalCompositeOperation = "color"; ctx.fillStyle = color; ctx.fillRect(0, 0, s.w, s.h);
    ctx.globalCompositeOperation = "destination-in"; ctx.drawImage(s.img, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h);
    tinted.set(key, (c = k));
  }
  return c;
}

export const iconPos = (n: IconName) => { const i = ICON_NAMES.indexOf(n); return { x: (i % 6) * 28, y: Math.floor(i / 6) * 28 }; };

/* ---------- предметы обстановки, нарисованные кодом ---------- */
const INK = "#0e0a15";
type Painter = (r: (x: number, y: number, w: number, h: number, c: string) => void, ctx: CanvasRenderingContext2D) => void;

function add(name: string, w: number, h: number, paint: Painter, lights: Spr["lights"] = [], glowPaint?: Painter) {
  const make = (p: Painter) => { const [c, ctx] = canvas(w, h); p((x, y, ww, hh, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, ww, hh); }, ctx); return c; };
  table.set(name, { img: make(paint), glow: glowPaint ? make(glowPaint) : null, x: 0, y: 0, w, h, lights });
}
const wood = (r: Parameters<Painter>[0], x: number, y: number, w: number, h: number) => {
  r(x, y, w, h, "#54361f"); r(x, y, w, 1, "#8a5f38");
  for (let i = 4; i < h; i += 5) { r(x, y + i, w, 1, "#352012"); r(x, y + i + 1, w, 1, "#6b482a"); }
  for (let i = 3; i < w; i += 11) r(x + i, y + ((i * 7) % Math.max(1, h - 2)), 3, 1, "#2c1a10");
};

function drawExtras() {
  add("counter", 66, 30, (r) => { r(0, 2, 66, 28, INK); wood(r, 1, 12, 64, 17); r(1, 3, 64, 8, "#7b5230"); r(1, 3, 64, 1, "#b98a4e"); r(1, 10, 64, 1, "#3a2415"); for (const x of [6, 32, 58]) r(x, 16, 2, 9, "#c79a3d"); r(10, 0, 5, 6, INK); r(11, 1, 3, 4, "#84283a"); r(46, 1, 9, 4, INK); r(47, 2, 7, 2, "#d8cba6"); });
  add("table", 38, 28, (r) => { r(3, 12, 5, 16, INK); r(30, 12, 5, 16, INK); r(4, 12, 3, 15, "#54361f"); r(31, 12, 3, 15, "#54361f"); r(0, 5, 38, 11, INK); r(1, 6, 36, 8, "#7b5230"); r(1, 6, 36, 1, "#b98a4e"); r(1, 13, 36, 2, "#3a2415"); r(17, 1, 4, 8, INK); r(18, 3, 2, 5, "#f4ead0"); r(18, 0, 2, 3, "#ffb52e"); r(7, 8, 6, 3, "#747889"); r(27, 7, 4, 4, "#c79a3d"); }, [{ x: 19, y: 2, r: 40, color: LIGHT_COLOR[1] }], (r) => r(18, 0, 2, 3, "#ffd98a"));
  add("pew", 46, 20, (r) => { r(0, 0, 46, 20, INK); wood(r, 1, 1, 44, 8); r(1, 10, 44, 4, "#7b5230"); r(1, 10, 44, 1, "#a8763f"); r(2, 14, 4, 5, "#3a2415"); r(40, 14, 4, 5, "#3a2415"); });
  for (const open of [false, true]) add(open ? "chestOpen" : "chest", 24, 22, (r) => { r(0, open ? 0 : 4, 24, open ? 22 : 18, INK); wood(r, 1, 12, 22, 9); if (open) { r(1, 1, 22, 9, "#3a2415"); r(2, 9, 20, 3, "#17121f"); } else { r(1, 5, 22, 7, "#7b5230"); r(1, 5, 22, 1, "#b98a4e"); } for (const x of [3, 19]) r(x, open ? 1 : 5, 2, 20 - (open ? 0 : 0), "#c79a3d"); r(10, 11, 4, 5, "#f0cf6b"); r(11, 13, 2, 2, INK); });
  add("stairs", 48, 34, (r) => { r(0, 0, 48, 34, INK); r(2, 2, 44, 30, "#23303a"); for (let i = 0; i < 6; i++) { const s = 4 + i * 3; r(s, 4 + i * 4, 48 - s * 2, 4, ["#6d7b80", "#566469", "#404c52", "#2d373e", "#1e262d", "#12171d"][i]); r(s, 4 + i * 4, 48 - s * 2, 1, ["#a7b7b4", "#7f908f", "#5f6e70", "#455156", "#30393f", "#20272d"][i]); } r(2, 2, 2, 30, "#4d8b80"); r(44, 2, 2, 30, "#4d8b80"); for (const y of [5, 13, 21, 28]) { r(2, y, 2, 2, "#7dffe0"); r(44, y, 2, 2, "#7dffe0"); } }, [{ x: 24, y: 20, r: 56, color: LIGHT_COLOR[2] }], (r) => { for (const y of [5, 13, 21, 28]) { r(2, y, 2, 2, "#7dffe0"); r(44, y, 2, 2, "#7dffe0"); } });
  add("lift", 44, 54, (r) => { r(2, 0, 40, 54, INK); r(4, 2, 36, 50, "#17121f"); r(4, 2, 4, 50, "#747889"); r(36, 2, 4, 50, "#747889"); r(4, 2, 1, 50, "#b9bcc4"); r(36, 2, 1, 50, "#b9bcc4"); r(4, 2, 36, 5, "#8c6a2c"); r(4, 2, 36, 1, "#f0cf6b"); for (let y = 10; y < 40; y += 6) { r(9, y, 26, 1, "#3d3f50"); } for (let x = 13; x < 34; x += 6) r(x, 8, 1, 34, "#3d3f50"); r(6, 42, 32, 9, "#5d6070"); r(6, 42, 32, 1, "#b9bcc4"); for (let x = 8; x < 38; x += 6) r(x, 46, 3, 2, "#c79a3d"); r(20, 3, 4, 3, "#ffb52e"); }, [{ x: 22, y: 6, r: 60, color: LIGHT_COLOR[1] }], (r) => r(20, 3, 4, 3, "#ffd98a"));
  add("gatePost", 28, 72, (r, ctx) => { r(0, 0, 28, 72, INK); ctx.drawImage(IMG.walls, 146, 0, 24, 48, 2, 8, 24, 48); ctx.drawImage(IMG.walls, 146, 6, 24, 14, 2, 56, 24, 14); r(2, 8, 2, 62, "rgba(190,176,214,0.22)"); r(22, 8, 4, 62, "rgba(8,6,14,0.4)"); r(0, 2, 28, 7, INK); r(1, 3, 26, 5, "#77718a"); r(1, 3, 26, 1, "#a49db4"); r(7, 14, 14, 36, INK); r(8, 15, 12, 32, "#84283a"); r(8, 15, 2, 32, "#b0404c"); for (let i = 0; i < 6; i++) r(8 + i, 47 + i, 12 - i * 2, 1, "#84283a"); r(13, 22, 2, 12, "#f0cf6b"); r(10, 26, 8, 2, "#f0cf6b"); r(11, 24, 6, 6, "#c79a3d"); r(12, 25, 4, 4, "#84283a"); });
  add("pillar", 26, 40, (r) => { r(1, 0, 24, 40, INK); r(2, 1, 22, 5, "#7f9a8e"); r(2, 1, 22, 1, "#b9d3bd"); r(5, 6, 16, 27, "#4b6560"); r(5, 6, 3, 27, "#7f9a8e"); r(17, 6, 4, 27, "#2c3e3e"); r(11, 9, 3, 20, "#17545a"); for (const y of [11, 17, 23]) r(12, y, 1, 3, "#7dffe0"); r(2, 33, 22, 6, "#5d7d74"); r(2, 33, 22, 1, "#9fb8a6"); });
  add("rug", 72, 54, (r) => { r(0, 0, 72, 54, "#3d0c18"); r(1, 1, 70, 52, "#c79a3d"); r(2, 2, 68, 50, "#6d1c2c"); r(5, 5, 62, 44, "#84283a"); for (let y = 8; y < 46; y += 6) for (let x = 8 + (y % 12 ? 3 : 0); x < 64; x += 6) r(x, y, 2, 1, "#6d1c2c"); r(28, 19, 16, 16, "#6d1c2c"); r(34, 14, 4, 26, "#c79a3d"); r(24, 25, 24, 4, "#c79a3d"); r(31, 22, 10, 10, "#84283a"); r(33, 24, 6, 6, "#f0cf6b"); });
  add("doorLight", 40, 20, (_r, ctx) => { for (let y = 0; y < 20; y++) for (let x = 0; x < 40; x++) { const k = 1 - Math.hypot((x - 20) / 20, (20 - y) / 20); if (k > 0 && ((x + y) % 2 === 0 || k > 0.5)) { ctx.fillStyle = `rgba(214,190,140,${(k * 0.5).toFixed(2)})`; ctx.fillRect(x, y, 1, 1); } } });
  const hole = (r: Parameters<Painter>[0], x: number, y: number, w: number, h: number) => { r(x, y, w, h, "#07060c"); r(x, y, w, 2, INK); for (let i = 0; i < 4; i++) r(x + 2 + i * 2, y + h - 2 - i * 2, w - 4 - i * 4, 1, "#1c1628"); };
  add("mineGate", 60, 54, (r) => { r(4, 4, 52, 50, INK); hole(r, 14, 14, 32, 40); for (const x of [5, 46]) { wood(r, x, 6, 9, 48); r(x, 6, 1, 48, "#a8763f"); r(x + 8, 6, 1, 48, INK); r(x, 20, 9, 4, "#5d6070"); r(x + 1, 21, 2, 2, "#b9bcc4"); r(x + 6, 21, 2, 2, "#b9bcc4"); } r(0, 2, 60, 11, INK); wood(r, 1, 3, 58, 9); r(26, 11, 8, 9, INK); r(27, 12, 6, 7, "#c79a3d"); r(28, 13, 4, 5, "#ffb52e"); }, [{ x: 30, y: 15, r: 58, color: LIGHT_COLOR[1] }], (r) => r(28, 13, 4, 5, "#ffd98a"));
  add("arch", 88, 84, (r, ctx) => {
    // фасад набран из той же резной фактуры, что и стены руин
    r(0, 6, 88, 78, INK); for (const x of [0, 48]) { const w = Math.min(48, 84 - x); ctx.drawImage(IMG.walls, 96, 0, w, 48, 2 + x, 8, w, 48); ctx.drawImage(IMG.walls, 96, 14, w, 28, 2 + x, 56, w, 28); }
    r(2, 8, 84, 2, "rgba(190,226,206,0.5)"); r(80, 8, 6, 76, "rgba(8,6,14,0.35)"); r(18, 18, 52, 66, "rgba(8,6,14,0.45)");
    hole(r, 28, 26, 32, 58); r(24, 20, 40, 7, INK); r(25, 21, 38, 5, "#8c6a34"); r(25, 21, 38, 1, "#e0b860");
    for (const x of [22, 60]) { r(x, 20, 7, 64, INK); r(x + 1, 21, 5, 63, "#4d8b80"); r(x + 1, 21, 1, 63, "#9fd3b4"); for (const y of [30, 40, 50, 60, 70]) r(x + 3, y, 2, 4, "#7dffe0"); }
    r(6, 0, 12, 8, INK); r(70, 0, 12, 8, INK); r(7, 1, 10, 7, "#5d7d74"); r(71, 1, 10, 7, "#5d7d74"); r(38, 10, 12, 8, INK); r(40, 11, 8, 6, "#17545a"); r(42, 12, 4, 4, "#7dffe0");
  }, [{ x: 24, y: 50, r: 60, color: LIGHT_COLOR[2] }, { x: 64, y: 50, r: 60, color: LIGHT_COLOR[2] }, { x: 44, y: 14, r: 40, color: LIGHT_COLOR[2] }], (r) => { for (const x of [22, 60]) for (const y of [30, 40, 50, 60, 70]) r(x + 3, y, 2, 4, "#7dffe0"); r(42, 12, 4, 4, "#7dffe0"); });
}
