"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { derive, FACTIONS, heroLook, plural, SLOTS, STATS, xpNeed } from "@/game/core/formulas";
import { dropSave, listSaves, SLOTS_LIST, type SaveMeta } from "@/game/core/save";
import { ABILITY, CLASS } from "@/game/data/classes";
import { FOE } from "@/game/data/foes";
import { ITEM, SHOPS } from "@/game/data/items";
import { QUEST, QUESTS } from "@/game/data/quests";
import { LORE } from "@/game/data/lore";
import { RACE } from "@/game/data/races";
import { BASE } from "@/game/base";
import { game } from "@/game/engine";
import type { FactionId, Item } from "@/game/types";
import { Btn, Cycle, Doll, Icon, Portrait, useGame, Window } from "./ui";

export function Panels() {
  const g = useGame(), close = () => g.open(null);
  switch (g.panel) {
    case "inventory": return <Inventory onClose={close} />;
    case "hero": return <Hero onClose={close} />;
    case "journal": return <Journal onClose={close} />;
    case "map": return <MapPanel onClose={close} />;
    case "shop": return <Shop key={g.shopId} onClose={close} />;
    case "menu": return <Pause onClose={close} />;
    case "settings": return <Settings onClose={() => g.open(g.screen === "play" ? "menu" : null)} />;
    case "help": return <Help onClose={() => g.open(g.screen === "play" ? "menu" : null)} />;
    case "hall": return <Hall onClose={() => g.open(g.screen === "play" ? "menu" : null)} />;
    case "slots": return <Slots onClose={() => g.open(g.screen === "play" ? "menu" : null)} />;
    default: return null;
  }
}
type P = { onClose: () => void };

function facts(it: Item): string[] {
  const out: string[] = [], n = (v: number) => (v > 0 ? `+${v}` : `${v}`);
  if (it.weapon) { out.push(`Урон ${it.weapon.dmg}`, it.weapon.range > 1 ? `Дальность ${it.weapon.range}` : "Ближний бой", `Растёт от: ${STATS.find((s) => s.id === it.weapon!.stat)!.name.toLowerCase()}`); if (it.weapon.acc) out.push(`Меткость ${n(it.weapon.acc)}`); }
  if (it.armor) out.push(`Защита ${n(it.armor)}`);
  for (const s of STATS) if (it.stats?.[s.id]) out.push(`${s.name} ${n(it.stats[s.id]!)}`);
  if (it.hp) out.push(`Здоровье ${n(it.hp)}`); if (it.en) out.push(`Энергия ${n(it.en)}`);
  return out;
}
const Card = ({ it, children }: { it: Item; children?: React.ReactNode }) => (
  <div className="card"><header><Icon name={it.icon} size={56} /><div><h3 className={`t${it.tier}`}>{it.name}</h3><p>{it.desc}</p></div></header><ul>{facts(it).map((f) => <li key={f}>{f}</li>)}</ul><div className="card-act">{children}</div></div>
);

function Inventory({ onClose }: P) {
  const g = useGame(), s = g.s, d = derive(s), [sel, setSel] = useState<string | null>(s.inv[0]?.id ?? null), have = s.inv.find((i) => i.id === sel), worn = SLOTS.find((q) => s.equip[q.id] === sel)?.id, it = sel && (have || worn) ? ITEM[sel] : null;
  const order = ["weapon", "armor", "consumable", "quest", "resource"], inv = [...s.inv].sort((a, b) => order.indexOf(ITEM[a.id].kind) - order.indexOf(ITEM[b.id].kind));
  return (
    <Window title="Вещи" onClose={onClose} className="inv" foot={<><span className="purse"><Icon name="coins" size={14} />{s.crowns} кр.</span><span>Урон {Math.round(d.dmg)}. Защита {Math.round(d.def)}.</span></>}>
      <div className="equip"><Doll look={heroLook(s)} scale={3} />{SLOTS.map((q) => { const id = s.equip[q.id]; return <button type="button" key={q.id} className={`slot big ${id && id === sel ? "on" : ""}`} aria-label={`${q.name}: ${id ? ITEM[id].name : "пусто"}`} onClick={() => id && setSel(id)}>{id ? <Icon name={ITEM[id].icon} /> : null}<small>{q.name}</small></button>; })}</div>
      <div className="grid">{inv.map((i) => <button type="button" key={i.id} className={`slot ${i.id === sel ? "on" : ""} t${ITEM[i.id].tier}`} aria-label={`${ITEM[i.id].name}, ${i.n} шт.`} onClick={() => setSel(i.id)} onDoubleClick={() => (ITEM[i.id].slot ? g.equip(i.id) : g.use(i.id))}><Icon name={ITEM[i.id].icon} />{i.n > 1 && <b>{i.n}</b>}{s.belt.includes(i.id) && <em />}</button>)}{Array.from({ length: Math.max(0, 20 - inv.length) }, (_, i) => <i key={i} className="slot void" />)}</div>
      {it ? <Card it={it}>
        {worn && !have && <Btn onClick={() => g.unequip(worn)}>Снять</Btn>}
        {have && it.slot && <Btn className="main" onClick={() => g.equip(it.id)}>Надеть</Btn>}
        {have && it.use && !it.use.throw && <Btn className="main" onClick={() => g.use(it.id)}>Применить</Btn>}
        {have && it.use && <Btn onClick={() => g.toBelt(it.id)}>{s.belt.includes(it.id) ? "Убрать с пояса" : "На пояс"}</Btn>}
        {have && it.kind !== "quest" && <Btn snd="back" onClick={() => g.drop(it.id)}>Выбросить</Btn>}
      </Card> : <div className="card empty"><p>{inv.length ? "Выберите предмет." : "Карманы пусты. Руду, травы и лом можно собирать за воротами."}</p></div>}
    </Window>
  );
}

