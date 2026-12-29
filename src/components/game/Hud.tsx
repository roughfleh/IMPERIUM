"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { derive, heroLook, timeText, xpNeed } from "@/game/core/formulas";
import { ITEM } from "@/game/data/items";
import { FOE } from "@/game/data/foes";
import { game, type Panel } from "@/game/engine";
import type { IconName } from "@/game/render/atlas";
import { WEATHER_NAME } from "@/game/render/effects";
import { sound } from "@/game/audio";
import { Bar, Btn, Doll, Icon, Mug, Portrait, useGame, useNav } from "./ui";

export const MENU: [Panel, IconName, string, string][] = [["inventory", "box", "Вещи", "I"], ["hero", "crestHelm", "Герой", "C"], ["journal", "letter", "Журнал", "J"], ["map", "tablet", "Карта", "M"], ["menu", "key", "Меню", "Esc"]];

export function Hud() {
  const g = useGame(), s = g.s, d = derive(s), t = g.tracked(), c = s.contract;
  const [, tick] = useState(0), track = useRef<HTMLElement>(null);
  // трекер становится прозрачным, когда герой оказывается под ним
  useEffect(() => { const i = window.setInterval(() => { const x = (game.hero.x - game.cam.x) / game.vw, y = (game.hero.y - game.cam.y) / game.vh; track.current?.classList.toggle("ghost", game.vw > game.vh ? x > 0.68 && y > 0.24 && y < 0.7 : x < 0.72 && y < 0.3); }, 160); return () => window.clearInterval(i); }, []);
  useEffect(() => { const i = window.setInterval(() => tick((n) => n + 1), 1000); return () => window.clearInterval(i); }, []);
  return (
    <div className={`hud ${g.talk || g.panel ? "dim" : ""}`} aria-hidden={!!g.talk || !!g.panel} onClick={() => (document.activeElement as HTMLElement | null)?.blur()}>
      <section className="plate slab" aria-label="Состояние героя">
        <div className="face"><Doll look={heroLook(s)} scale={1.5} walk={false} /></div>
        <div className="vit"><p><b>{s.name}</b><span>{s.level} ур.</span></p><Bar v={s.hp} max={d.maxHp} tone="hp" label="Здоровье" /><Bar v={s.en} max={d.maxEn} tone="en" label="Энергия" /><Bar v={s.xp} max={xpNeed(s.level)} tone="xp" label="Опыт" /></div>
      </section>
      <section className="scorebox" aria-label="Счёт"><p>Очки <b key={s.score} className="tickup">{String(s.score).padStart(6, "0")}</b></p><p className="rec">Рекорд <b>{String(g.best).padStart(6, "0")}</b></p></section>
      <section className="corner">
        <button type="button" className="slab mini" aria-label="Открыть карту" onClick={() => g.open("map")}><Mini /><span>{timeText(s.clock)} {s.loc === "ruins" ? `Ярус ${s.floor}` : g.map.outdoor ? WEATHER_NAME[s.weather] : ""}</span></button>
        <p className="purse"><Icon name="coins" size={14} />{s.crowns} кр.</p>
      </section>
      {<section ref={track} className="tracker" aria-label="Текущая цель">{!t && !c && <><h3>Своя дорога</h3><p>Знак «!» над жителем: есть работа. Подряды висят на доске у храма. Руины ждут за пустошью.</p></>}{t && <><h3>{t.title}</h3><p>{t.text}{t.need > 1 ? ` (${t.n}/${t.need})` : ""}</p></>}{c && <p className="sub">Подряд: {c.kind === "kill" ? FOE[c.target].name : ITEM[c.target].name} {c.got}/{c.need}</p>}</section>}
      {g.banner.t > 0 && <div className="banner" key={g.banner.text} role="status"><b>{g.banner.text}</b>{g.banner.sub && <span>{g.banner.sub}</span>}</div>}
      <ul className="toasts" aria-live="polite">{g.toasts.map((q) => <li key={q.id} className="slab"><Icon name={q.icon} /><div><b>{q.title}</b><span>{q.text}</span></div></li>)}</ul>
      <ol className="log" aria-label="Журнал событий">{g.lines.slice(g.toasts.length ? -2 : -5).map((l) => <li key={l.id} className={l.tone}>{l.text}</li>)}</ol>
      {!g.hinted && !g.talk && <p className="hint">{g.touch ? "Ведите крестовиной или коснитесь места на карте" : "WASD или стрелки: идти. E: говорить и осматривать"}</p>}
      {g.target && !g.talk && !g.gather && <button type="button" className="prompt slab" onClick={() => g.action()}>{!g.touch && <kbd>E</kbd>}{g.target.label}</button>}
      <nav className="dock" aria-label="Быстрый доступ">
        <div className="belt">{s.belt.map((id, i) => { const n = id ? s.inv.find((q) => q.id === id)?.n ?? 0 : 0; return <button type="button" key={i} className="slot" disabled={!id} aria-label={id ? `${ITEM[id].name}, ${n} шт.` : "Пустая ячейка пояса"} onClick={() => id && g.use(id)}>{id && <Icon name={ITEM[id].icon} />}{n > 0 && <b>{n}</b>}<kbd>{i + 1}</kbd></button>; })}</div>
        <div className="menu-keys">{MENU.map(([p, icon, label, key]) => <button type="button" key={p} className="slot" aria-label={label} title={label} onClick={() => g.open(p)}><Icon name={icon} />{p === "hero" && s.points > 0 && <b className="up">+</b>}<kbd>{key}</kbd></button>)}</div>
      </nav>
      {g.touch && <Pad />}
    </div>
  );
}

