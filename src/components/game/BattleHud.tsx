"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FOE } from "@/game/data/foes";
import { ITEM } from "@/game/data/items";
import { WEATHER_NAME } from "@/game/render/effects";
import { game } from "@/game/engine";
import { Bar, Btn, Icon, useGame, useNav } from "./ui";

export function BattleHud({ scale }: { scale: number }) {
  const g = useGame(), b = g.battle!, h = b.hero, mine = b.phase === "hero", over = b.phase === "won" || b.phase === "lost" || b.phase === "fled";
  const top = useRef<HTMLDivElement>(null), bottom = useRef<HTMLDivElement>(null);
  // поле боя занимает место между панелями
  useLayoutEffect(() => {
    const fit = () => { const t = (top.current?.offsetHeight ?? 40) * scale + 4, m = (bottom.current?.offsetHeight ?? 120) * scale + 4; if (Math.abs(t - game.insets.top) > 2 || Math.abs(m - game.insets.bottom) > 2) { game.insets = { top: t, bottom: m }; game.resize(); } };
    fit(); const o = new ResizeObserver(fit); if (top.current) o.observe(top.current); if (bottom.current) o.observe(bottom.current); return () => o.disconnect();
  }, [scale]);
  const foe = b.at(b.cursor.x, b.cursor.y), seen = foe && !foe.hero ? foe : null, info = seen?.foe ? FOE[seen.foe.id] : null;
  return (
    <div className="battle">
      <div className="b-top" ref={top}>
        <p className={`turn ${mine ? "mine" : ""}`} role="status">{over ? "Бой окончен" : mine ? "Ваш ход" : "Ход противника"}<span>Раунд {b.round}</span>{b.setup.weather !== "clear" && b.setup.theme !== "ruins" && <span>{WEATHER_NAME[b.setup.weather]}</span>}</p>
        <p className="foe-info">{seen && info ? <><b>{seen.name}, {seen.level} ур.</b> {Math.ceil(seen.hp)}/{seen.max}. {info.desc}</> : b.lines.at(-1)}</p>
      </div>
      {!over && <div className="b-bottom slab" ref={bottom}>
        <div className="b-vit"><Bar v={h.hp} max={h.max} tone="hp" label="Здоровье" /><Bar v={h.en} max={h.maxEn} tone="en" label="Энергия" /><p className="ap" aria-label={`Очки действий: ${h.ap} из ${h.maxAp}`}><span>ОД</span>{Array.from({ length: h.maxAp }, (_, i) => <i key={i} className={i < h.ap ? "on" : ""} />)}</p></div>
        <div className="b-skills">{b.skills.map(({ a, locked }, i) => <button type="button" key={a.id} className={`skill ${b.ability === a.id && !b.item ? "on" : ""}`} disabled={!mine || !!locked || !b.canPay(a)} title={a.desc} aria-label={`${a.name}. ${a.desc} Очки действий: ${a.ap}, энергия: ${a.en}${locked ? `. Откроется на ${locked} уровне` : ""}`} onClick={(e) => { e.currentTarget.blur(); b.choose(a.id); }}><Icon name={a.id === "strike" && g.s.equip.weapon ? ITEM[g.s.equip.weapon].icon : a.icon} /><span>{a.name}</span><small>{locked ? `${locked} ур.` : <><i>{a.ap} ОД</i>{a.en > 0 && <i className="en">{a.en} эн</i>}</>}</small><kbd>{i + 1}</kbd></button>)}</div>
        <div className="b-side">
          <div className="belt">{g.s.belt.map((id, i) => { const n = id ? g.s.inv.find((q) => q.id === id)?.n ?? 0 : 0; return <button type="button" key={i} className={`slot ${b.item && b.item === id ? "on" : ""}`} disabled={!id || !mine || h.ap < 2} aria-label={id ? `${ITEM[id].name}, ${n} шт., 2 очка действий` : "Пустая ячейка пояса"} title={id ? ITEM[id].desc : undefined} onClick={(e) => { e.currentTarget.blur(); if (id) b.chooseItem(id); }}>{id && <Icon name={ITEM[id].icon} />}{n > 0 && <b>{n}</b>}<kbd>{i + 6}</kbd></button>; })}</div>
          <div className="b-end"><Btn className="main" disabled={!mine} onClick={(e) => { e.currentTarget.blur(); void b.endTurn(); }}>Конец хода<kbd>F</kbd></Btn>{b.setup.canFlee && <Btn disabled={!mine || h.ap < 3} onClick={(e) => { e.currentTarget.blur(); void b.flee(); }}>Уйти<kbd>R</kbd></Btn>}</div>
        </div>
      </div>}
      {over && <Later />}
    </div>
  );
}

/** Итог показывается с паузой, чтобы был виден последний удар. */
function Later() {
  const [on, set] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => set(true), 520); return () => window.clearTimeout(t); }, []);
  return on ? <Outcome /> : null;
}

function Outcome() {
  const g = useGame(), b = g.battle!, r = b.reward, ref = useRef<HTMLElement>(null);
  useNav(ref);
  return (
    <div className="veil light">
      <section ref={ref} className="frame outcome" role="dialog" aria-label="Итог боя">
        <h2>{b.phase === "won" ? "Победа" : b.phase === "lost" ? "Вы пали" : "Вы ушли"}</h2>
        {r && <><dl><div><dt>Опыт</dt><dd>+{r.xp}</dd></div><div><dt>Очки</dt><dd>+{r.score}</dd></div><div><dt>Кроны</dt><dd>+{r.crowns}</dd></div></dl>{(r.flawless || r.quick || b.setup.mult > 1) && <p className="tags">{r.flawless && <span>Без ран ×1,3</span>}{r.quick && <span>Быстро ×1,15</span>}{b.setup.mult > 1 && <span>Глубина ×{b.setup.mult.toFixed(2).replace(".", ",")}</span>}</p>}{r.items.length > 0 && <ul>{r.items.map(([id, n]) => <li key={id}><Icon name={ITEM[id].icon} />{ITEM[id].name}{n > 1 ? ` ×${n}` : ""}</li>)}</ul>}</>}
        {b.phase === "lost" && <p>Темнота, чужие шаги, запах спирта. Кто-то несёт вас в поселение.</p>}
        {b.phase === "fled" && <p>Противник остался позади. Он ещё там.</p>}
        <Btn className="main" data-first onClick={() => g.leaveBattle()}>{b.phase === "lost" ? "Очнуться" : "Продолжить"}</Btn>
      </section>
    </div>
  );
}