function Hero({ onClose }: P) {
  const g = useGame(), s = g.s, d = derive(s), c = CLASS[s.classId];
  const rows: [string, string][] = [["Здоровье", `${Math.floor(s.hp)}/${d.maxHp}`], ["Энергия", `${Math.floor(s.en)}/${d.maxEn}`], ["Очки действий", `${d.ap}`], ["Урон оружия", `${Math.round(d.dmg)}`], ["Сила импульса", `${Math.round(d.mind)}`], ["Защита", `${Math.round(d.def)}`], ["Меткость", `${Math.round(d.acc)}`], ["Уклонение", `${Math.round(d.eva)}`], ["Крит", `${Math.round(d.crit)}%`]];
  return (
    <Window title={s.name} onClose={onClose} className="hero" foot={<><span>{RACE[s.raceId].name}, {c.name.toLowerCase()}</span><span>Опыт {s.xp}/{xpNeed(s.level)}</span></>}>
      <div className="col"><h3>Характеристики{s.points > 0 && <em>+{s.points}</em>}</h3><dl className="stats">{STATS.map((q) => <div key={q.id}><dt>{q.name}<small>{q.hint}</small></dt><dd>{d.stats[q.id]}</dd>{s.points > 0 && <Btn aria-label={`Повысить: ${q.name}`} onClick={() => g.raise(q.id)}>+</Btn>}</div>)}</dl></div>
      <div className="col"><h3>Показатели</h3><dl className="plain">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
      <div className="col"><h3>Приёмы</h3><ul className="abil">{c.abilities.map((a) => <li key={a.id} className={a.level > s.level ? "off" : ""} title={ABILITY[a.id].desc}><Icon name={ABILITY[a.id].icon} /><div><b>{ABILITY[a.id].name}</b><span>{a.level > s.level ? `с ${a.level} уровня` : `${ABILITY[a.id].ap} ОД, ${ABILITY[a.id].en} энергии`}</span></div></li>)}</ul>{c.provisional && <p className="note">Набор временный, до спецификации класса.</p>}</div>
      <ul className="rep" aria-label="Отношения">{(Object.keys(FACTIONS) as FactionId[]).map((f) => <li key={f}><span>{FACTIONS[f].replace("Галактическая ", "")}</span><i>{Array.from({ length: 11 }, (_, i) => { const v = i - 5, on = v === 0 || (v > 0 ? s.rep[f] >= v : s.rep[f] <= v); return <u key={i} className={v === 0 ? "z" : on ? (v > 0 ? "p" : "n") : ""} />; })}</i></li>)}</ul>
    </Window>
  );
}