/** Мини-карта вокруг героя, обновляется восемь раз в секунду. */
function Mini() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d"); if (!ctx) return;
    const draw = () => {
      if (!game.mini || !game.hero) return; const m = game.map, W = 48, H = 32, hx = game.hero.x / 16, hy = game.hero.y / 16;
      const x0 = m.w <= W ? (m.w - W) / 2 : Math.max(0, Math.min(m.w - W, hx - W / 2)), y0 = m.h <= H ? (m.h - H) / 2 : Math.max(0, Math.min(m.h - H, hy - H / 2)), X = (v: number) => Math.round((v - x0) * 2), Y = (v: number) => Math.round((v - y0) * 2);
      ctx.imageSmoothingEnabled = false; ctx.fillStyle = "#07060c"; ctx.fillRect(0, 0, 96, 64); ctx.drawImage(game.mini, X(0), Y(0), m.w * 2, m.h * 2);
      if (m.id === "ruins" || m.id === "mine") { ctx.fillStyle = "#07060c"; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (!game.explored[y * m.w + x]) ctx.fillRect(X(x), Y(y), 2, 2); }
      const dot = (x: number, y: number, c: string, r = 2) => { ctx.fillStyle = "#07060c"; ctx.fillRect(X(x) - 1, Y(y) - 1, r + 2, r + 2); ctx.fillStyle = c; ctx.fillRect(X(x), Y(y), r, r); };
      for (const e of m.exits) dot((e.x + e.w / 2) / 16, e.y / 16, "#e6d3a7"); for (const a of game.actors) if (game.explored[Math.floor(a.y / 16) * m.w + Math.floor(a.x / 16)]) dot(a.x / 16, a.y / 16, a.kind === "foe" ? "#ff5140" : a.kind === "guest" ? "#9fc8ff" : "#f0cf6b", 1);
      const q = game.marker(); if (q && Math.floor(game.time * 3) % 2) dot(Math.max(x0 + 1, Math.min(x0 + W - 3, q.x / 16)), Math.max(y0 + 1, Math.min(y0 + H - 3, q.y / 16)), "#7dffe0", 3); dot(hx, hy, "#ffffff", 2);
    };
    draw(); const t = window.setInterval(draw, 125); return () => window.clearInterval(t);
  }, []);
  return <canvas ref={ref} width={96} height={64} />;
}

/** Сенсорный пульт: крестовина и кнопка действия. */
function Pad() {
  const g = useGame(), ref = useRef<HTMLDivElement>(null), [v, setV] = useState({ x: 0, y: 0 });
  const move = (e: PointerEvent) => { const r = ref.current!.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.hypot(x, y); const q = l < 0.18 ? { x: 0, y: 0 } : { x: x / Math.max(l, 0.6), y: y / Math.max(l, 0.6) }; game.stick = q; setV(q); };
  const stop = () => { game.stick = { x: 0, y: 0 }; setV({ x: 0, y: 0 }); };
  return (
    <>
      <div ref={ref} className="pad" role="group" aria-label="Крестовина" onPointerDown={(e) => { sound.unlock(); e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => { if (e.buttons || e.pressure) move(e); }} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}>
        <i className={v.y < -0.35 ? "u on" : "u"} /><i className={v.x < -0.35 ? "l on" : "l"} /><i className={v.x > 0.35 ? "r on" : "r"} /><i className={v.y > 0.35 ? "d on" : "d"} /><em style={{ transform: `translate(${Math.round(v.x * 12)}px, ${Math.round(v.y * 12)}px)` }} />
      </div>
      <button type="button" className={`act ${g.target ? "hot" : ""}`} onPointerDown={() => { sound.unlock(); g.action(); }} aria-label={g.target?.label ?? "Действие"}><b>{g.target ? (g.target.kind === "npc" ? "Речь" : g.target.kind === "node" ? "Сбор" : "Осмотр") : "Дело"}</b></button>
    </>
  );
}

/** Окно разговора с печатающимся текстом. */
export function TalkBox() {
  const g = useGame(), t = g.talk!, ref = useRef<HTMLElement>(null), [n, setN] = useState(g.calm ? t.text.length : 0), done = n >= t.text.length;
  useNav(ref, () => [...t.opts].reverse().find((o) => o.exit && !o.off)?.go(), false);
  useEffect(() => { if (done) { ref.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus({ preventScroll: true }); return; } const i = window.setTimeout(() => { setN((k) => k + 2); if (n % 6 === 0) sound.sfx("talk"); }, 26); return () => window.clearTimeout(i); }, [n, done]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (!done && ["Enter", "Space", "KeyE"].includes(e.code) && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); setN(t.text.length); } else if (done && /^Digit[1-9]$/.test(e.code)) { const o = t.opts[Number(e.code[5]) - 1]; if (o && !o.off) { sound.sfx("ok"); o.go(); } } };
    window.addEventListener("keydown", key, true); return () => window.removeEventListener("keydown", key, true);
  }, [done, t]);
  return (
    <section ref={ref} className={`frame talk ${t.portrait || t.look ? "" : "bare"}`} role="dialog" aria-label={t.who} onPointerDown={() => { if (!done) setN(t.text.length); }}>
      {t.portrait ? <div className="mug"><Portrait name={t.portrait} /></div> : t.look ? <div className="mug"><Mug look={t.look} /></div> : null}
      <div className="speech">
        <header><b>{t.who}</b>{t.role && <span>{t.role}</span>}</header>
        <p aria-hidden>{t.text.slice(0, n)}{!done && <i className="caret" />}</p><p className="sr" aria-live="polite">{t.text}</p>
        {done && <ul>{t.opts.map((o, i) => <li key={i}><Btn className="opt" disabled={o.off} onClick={o.go}>{o.label}{o.note && <small>{o.note}</small>}</Btn></li>)}</ul>}
      </div>
    </section>
  );
}
