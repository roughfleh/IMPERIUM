"use client";

import { useRef, useState } from "react";
import { baseStats, heroLook, pick, STATS } from "@/game/core/formulas";
import { ABILITY, CLASS, CLASSES } from "@/game/data/classes";
import { ITEM } from "@/game/data/items";
import { DYES, HAIR_COLORS, HAIR_NAMES, RACE, RACES, START_CLOTHES } from "@/game/data/races";
import { game } from "@/game/engine";
import type { HeroLook } from "@/game/types";
import { Btn, Cycle, Doll, Icon, useNav } from "./ui";

const TABS = ["Раса", "Класс", "Облик", "Одежда"] as const;
const NAMES = ["Кай", "Рена", "Торвик", "Иса", "Мортен", "Лада", "Озрик", "Веста", "Драган", "Нора", "Сигур", "Мира"];
const NAME_OK = /^[\p{L}\p{N}][\p{L}\p{N} '-]{1,13}$/u;
const rand = (n: number) => Math.floor(Math.random() * n);

export function Creator() {
  const ref = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState(0), [dir, setDir] = useState(0), [name, setName] = useState(""), [warn, setWarn] = useState(""), [sure, setSure] = useState(false);
  const [raceId, setRace] = useState(RACES[0].id), [classId, setClass] = useState("mercenary"), [outfit, setOutfit] = useState("coat");
  const [look, setLook] = useState<HeroLook>({ skin: 0, hair: 0, hairColor: 1, face: 0, broad: false, dye: 1 });
  const back = () => { game.screen = "title"; game.emit(); };
  useNav(ref, back);

  const race = RACE[raceId], cls = CLASS[classId], stats = baseStats(raceId, classId);
  const doll = heroLook({ raceId, look, equip: { weapon: null, body: outfit, head: null, trinket: null } });
  const set = (p: Partial<HeroLook>) => setLook((l) => ({ ...l, ...p }));
  const step = (k: "hair" | "face", n: number, d: number) => set({ [k]: (look[k] + d + n) % n });
  const shuffle = () => { const r = pick(RACES); setRace(r.id); setClass(pick(CLASSES).id); setOutfit(pick(START_CLOTHES)); setLook({ skin: rand(r.skins.length), hair: rand(r.hairs.length), hairColor: rand(HAIR_COLORS.length), face: rand(r.faces.length), broad: Math.random() < 0.4, dye: rand(DYES.length) }); setName(pick(NAMES)); setWarn(""); };
  const go = () => { const n = name.trim(); if (!NAME_OK.test(n)) { setWarn("Имя: от 2 до 14 букв или цифр."); ref.current?.querySelector("input")?.focus(); return; } const old = !sure && !game.keepAuto(); if (old) { setSure(true); setWarn("Все ячейки заняты: автосохранение прежнего героя будет заменено. Нажмите «В путь» ещё раз."); return; } game.newGame({ name: n, raceId, classId, look, outfit }); };

  return (
    <div className="veil solid">
      <section ref={ref} className="frame window creator" aria-label="Создание персонажа">
        <aside className="who">
          <div className="plinth"><Doll look={doll} scale={4} dir={dir} /></div>
          <div className="turn"><Btn snd="tick" aria-label="Повернуть влево" onClick={() => setDir([1, 3, 0, 2][dir])}>◄</Btn><span>{race.name}</span><Btn snd="tick" aria-label="Повернуть вправо" onClick={() => setDir([2, 0, 3, 1][dir])}>►</Btn></div>
          <label className="name"><span>Имя</span><input value={name} maxLength={14} autoComplete="off" spellCheck={false} placeholder="Введите имя" aria-invalid={!!warn} onChange={(e) => { setName(e.target.value); setWarn(""); }} onKeyDown={(e) => { if (e.key === "Enter") go(); }} /></label>
          {warn && <p className="warn" role="alert">{warn}</p>}
          <dl className="mini-stats">{STATS.map((s) => <div key={s.id}><dt>{s.name}</dt><dd>{stats[s.id]}</dd></div>)}</dl>
        </aside>
        <div className="choices">
          <div className="tabs" role="tablist">{TABS.map((t, i) => <Btn key={t} role="tab" aria-selected={tab === i} data-first={i === 0 || undefined} className={tab === i ? "on" : ""} snd="tick" onClick={() => setTab(i)}>{t}</Btn>)}</div>
          <div className="pane">
            {tab === 0 && <><div className="list">{RACES.map((r) => <Btn key={r.id} className={`opt ${r.id === raceId ? "on" : ""}`} aria-pressed={r.id === raceId} onClick={() => { setRace(r.id); set({ skin: 0, hair: 0, face: 0 }); }}>{r.name}</Btn>)}</div><div className="about"><h3>{race.name}</h3><p>{race.blurb}</p><Mods stats={race.stats} /></div></>}
            {tab === 1 && <><div className="list two tight">{CLASSES.map((c) => <Btn key={c.id} className={`opt ${c.id === classId ? "on" : ""}`} aria-pressed={c.id === classId} onClick={() => setClass(c.id)}><Icon name={c.icon} size={21} />{c.name}</Btn>)}</div><div className="about"><div className="lead"><h3>{cls.name}</h3><Mods stats={cls.stats} /></div><p>{cls.blurb}</p><p className="skills">Приёмы: {cls.abilities.map((a) => ABILITY[a.id].name + (a.level > 1 ? ` (${a.level} ур.)` : "")).join(", ")}.</p>{cls.provisional && <p className="note">Набор временный, до спецификации класса.</p>}</div></>}
            {tab === 2 && <div className="rows">
              <Swatches label="Кожа" colors={race.skins} value={look.skin} onPick={(i) => set({ skin: i })} />
              <Cycle label={race.hairLabel} value={HAIR_NAMES[race.hairs[look.hair % race.hairs.length]]} onStep={(d) => step("hair", race.hairs.length, d)} />
              {race.hairLabel === "Причёска" && <Swatches label="Цвет волос" colors={HAIR_COLORS} value={look.hairColor} onPick={(i) => set({ hairColor: i })} />}
              <Cycle label="Лицо" value={race.faces[look.face % race.faces.length]} onStep={(d) => step("face", race.faces.length, d)} />
              <Cycle label="Сложение" value={look.broad ? "Крепкое" : "Лёгкое"} onStep={() => set({ broad: !look.broad })} />
            </div>}
            {tab === 3 && <><div className="list">{START_CLOTHES.map((id) => <Btn key={id} className={`opt ${id === outfit ? "on" : ""}`} aria-pressed={id === outfit} onClick={() => setOutfit(id)}><Icon name={ITEM[id].icon} />{ITEM[id].name}</Btn>)}</div><div className="about"><h3>{ITEM[outfit].name}</h3><p>{ITEM[outfit].desc}</p><Swatches label="Краска" colors={DYES.map((d) => d.color)} names={DYES.map((d) => d.name)} value={look.dye} onPick={(i) => set({ dye: i })} /></div></>}
          </div>
          <div className="actions"><Btn snd="back" onClick={back}>Назад</Btn><Btn onClick={shuffle}>Случайно</Btn><Btn className="main" onClick={go}>В путь</Btn></div>
        </div>
      </section>
    </div>
  );
}

function Mods({ stats }: { stats: Partial<Record<string, number>> }) {
  return <p className="mods">{STATS.filter((s) => stats[s.id]).map((s) => <span key={s.id} className={stats[s.id]! > 0 ? "up" : "down"}>{s.name} {stats[s.id]! > 0 ? "+" : ""}{stats[s.id]}</span>)}</p>;
}
function Swatches({ label, colors, names, value, onPick }: { label: string; colors: string[]; names?: string[]; value: number; onPick: (i: number) => void }) {
  return <div className="swatches"><span>{label}</span><div>{colors.map((c, i) => <Btn key={c} snd="tick" className={i === value ? "on" : ""} style={{ background: c }} aria-pressed={i === value} aria-label={`${label}: ${names?.[i] ?? i + 1}`} onClick={() => onPick(i)} />)}</div></div>;
}
