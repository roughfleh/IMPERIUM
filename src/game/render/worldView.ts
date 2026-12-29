import { isNight } from "../core/formulas";
import { stageOf } from "../data/quests";
import { NODES } from "../data/items";
import type { Actor, Game } from "../engine";
import { canvas, drawSpr, spr } from "./assets";
import { CH, CW, drawChar, sheet } from "./characters";
import { applyLight, bubble, skyAt, text, type Light } from "./effects";

let glowCv: HTMLCanvasElement | null = null, glowCtx: CanvasRenderingContext2D | null = null;

const shadow = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number) => {
  ctx.fillStyle = "rgba(8,6,14,0.42)"; x = Math.round(x); y = Math.round(y);
  ctx.fillRect(x - w / 2, y - 2, w, 3); ctx.fillRect(x - w / 2 + 2, y - 3, w - 4, 5);
};
/** Дым из труб: точка выхода относительно основания здания. */
const CHIMNEY: Record<string, [number, number][]> = { inn: [[-44, -126], [44, -126]], workshop: [[-49, -118]], house: [[-41, -98]], hull: [[52, -92]], clinic: [[-32, -112]] };

export function drawWorld(ctx: CanvasRenderingContext2D, g: Game, k: number) {
  const { vw, vh, map: m, hero, s, time } = g, cx = Math.round(g.cam.x), cy = Math.round(g.cam.y);
  const sees = (x: number, y: number, r: number) => x + r > cx && x - r < cx + vw && y + 20 > cy && y - r * 1.6 < cy + vh;
  ctx.fillStyle = "#07060c"; ctx.fillRect(0, 0, vw, vh); ctx.drawImage(g.ground, -cx, -cy);

  for (const p of m.props) if (p.flat && sees(p.x, p.y, 60)) drawSpr(ctx, p.sprite, p.x - cx, p.y - cy);
  if (g.goal) { const q = Math.floor(time * 6) % 3; ctx.fillStyle = "#f0cf6b"; const x = Math.round(g.goal.x - cx), y = Math.round(g.goal.y - cy); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillRect(x + a * (3 + q) - 1, y + b * (2 + q) - 1, 2, 2); }

  if (!glowCv || !glowCtx || glowCv.width !== vw || glowCv.height !== vh) [glowCv, glowCtx] = canvas(vw, vh);
  const gl = glowCtx; gl.globalCompositeOperation = "source-over"; gl.clearRect(0, 0, vw, vh);
  const erase = (f: () => void) => { gl.globalCompositeOperation = "destination-out"; f(); gl.globalCompositeOperation = "source-over"; };

  type Item = { y: number; draw: () => void };
  const list: Item[] = [], lights: Light[] = [];
  const sky = m.dark ?? skyAt(s.clock), bright = (sky[0] + sky[1] + sky[2]) / 3, lit = m.outdoor ? Math.max(0.08, Math.min(1, 1.25 - bright * 1.25)) : 0.82;
  const addLights = (name: string, x: number, y: number, seed: number) => { const q = spr(name); for (const l of q.lights) lights.push({ x: x - q.w / 2 + l.x, y: y - q.h + l.y, r: Math.round(l.r * (name === "lamp" ? 2.9 : 2)), color: l.color, a: lit * ((name === "lamp" ? 0.95 : 0.72) + Math.sin(time * 7 + seed + l.x) * 0.05) }); };

  for (const p of m.props) {
    if (p.flat || !sees(p.x, p.y, 150)) continue;
    const x = p.x - cx, y = p.y - cy, name = p.use?.startsWith("chest:") && g.chestOpen(p) ? "chestOpen" : p.sprite, q = spr(name);
    addLights(name, x, y, p.x);
    list.push({ y: p.y, draw: () => {
      if (p.solid && p.solid.h > 1) { ctx.fillStyle = "rgba(8,6,14,0.4)"; ctx.fillRect(Math.round(x - q.w / 2) + 3, Math.round(y) - 2, q.w - 5, 4); }
      drawSpr(ctx, name, x, y, p.flip); erase(() => drawSpr(gl, name, x, y, p.flip)); drawSpr(gl, name, x, y, p.flip, true);
      if (p.use === "well" && stageOf(s, "courier") >= 5) { ctx.fillStyle = "#8fbdd6"; for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(x) - 7, Math.round(y) - 36 + ((time * 30 + i * 6) % 20), 1, 3); }
      for (const [a, b] of CHIMNEY[p.sprite] ?? []) for (let i = 0; i < 6; i++) { const t = (time * 0.35 + i / 6 + p.x * 0.01) % 1, r = 2 + Math.floor(t * 6); ctx.fillStyle = `rgba(92,84,104,${(0.5 * (1 - t)).toFixed(2)})`; ctx.fillRect(Math.round(x + a - r / 2 - t * 16 + Math.sin(t * 9 + i) * 2), Math.round(y + b - t * 34), r, r); }
    } });
  }
  for (const n of m.nodes) {
    if (!g.nodeReady(n) || !sees(n.x, n.y, 30)) continue; const d = NODES[n.kind], name = d.sprite ?? "icon:" + d.icon, x = n.x - cx, y = n.y - cy; addLights(name, x, y, n.x);
    list.push({ y: n.y, draw: () => { shadow(ctx, x, y, 20); const j = g.gather?.n === n ? Math.round(Math.sin(time * 40)) : 0; drawSpr(ctx, name, x + j, y); erase(() => drawSpr(gl, name, x + j, y)); drawSpr(gl, name, x + j, y, false, true); if (n.kind === "mushroom" || n.kind === "crystals") { ctx.fillStyle = "#d8fff0"; const q = (time * 1.3 + n.x) % 2; if (q < 0.35) { ctx.fillRect(Math.round(x + (n.x % 9) - 4), Math.round(y - 14 - q * 10), 1, 3); ctx.fillRect(Math.round(x + (n.x % 9) - 5), Math.round(y - 13 - q * 10), 3, 1); } } } });
  }
  const person = (a: Actor) => {
    const x = a.x - cx, y = a.y - cy; if (!sees(a.x, a.y, 40)) return;
    list.push({ y: a.y, draw: () => {
      if (a.def?.work && !a.moving && a.sayT <= 0) {
        const w = a.def.work, q = (time * 0.8 + a.x) % 3;
        if (w === "sparks" && q < 0.7) for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? "#ffe08a" : "#ff9a3a"; ctx.fillRect(Math.round(x + 9 + Math.cos(i * 2.1) * q * 16), Math.round(y - 12 - Math.sin(i * 1.3 + 1) * q * 14 + q * q * 22), 1, 1); }
        if (w === "dust" && q < 1.4) for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgba(160,146,140,${(0.5 - q * 0.33).toFixed(2)})`; ctx.fillRect(Math.round(x - 10 - q * 7 - i * 3), Math.round(y - 2 - ((i * 3 + q * 5) % 7)), 2, 2); }
        if (w === "smoke") for (let i = 0; i < 4; i++) { const t = (time * 0.4 + i / 4) % 1; ctx.fillStyle = `rgba(150,142,160,${(0.5 * (1 - t)).toFixed(2)})`; ctx.fillRect(Math.round(x + 6 + Math.sin(t * 8 + i) * 2), Math.round(y - 20 - t * 18), 2, 2); }
        if (w === "motes") for (let i = 0; i < 4; i++) { const t = (time * 0.25 + i / 4) % 1; ctx.fillStyle = `rgba(255,216,130,${(0.8 * (1 - t)).toFixed(2)})`; ctx.fillRect(Math.round(x - 10 + i * 6 + Math.sin(t * 6 + i) * 2), Math.round(y - 8 - t * 28), 1, 1); }
      }
      if (a.look) { const f = a.moving ? Math.floor(a.t * (a.kind === "hero" ? 9 : 6)) % 4 : Math.floor(a.t * 1.5) % 2 ? 4 : 0; shadow(ctx, x, y, 14); drawChar(ctx, a.look, a.dir, f, x, y); erase(() => gl.drawImage(sheet(a.look!), f * CW, a.dir * CH, CW, CH, Math.round(x) - 12, Math.round(y) - 34, CW, CH)); }
      else if (a.sprite) { const q = spr(a.sprite), hop = a.moving ? Math.abs(Math.sin(a.t * 8)) * 2 : Math.floor(a.t * 2) % 2, flip = a.dir === 2 || (a.dir !== 1 && Math.floor(a.x / 40) % 2 === 0); shadow(ctx, x, y, Math.min(34, q.w - 8)); drawSpr(ctx, a.sprite, x, y - hop, flip); erase(() => drawSpr(gl, a.sprite!, x, y - hop, flip)); drawSpr(gl, a.sprite, x, y - hop, flip, true); }
    } });
  };
  g.actors.forEach(person); person(hero);
  for (const b of g.birds) if (sees(b.x, b.y - b.z, 20)) list.push({ y: b.y + (b.z > 0 ? 200 : 0), draw: () => {
    const x = Math.round(b.x - cx), y = Math.round(b.y - b.z - cy), f = b.dir; ctx.fillStyle = "#16121c";
    if (b.z > 0) { const up = Math.floor(time * 11 + b.x) % 2; ctx.fillRect(x - 2, y - 2, 5, 2); ctx.fillRect(x - 6, y - (up ? 5 : 1), 4, 1); ctx.fillRect(x + 3, y - (up ? 5 : 1), 4, 1); ctx.fillRect(x - 4, y - (up ? 4 : 2), 3, 1); ctx.fillRect(x + 2, y - (up ? 4 : 2), 3, 1); }
    else { const peck = Math.floor(time * 2.4 + b.y) % 5 === 0 ? 2 : 0; ctx.fillStyle = "rgba(8,6,14,0.4)"; ctx.fillRect(x - 3, y, 7, 1); const px = (a: number, b: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(f > 0 ? x + a : x - a - w + 1, y + b, w, h); }; px(-5, -6, 8, 5, "#07060c"); px(-7, -5, 3, 3, "#07060c"); px(1, -8 + peck, 5, 5, "#07060c"); px(-4, -5, 6, 3, "#2c2638"); px(-4, -5, 5, 1, "#6f6788"); px(2, -7 + peck, 3, 3, "#2c2638"); px(2, -7 + peck, 2, 1, "#6f6788"); px(4, -6 + peck, 1, 1, "#ffb52e"); px(6, -6 + peck, 2, 1, "#c79a3d"); px(-1, -1, 1, 2, "#8c6a2c"); px(1, -1, 1, 2, "#8c6a2c"); }
  } });
  list.sort((a, b) => a.y - b.y).forEach((i) => i.draw());

  // герой за зданием остаётся виден силуэтом
  const hidden = m.props.some((p) => { const q = spr(p.sprite); return !p.flat && q.h > 60 && hero.y < p.y - 2 && hero.y > p.y - q.h + 12 && Math.abs(hero.x - p.x) < q.w / 2 - 4; });
  if (hidden && hero.look) { ctx.globalAlpha = 0.4; drawChar(ctx, hero.look, hero.dir, hero.moving ? Math.floor(hero.t * 9) % 4 : 0, hero.x - cx, hero.y - cy); ctx.globalAlpha = 1; }

  for (const l of m.lamps) lights.push({ x: l.x - cx, y: l.y - cy, r: l.r, color: l.color, a: 0.6 + Math.sin(time * 5 + l.x) * 0.05 });
  lights.push({ x: hero.x - cx, y: hero.y - cy - 12, r: m.dark && bright < 0.46 ? 112 : 64, color: "#ffd9a0", a: m.outdoor ? lit * 0.42 : bright < 0.46 ? 0.7 : 0.25 });
  applyLight(ctx, vw, vh, sky, lights);
  ctx.globalAlpha = Math.min(1, lit * 1.15); ctx.drawImage(glowCv, 0, 0); ctx.globalAlpha = 1;
  // мягкий ореол поверх сцены
  if (lit > 0.3) { ctx.save(); ctx.globalCompositeOperation = "lighter"; for (const l of lights) if (l.r > 34 && l.x > -30 && l.x < vw + 30) { ctx.globalAlpha = 0.05 * lit; ctx.fillStyle = l.color; const r = Math.round(l.r * 0.32); ctx.fillRect(Math.round(l.x - r), Math.round(l.y - r * 0.7), r * 2, Math.round(r * 1.4)); ctx.fillRect(Math.round(l.x - r * 0.7), Math.round(l.y - r), Math.round(r * 1.4), r * 2); } ctx.restore(); }
  if (g.settings.weather) g.weather.draw(ctx, vw, vh, cx, cy);
  if (m.id === "ruins" || m.id === "mine") { ctx.fillStyle = "rgba(7,6,12,0.28)"; ctx.fillRect(0, 0, vw, 6); ctx.fillRect(0, vh - 6, vw, 6); }

  overlay(ctx, g, k, cx, cy);
}

function overlay(ctx: CanvasRenderingContext2D, g: Game, k: number, cx: number, cy: number) {
  const { vw, vh, hero, time, s } = g, F = 8 * k, bob = Math.round(Math.sin(time * 4) * 2);
  for (const a of g.actors) {
    const x = a.x - cx, y = a.y - cy; if (x < -30 || x > vw + 30 || y < -10 || y > vh + 50) continue;
    const top = y - (a.sprite ? spr(a.sprite).h + 4 : 34), near = Math.hypot(a.x - hero.x, a.y - hero.y) < 90;
    if (a.kind === "foe") { const sp = a.spawn!; if (near || a.chase) { const d = sp.level - s.level; text(ctx, `${sp.foes.length > 1 ? sp.foes.length + "× " : ""}ур. ${sp.level}`, x, top, d >= 3 ? "#ff6a52" : d >= 1 ? "#ffb14a" : "#c9c4b0", F); } if (a.sayT > 0) text(ctx, "!", x, top - F, "#ff6a52", 16); continue; }
    if (a.sayT > 0) { bubble(ctx, a.say, x, top, F, vw); continue; }
    const sign = a.def ? g.questSign(a.def.id) : null;
    if (sign) { text(ctx, sign, x, top + bob, sign === "!" ? "#ffe08a" : "#7dffe0", 16); if (near) text(ctx, a.def!.name, x, top - 13 + bob, "#e6d3a7", F); }
    // имя показываем только тому, с кем можно заговорить: ходящие жители не перекрывают экран надписями
    else if (near && a.guest && g.target?.kind === "npc" && g.target.a === a) text(ctx, `${a.guest.name} · ${a.guest.level}`, x, top, "#9fc8ff", F);
    else if (near && a.def && g.target?.kind === "npc" && g.target.a === a) text(ctx, a.def.name, x, top, "#e6d3a7", F);
  }
  // названия зданий рядом с героем
  for (const p of g.map.props) if (p.door && Math.abs(p.x - hero.x) < 60 && hero.y > p.y - 10 && hero.y < p.y + 46) text(ctx, p.label ?? "", p.x - cx, p.y - cy - 44, "#f6ecc9", F);
  if (g.gather) { const x = Math.round(g.gather.n.x - cx), y = Math.round(g.gather.n.y - cy - 34); ctx.fillStyle = "#07060c"; ctx.fillRect(x - 13, y - 1, 26, 5); ctx.fillStyle = "#f0cf6b"; ctx.fillRect(x - 12, y, Math.round((24 * g.gather.t) / g.gather.len), 3); }
  else if (g.target && g.target.kind !== "npc") { const x = Math.round(g.target.x - cx), y = Math.round(g.target.y - cy - (g.target.kind === "node" ? 34 : Math.min(74, spr(g.target.p.sprite).h + 6)) + bob); ctx.fillStyle = "#07060c"; ctx.fillRect(x - 4, y - 1, 9, 4); ctx.fillRect(x - 2, y + 3, 5, 3); ctx.fillStyle = "#f0cf6b"; ctx.fillRect(x - 3, y, 7, 2); ctx.fillRect(x - 1, y + 2, 3, 2); }

  // указатель цели: стрелка над точкой либо у края экрана
  const q = g.marker();
  if (q) {
    const x = q.x - cx, y = q.y - cy, inX = x > 14 && x < vw - 14, inY = y > 20 && y < vh - 20;
    if (inX && inY) { const yy = Math.round(y + bob), xx = Math.round(x); ctx.fillStyle = "#07060c"; ctx.fillRect(xx - 5, yy - 9, 11, 5); ctx.fillRect(xx - 3, yy - 4, 7, 3); ctx.fillRect(xx - 1, yy - 1, 3, 2); ctx.fillStyle = "#7dffe0"; ctx.fillRect(xx - 4, yy - 8, 9, 3); ctx.fillRect(xx - 2, yy - 5, 5, 3); ctx.fillRect(xx, yy - 2, 1, 2); }
    else { const an = Math.atan2(y - vh / 2, x - vw / 2), r = Math.min(vw, vh) * 0.36 + bob, ax = Math.round(vw / 2 + Math.cos(an) * r), ay = Math.round(vh / 2 + Math.sin(an) * r * 0.86); const cs = Math.cos(an), sn = Math.sin(an);
      for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const u = i * cs + j * sn + 4, v = Math.abs(j * cs - i * sn); if (u >= 0 && u <= 9 && v <= (9 - u) * 0.62) ctx.fillStyle = "#7dffe0"; else if (u >= -1.6 && v <= (11.4 - u) * 0.66 && u <= 11) ctx.fillStyle = "#07060c"; else continue; ctx.fillRect(ax + i, ay + j, 1, 1); } }
  }
  if (isNight(s.clock) && g.map.outdoor) { ctx.fillStyle = "rgba(16,12,38,0.12)"; ctx.fillRect(0, 0, vw, vh); }
}
