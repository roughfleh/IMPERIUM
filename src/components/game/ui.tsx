"use client";

import { useEffect, useRef, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode, type RefObject } from "react";
import { game } from "@/game/engine";
import { REDRAWN } from "@/game/data/npcs";
import { sound } from "@/game/audio";
import { PORTRAIT_NAMES, type IconName, type PortraitName } from "@/game/render/atlas";
import { iconPos } from "@/game/render/assets";
import { CH, CW, sheet } from "@/game/render/characters";
import type { Look } from "@/game/types";

export function useGame() {
  useSyncExternalStore(game.subscribe, () => game.version, () => 0);
  return game;
}

/**
 * Управление окнами с клавиатуры: стрелки переводят фокус к ближайшему элементу,
 * Enter, Space и E нажимают, Escape закрывает.
 */
export function useNav(ref: RefObject<HTMLElement | null>, onEsc?: () => void, first = true) {
  const esc = useRef(onEsc);
  useEffect(() => { esc.current = onEsc; });
  useEffect(() => {
    const root = ref.current;
    if (first && root) (root.querySelector<HTMLElement>("[data-first]") ?? root.querySelector<HTMLElement>(".win-body button:not(:disabled)") ?? root.querySelector<HTMLElement>("button:not(:disabled)"))?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      const box = ref.current;
      if (!box) return;
      const input = e.target instanceof HTMLInputElement;
      if (e.code === "Escape") { if (esc.current) { e.preventDefault(); sound.sfx("back"); esc.current(); } return; }
      if (e.code === "Enter" && e.repeat) { e.preventDefault(); return; }
      if (e.code === "KeyE" && !input && !e.repeat) { (document.activeElement as HTMLElement | null)?.click?.(); return; }
      const dir: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], ...(input ? {} : { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }) };
      const d = dir[e.code];
      if (!d || (input && d[0])) return;
      e.preventDefault();
      const all = [...box.querySelectorAll<HTMLElement>("button:not(:disabled), input")], cur = document.activeElement as HTMLElement | null;
      if (!cur || !box.contains(cur)) { all[0]?.focus(); return; }
      const c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
      let best: HTMLElement | null = null, top = Infinity;
      for (const el of all) {
        if (el === cur) continue;
        const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, along = dx * d[0] + dy * d[1];
        if (along < 4) continue;
        const v = along + Math.abs(d[0] ? dy : dx) * 2.2;
        if (v < top) { top = v; best = el; }
      }
      if (best) { best.focus(); best.scrollIntoView({ block: "nearest" }); sound.sfx("tick"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ref, first]);
}

export function Btn({ children, className = "", snd = "ok", onClick, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { snd?: string }) {
  return (
    <button type="button" className={`btn ${className}`} onClick={(e) => { sound.unlock(); sound.sfx(snd); onClick?.(e); }} {...p}>
      {children}
    </button>
  );
}

/** Окно с рамкой, заголовком и кнопкой закрытия. */
export function Window({ title, onClose, children, className = "", foot }: { title: string; onClose: () => void; children: ReactNode; className?: string; foot?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useNav(ref, onClose);
  return (
    <div className="veil">
      <section ref={ref} className={`frame window ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="win-head"><h2>{title}</h2><Btn className="close" snd="back" aria-label="Закрыть" onClick={onClose}>×</Btn></header>
        <div className="win-body">{children}</div>
        {foot && <footer className="win-foot">{foot}</footer>}
      </section>
    </div>
  );
}

export function Icon({ name, size = 28 }: { name: IconName; size?: number }) {
  const p = iconPos(name), k = size / 28;
  return <i className="icon" aria-hidden style={{ width: size, height: size, backgroundSize: `${168 * k}px auto`, backgroundPosition: `${-p.x * k}px ${-p.y * k}px` }} />;
}

/** Крупный план лица из спрайта персонажа. Для тех, у кого нет написанного портрета. */
export function Mug({ look, size = 96 }: { look: Look; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), key = JSON.stringify(look);
  useEffect(() => {
    const cv = ref.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const l = JSON.parse(key) as Look, g = ctx.createLinearGradient(0, 0, 0, 24);
    g.addColorStop(0, "#2a2238"); g.addColorStop(1, "#120e1a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 24, 24);
    ctx.fillStyle = "rgba(255,177,74,.10)"; ctx.fillRect(0, 0, 24, 1); ctx.fillRect(0, 0, 1, 24);
    ctx.drawImage(sheet(l), 0, 0, CW, 26, 0, -2, CW, 26);
  }, [key]);
  return <canvas ref={ref} width={24} height={24} className="portrait" style={{ width: size, height: size, backgroundImage: "none" }} aria-hidden />;
}

export function Portrait({ name, size = 96 }: { name: PortraitName; size?: number }) {
  const redrawn = REDRAWN[name];
  if (redrawn) return <Mug look={redrawn} size={size} />;
  const i = PORTRAIT_NAMES.indexOf(name), k = size / 96;
  return <i className="portrait" aria-hidden style={{ width: size, height: size, backgroundSize: `${576 * k}px auto`, backgroundPosition: `${-(i % 6) * size}px ${-Math.floor(i / 6) * size}px` }} />;
}

/** Живой спрайт персонажа. dir задаёт поворот, walk включает шаг. */
export function Doll({ look, scale = 3, dir = 0, walk = true }: { look: Look; scale?: number; dir?: number; walk?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(look);
  useEffect(() => {
    const cv = ref.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const l = JSON.parse(key) as Look; let f = 0;
    const draw = () => { ctx.clearRect(0, 0, CW, CH); ctx.fillStyle = "rgba(5,4,9,.6)"; ctx.fillRect(5, 33, 14, 2); ctx.drawImage(sheet(l), (walk ? f % 4 : f % 2 ? 4 : 0) * CW, dir * CH, CW, CH, 0, 0, CW, CH); f++; };
    draw();
    const t = window.setInterval(draw, walk ? 170 : 620);
    return () => window.clearInterval(t);
  }, [key, dir, walk]);
  return <canvas ref={ref} width={CW} height={CH} className="doll" style={{ width: CW * scale, height: CH * scale }} role="img" aria-label="Ваш персонаж" />;
}

export function Bar({ v, max, tone, label }: { v: number; max: number; tone: "hp" | "en" | "xp"; label: string }) {
  const k = Math.max(0, Math.min(1, v / Math.max(1, max)));
  return (
    <div className={`bar ${tone} ${tone === "hp" && k < 0.3 ? "low" : ""}`} role="meter" aria-label={label} aria-valuenow={Math.floor(v)} aria-valuemin={0} aria-valuemax={max}>
      <b style={{ width: `${k * 100}%` }} />
      <span>{Math.floor(v)}/{max}</span>
    </div>
  );
}

/** Переключатель «влево, значение, вправо». */
export function Cycle({ label, value, onStep }: { label: string; value: ReactNode; onStep: (d: 1 | -1) => void }) {
  return (
    <div className="cycle"><span>{label}</span><div><Btn snd="tick" aria-label={`${label}: назад`} onClick={() => onStep(-1)}>◄</Btn><em>{value}</em><Btn snd="tick" aria-label={`${label}: вперёд`} onClick={() => onStep(1)}>►</Btn></div></div>
  );
}
