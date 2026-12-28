import type { MapData } from "../types";
import { canvas, IMG } from "./assets";

export const T = 16;

const hash = (x: number, y: number) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Гладкий шум по решётке, 0..1. */
export function noise(x: number, y: number, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (i: number, j: number) => hash(xi + i + seed * 131, yi + j + seed * 57);
  return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
}

let gpx: Uint8ClampedArray | null = null, wpx: Uint8ClampedArray | null = null;
function textures() {
  if (!gpx || !wpx) {
    const [, a] = canvas(864, 96); a.drawImage(IMG.grounds, 0, 0); gpx = a.getImageData(0, 0, 864, 96).data;
    const [, b] = canvas(432, 48); b.drawImage(IMG.walls, 0, 0); wpx = b.getImageData(0, 0, 432, 48).data;
  }
  return [gpx, wpx!] as const;
}

/**
 * Рисует всю землю локации один раз. Границы типов грунта искажаются шумом,
 * стены получают верх, лицевую сторону высотой до трёх клеток и тень у подножия.
 */
export function paintGround(m: Pick<MapData, "w" | "h" | "ground" | "wall" | "wallTex" | "rough" | "outdoor">): HTMLCanvasElement {
  const [G, Wl] = textures();
  const W = m.w * T, H = m.h * T, [cv, ctx] = canvas(W, H), img = ctx.createImageData(W, H), d = img.data;
  const type = new Uint8Array(W * H);
  const wallAt = (tx: number, ty: number) => (tx < 0 || tx >= m.w || ty >= m.h ? 1 : ty < 0 ? 1 : m.wall[ty * m.w + tx]);

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = x + (noise(x / 9, y / 9, 1) - 0.5) * 13, wy = y + (noise(x / 9, y / 9, 2) - 0.5) * 13;
    const tx = Math.max(0, Math.min(m.w - 1, Math.floor((m.outdoor || m.rough ? wx : x) / T))), ty = Math.max(0, Math.min(m.h - 1, Math.floor((m.outdoor || m.rough ? wy : y) / T)));
    type[y * W + x] = m.ground[ty * m.w + tx];
  }
  // смещение стен у природных скал: общий изгиб по столбцу и по строке
  const jy = new Int8Array(W), jx = new Int8Array(H);
  if (m.rough) { for (let x = 0; x < W; x++) jy[x] = Math.round((noise(x / 11, 3.3, 5) - 0.5) * 10); for (let y = 0; y < H; y++) jx[y] = Math.round((noise(y / 13, 7.7, 6) - 0.5) * 9); }

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4, px = x + jx[y], py = y + jy[x], tx = Math.floor(px / T), ty = Math.floor(py / T);
    let r = 0, g = 0, b = 0;
    if (wallAt(tx, ty)) {
      let dist = 1;
      while (dist <= 4 && ty + dist < m.h && wallAt(tx, ty + dist)) dist++;
      const face = dist <= 3 && ty + dist < m.h;
      if (face) {
        const fy = 48 - (dist * T - (((py % T) + T) % T)), i = (fy * 432 + m.wallTex * 48 + (((px % 48) + 48) % 48)) * 4;
        const k = 1.12 - (fy / 48) * 0.42;
        r = Wl[i] * k; g = Wl[i + 1] * k; b = Wl[i + 2] * k;
      } else {
        const i = (((py % 48) + 48) % 48 * 432 + 8 * 48 + (((px % 48) + 48) % 48)) * 4, rim = dist === 4 && ty + 4 < m.h && (((py % T) + T) % T) >= 13;
        const side = !wallAt(Math.floor((px - 3) / T), ty) || !wallAt(Math.floor((px + 3) / T), ty) || !wallAt(tx, Math.floor((py - 3) / T));
        const k = rim ? 1.7 : side ? 1.25 : 0.5;
        r = Wl[i] * k + (rim ? 14 : 0); g = Wl[i + 1] * k + (rim ? 10 : 0); b = Wl[i + 2] * k + (rim ? 14 : 0);
        if (!m.rough && !rim) { const q = side ? 1.1 : 0.34; r = 42 * q; g = 36 * q; b = 54 * q; }
      }
    } else {
      const t = type[y * W + x], i = ((y % 96) * 864 + t * 96 + (x % 96)) * 4;
      let k = (m.outdoor ? 1.02 : 0.94) + noise(x / 70, y / 70, 3) * 0.32;
      // приподнятая брусчатка отбрасывает тонкую тень на грунт
      if (m.outdoor && t !== 0 && y > 2 && (type[(y - 1) * W + x] === 0 || type[(y - 2) * W + x] === 0)) k *= 0.6;
      if (m.outdoor && t === 0 && y < H - 1 && type[(y + 1) * W + x] !== 0) k *= 1.3;
      // подножие стены и углы
      const inY = (((py % T) + T) % T), inX = (((px % T) + T) % T);
      if (wallAt(tx, ty - 1) && inY < 9) k *= 0.45 + inY * 0.06 + ((x + y) % 2) * 0.05;
      if (wallAt(tx - 1, ty) && inX < 4) k *= 0.72 + inX * 0.06;
      if (wallAt(tx + 1, ty) && inX > 12) k *= 0.8;
      r = G[i] * k; g = G[i + 1] * k; b = G[i + 2] * k;
    }
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
