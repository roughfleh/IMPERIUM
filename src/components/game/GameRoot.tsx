"use client";

import { useEffect, useRef, useState } from "react";
import { sound } from "@/game/audio";
import { BASE } from "@/game/base";
import { game } from "@/game/engine";
import { BattleHud } from "./BattleHud";
import { Creator } from "./Creator";
import { Hud, TalkBox } from "./Hud";
import { Panels } from "./Panels";
import { Title } from "./Title";
import { useGame } from "./ui";

/** Масштаб интерфейса: целое число экранных пикселей на пиксель рамок и шрифта. */
function measure() {
  const w = window.innerWidth, h = window.innerHeight, raw = Math.min(w / 620, h / 344);
  const s = raw >= 3 && w >= 2300 ? 3 : raw >= 2 ? 2 : raw >= 1.5 && window.devicePixelRatio >= 1.5 ? 1.5 : 1;
  return { s, narrow: w / s < 580, short: h / s < 460 };
}

export function GameRoot() {
  const g = useGame();
  const cv = useRef<HTMLCanvasElement>(null);
  const [ui, setUi] = useState({ s: 1, narrow: false, short: false });

  useEffect(() => {
    if (!cv.current) return;
    const off = game.attach(cv.current), size = () => setUi(measure()), wake = () => sound.unlock();
    size();
    window.addEventListener("resize", size); window.addEventListener("pointerdown", wake); window.addEventListener("pointerup", wake);
    return () => { off(); window.removeEventListener("resize", size); window.removeEventListener("pointerdown", wake); window.removeEventListener("pointerup", wake); };
  }, []);

  const play = g.screen === "play";
  return (
    <main className={`stage ${play ? "in-play" : ""}`}>
      {!play && <img className="backdrop" src={`${BASE}/art/title.png`} alt="" />}
      <canvas
        ref={cv} className="world" aria-label="Игровое поле"
        onPointerDown={(e) => { sound.unlock(); game.pointer(e.clientX, e.clientY, "down", e.pointerType === "mouse"); }}
        onPointerMove={(e) => { if (e.pointerType === "mouse") game.pointer(e.clientX, e.clientY, "move", true); }}
        onContextMenu={(e) => e.preventDefault()}
      />
      <div className={`ui ${ui.narrow ? "narrow" : "wide"} ${ui.short ? "short" : ""} ${g.touch ? "touch" : ""}`} style={{ zoom: ui.s }}>
        {g.screen === "loading" && <p className="loading" role="status">Загрузка<span>...</span></p>}
        {g.screen === "title" && !g.panel && <Title />}
        {g.screen === "create" && <Creator />}
        {play && !g.battle && <Hud />}
        {play && g.battle && <BattleHud scale={ui.s} />}
        {play && g.talk && <TalkBox key={g.talk.key} />}
        {g.panel && <Panels />}
      </div>
    </main>
  );
}