function Journal({ onClose }: P) {
  const g = useGame(), s = g.s, list = QUESTS.filter((q) => s.quests[q.id]).sort((a, b) => Number(s.quests[a.id].done) - Number(s.quests[b.id].done)), [sel, setSel] = useState(list[0]?.id ?? ""), q = QUEST[sel], st = s.quests[sel], c = s.contract;
  const [lore, setLore] = useState(false), known = LORE.filter((e) => e.unlock(s)), [open, setOpen] = useState(known[0]?.id ?? "");
  const entry = known.find((e) => e.id === open) ?? known[0];
  return (
    <Window title="Журнал" onClose={onClose} className="journal" foot={<><span>Побеждено: {s.kills}</span><span>Глубина: ярус {s.maxFloor}</span><span>Очки: {s.score}</span></>}>
      <div className="tabs journal-tabs"><Btn className={lore ? "" : "on"} snd="tick" onClick={() => setLore(false)}>Задания</Btn><Btn className={lore ? "on" : ""} snd="tick" onClick={() => setLore(true)}>Знания {known.length}/{LORE.length}</Btn></div>
      {lore ? <>
        <div className="list">{known.map((e) => <Btn key={e.id} className={`opt ${e.id === entry?.id ? "on" : ""}`} onClick={() => setOpen(e.id)}>{e.title}</Btn>)}</div>
        <div className="about">{entry ? <><h3>{entry.title}</h3><p>{entry.text}</p></> : <p>Пока ничего. Загляните в поселение, на пустошь и в руины.</p>}</div>
      </> : <>
      <div className="list">{list.map((k) => <Btn key={k.id} className={`opt ${k.id === sel ? "on" : ""}`} onClick={() => setSel(k.id)}>{s.quests[k.id].done ? "✓ ".replace("✓", "■") : ""}{k.title}</Btn>)}</div>
      <div className="about">{q && st && <><h3>{q.title}</h3><p>{q.about}</p><ol>{q.stages.slice(0, st.done ? undefined : st.stage + 1).map((x, i) => { const done = st.done || i < st.stage; return <li key={i} className={done ? "done" : ""}>{x.text}{!done && (x.goal.count ?? 0) > 1 ? ` (${st.n}/${x.goal.count})` : ""}</li>; })}</ol>{st.done && <p className="outro">{q.outro}</p>}</>}
        {c && <><h3>Подряд с доски</h3><p>{c.kind === "kill" ? `Победить: ${FOE[c.target].name}` : `Собрать: ${ITEM[c.target].name}`}, {c.got} из {c.need}. Плата {c.crowns} кр. {c.got >= c.need ? "Готово, вернитесь к доске у храма." : ""}</p></>}</div>
      </>}
    </Window>
  );
}

function MapPanel({ onClose }: P) {
  const g = useGame(), ref = useRef<HTMLCanvasElement>(null), m = g.map, K = Math.min(6, Math.floor(400 / m.w), Math.floor(260 / m.h)), secret = m.id === "ruins" || m.id === "mine";
  useEffect(() => {
    const ctx = ref.current?.getContext("2d"); if (!ctx || !game.mini) return; ctx.imageSmoothingEnabled = false; ctx.drawImage(game.mini, 0, 0, m.w * K, m.h * K); ctx.fillStyle = "#07060c"; if (secret) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (!game.explored[y * m.w + x]) ctx.fillRect(x * K, y * K, K, K);
    const dot = (x: number, y: number, c: string, r: number) => { ctx.fillStyle = "#07060c"; ctx.fillRect(x * K - r - 1, y * K - r - 1, r * 2 + 2, r * 2 + 2); ctx.fillStyle = c; ctx.fillRect(x * K - r, y * K - r, r * 2, r * 2); };
    const known = (x: number, y: number) => !secret || !!game.explored[Math.floor(y) * m.w + Math.floor(x)]; m.exits.forEach((e, i) => { const x = Math.max(7 / K, Math.min(m.w - 7 / K, (e.x + e.w / 2) / 16)), y = Math.max(7 / K, Math.min(m.h - 7 / K, (e.y + e.h / 2) / 16)); if (!known(x, y)) return; dot(x, y, "#e6d3a7", i > 8 ? 6 : 5); ctx.fillStyle = "#07060c"; ctx.font = i > 8 ? "8px Tiny5" : "8px Unscii8"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(i + 1), x * K, y * K + 1); });
    for (const p of m.props) if ((p.use === "lift" || p.use === "stairs") && known(p.x / 16, p.y / 16)) dot(p.x / 16, p.y / 16, "#7dffe0", 3); const q = game.marker(); if (q) dot(q.x / 16, q.y / 16, "#7dffe0", 3); dot(game.hero.x / 16, game.hero.y / 16, "#ffffff", 3);
  }, [m, K, secret]);
  return (
    <Window title={g.placeName()} onClose={onClose} className="map">
      <canvas ref={ref} width={m.w * K} height={m.h * K} role="img" aria-label={`Карта: ${m.name}`} />
      <div className="legend"><ul>{m.exits.map((e, i) => <li key={i}><b>{i + 1}</b>{e.label}</li>)}</ul><ul className="keys"><li><i style={{ background: "#fff" }} />Вы</li><li><i style={{ background: "#7dffe0" }} />Цель{m.id === "ruins" ? ", подъёмник, спуск" : ""}</li></ul>{secret && <p>Тёмные места ещё не разведаны.</p>}</div>
    </Window>
  );
}

