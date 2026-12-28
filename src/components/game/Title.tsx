"use client";

import { useEffect, useRef, useState } from "react";
import { listSaves, type SaveMeta } from "@/game/core/save";
import { BASE } from "@/game/base";
import { game } from "@/game/engine";
import { sound } from "@/game/audio";
import { useNav } from "./ui";

export function Title() {
  const ref = useRef<HTMLElement>(null);
  const [saves, setSaves] = useState<SaveMeta[] | null>(null);
  useEffect(() => { const t = window.setTimeout(() => setSaves(listSaves().sort((a, b) => b.at - a.at)), 0); return () => window.clearTimeout(t); }, []);
  const last = saves?.[0];
  const items: [string, string, () => void][] = [
    ...(last ? [["Продолжить", `${last.name}, ${last.level} ур. ${last.place}`, () => { game.load(last.slot); }] as [string, string, () => void]] : []),
    ["Новая игра", "Создать персонажа", () => { game.screen = "create"; game.emit(); }],
    ...(last ? [["Загрузить", "Выбрать сохранение", () => { game.slotMode = "load"; game.open("slots"); }] as [string, string, () => void]] : []),
    ["Летопись", "Лучшие результаты", () => game.open("hall")],
    ["Настройки", "Звук, погода, управление", () => game.open("settings")],
    ["Управление", "Клавиши и касания", () => game.open("help")],
  ];
  return (
    <nav className="title" ref={ref} aria-label="Главное меню">
      <h1><img src={`${BASE}/art/logo.png`} width={292} height={58} alt="IMPERIUM" /></h1>
      <p className="tagline">Обычный житель. Огромная галактика.</p>
      {saves && <Menu key={saves.length} items={items} root={ref} />}
      <p className="record">Рекорд <b>{String(game.best).padStart(6, "0")}</b></p>
    </nav>
  );
}

function Menu({ items, root }: { items: [string, string, () => void][]; root: React.RefObject<HTMLElement | null> }) {
  useNav(root);
  return (
    <ul className="menu">
      {items.map(([label, hint, go], i) => (
        <li key={label}><button type="button" data-first={i === 0 || undefined} onClick={() => { sound.unlock(); sound.sfx("ok"); go(); }}><span>{label}</span><small>{hint}</small></button></li>
      ))}
    </ul>
  );
}