function Shop({ onClose }: P) {
  const g = useGame(), sh = SHOPS[g.shopId], s = g.s, [sell, setSell] = useState(false), goods = sell ? s.inv.filter((i) => sh.buys.includes(ITEM[i.id].kind)).map((i) => i.id) : sh.stock, [sel, setSel] = useState(goods[0] ?? ""), id = goods.includes(sel) ? sel : goods[0], it = id ? ITEM[id] : null;
  return (
    <Window title={sh.name} onClose={onClose} className="shop" foot={<><span className="purse"><Icon name="coins" size={14} />{s.crowns} кр.</span><span>{sell ? "Вы продаёте" : "Вы покупаете"}</span></>}>
      <div className="keeper"><Portrait name={sh.portrait} /><div className="tabs"><Btn className={sell ? "" : "on"} snd="tick" onClick={() => setSell(false)}>Купить</Btn><Btn className={sell ? "on" : ""} snd="tick" onClick={() => setSell(true)}>Продать</Btn></div></div>
      <div className="list goods">{goods.map((k) => { const n = s.inv.find((i) => i.id === k)?.n; return <button type="button" key={k} className={`ware ${k === id ? "on" : ""}`} onClick={() => setSel(k)} onDoubleClick={() => (sell ? g.sell(k) : g.buy(k))}><Icon name={ITEM[k].icon} /><span className={`t${ITEM[k].tier}`}>{ITEM[k].name}{n ? ` ×${n}` : ""}</span><b className={!sell && g.price(k, false) > s.crowns ? "poor" : ""}>{g.price(k, sell)}</b></button>; })}{!goods.length && <p className="none">Продать нечего.</p>}</div>
      {it && id && <Card it={it}><Btn className="main" disabled={!sell && g.price(id, false) > s.crowns} onClick={() => (sell ? g.sell(id) : g.buy(id))}>{sell ? "Продать" : "Купить"} за {g.price(id, sell)}</Btn></Card>}
    </Window>
  );
}

function Pause({ onClose }: P) {
  const g = useGame();
  return (
    <Window title="Пауза" onClose={onClose} className="pause">
      <Btn className="opt" onClick={onClose}>Продолжить</Btn>
      <Btn className="opt" onClick={() => { game.slotMode = "save"; g.open("slots"); }}>Сохранить</Btn>
      <Btn className="opt" onClick={() => { game.slotMode = "load"; g.open("slots"); }}>Загрузить</Btn>
      <Btn className="opt" onClick={() => g.open("hall")}>Летопись</Btn>
      <Btn className="opt" onClick={() => g.open("settings")}>Настройки</Btn>
      <Btn className="opt" onClick={() => g.open("help")}>Управление</Btn>
      <Btn className="opt" snd="back" onClick={() => g.toTitle()}>Сохранить и выйти в меню</Btn>
    </Window>
  );
}

function Slots({ onClose }: P) {
  const g = useGame(), save = g.slotMode === "save", [list, setList] = useState<SaveMeta[]>(() => listSaves()), [msg, setMsg] = useState("");
  return (
    <Window title={save ? "Сохранить игру" : "Загрузить игру"} onClose={onClose} className="slots" foot={<span role="status">{msg || (save ? "Автосохранение игра ведёт сама." : "Прогресс хранится в этом браузере.")}</span>}>
      {SLOTS_LIST.filter((k) => !save || k !== "auto").map((k) => { const m = list.find((q) => q.slot === k); return (
        <div key={k} className="save"><Btn className="opt" disabled={!save && !m} onClick={() => { if (save) { setMsg(g.save(k) ? `Сохранено в ячейку ${k}.` : "Не удалось сохранить: хранилище браузера недоступно."); setList(listSaves()); } else if (!g.load(k)) setMsg("Сохранение повреждено и не читается."); }}><b>{k === "auto" ? "Авто" : k}</b>{m ? <span>{m.name}, {CLASS[m.classId]?.name.toLowerCase()} {m.level} ур.<small>{m.place}. {m.score} {plural(m.score, "очко", "очка", "очков")}. {new Date(m.at).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></span> : <span>Пусто</span>}</Btn>{m && <Btn snd="back" aria-label={`Удалить сохранение ${k}`} onClick={() => { dropSave(k); setList(listSaves()); setMsg("Сохранение удалено."); }}>×</Btn>}</div>); })}
    </Window>
  );
}

function Settings({ onClose }: P) {
  const g = useGame(), s = g.settings, vol = (v: number) => "█".repeat(Math.round(v * 5)) + "░".repeat(5 - Math.round(v * 5)), move = (v: number, d: number) => Math.max(0, Math.min(1, Math.round((v + d * 0.2) * 5) / 5)), modes = ["auto", "on", "off"] as const;
  return (
    <Window title="Настройки" onClose={onClose} className="settings">
      <Cycle label="Музыка" value={vol(s.music)} onStep={(d) => g.setSettings({ music: move(s.music, d) })} />
      <Cycle label="Звуки" value={vol(s.sfx)} onStep={(d) => g.setSettings({ sfx: move(s.sfx, d) })} />
      <Cycle label="Погода" value={s.weather ? "Есть" : "Нет"} onStep={() => g.setSettings({ weather: !s.weather })} />
      <Cycle label="Тряска экрана" value={s.shake ? "Есть" : "Нет"} onStep={() => g.setSettings({ shake: !s.shake })} />
      <Cycle label="Сенсорный пульт" value={{ auto: "Авто", on: "Всегда", off: "Скрыт" }[s.touch]} onStep={(d) => g.setSettings({ touch: modes[(modes.indexOf(s.touch) + d + 3) % 3] })} />
    </Window>
  );
}

const KEYS: [string, [string, string][]][] = [
  ["В мире", [["WASD, стрелки", "Идти"], ["E, Space", "Говорить, осматривать, собирать"], ["1–4", "Предмет с пояса"], ["I, C, J, M", "Вещи, герой, журнал, карта"], ["Esc", "Пауза и сохранение"]]],
  ["В бою", [["Стрелки", "Выбрать клетку"], ["E, Space", "Шагнуть или ударить"], ["1–5", "Приём"], ["6–9", "Предмет с пояса"], ["Q", "Следующий противник"], ["F, R", "Конец хода, отступить"]]],
  ["Касания", [["Крестовина", "Идти"], ["Касание карты", "Дойти и заговорить"], ["Касание клетки", "Первое: прогноз, второе: действие"]]],
];
function Help({ onClose }: P) {
  return <Window title="Управление" onClose={onClose} className="help">{KEYS.map(([h, rows]) => <div key={h}><h3>{h}</h3><dl className="plain">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>)}<div><h3>Правила боя</h3><p>Шаг стоит 1 очко действий, удар 3. Препятствие на линии выстрела снижает меткость на 33. Красные клетки попадут под удар в следующий ход.</p></div></Window>;
}

type Row = { name: string; raceId: string; classId: string; level: number; floor: number; score: number };
function Hall({ onClose }: P) {
  const g = useGame(), [rows, setRows] = useState<Row[] | null>(null), [err, setErr] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const read = useCallback(async () => { try { const r = await fetch(`${BASE}/api/hall`, { cache: "no-store" }), d = (await r.json()) as { top?: Row[]; error?: string }; if (!r.ok || !d.top) throw new Error(d.error); setRows(d.top); setErr(""); } catch { setErr("Летопись сейчас недоступна. Игра и сохранения работают без неё."); } }, []);
  useEffect(() => { const t = window.setTimeout(() => void read(), 0); return () => window.clearTimeout(t); }, [read]);
  const publish = async () => { setBusy(true); const e = await g.publish(); setMsg(e || "Записано. Другие игроки встретят вашего героя на площади."); setBusy(false); void read(); };
  return (
    <Window title="Летопись" onClose={onClose} className="hall" foot={g.screen === "play" ? <><span role="status">{msg || `Ваш счёт: ${g.s.score}`}</span><Btn className="main" disabled={busy} onClick={() => void publish()}>{busy ? "Пишем" : "Записать себя"}</Btn></> : undefined}>
      {err ? <p className="none">{err} <Btn onClick={() => void read()}>Повторить</Btn></p> : !rows ? <p className="none">Листаем страницы...</p> : !rows.length ? <p className="none">Страницы чистые. Записать себя можно из меню паузы во время игры.</p> : (
        <table><thead><tr><th>№</th><th>Имя</th><th>Класс</th><th>Ур.</th><th>Ярус</th><th>Очки</th></tr></thead><tbody>{rows.map((r, i) => <tr key={i} className={i < 3 ? "top" : ""}><td>{i + 1}</td><td>{r.name}</td><td>{CLASS[r.classId]?.name ?? r.classId}</td><td>{r.level}</td><td>{r.floor}</td><td>{r.score}</td></tr>)}</tbody></table>)}
    </Window>
  );
}
