/** Звук целиком синтезируется в браузере: короткие эффекты и простые мелодии по шагам. */
type Track = { bpm: number; bass: string; lead: string; pad: string; drum?: string; wave?: OscillatorType };
const N = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const freq = (n: string) => { const m = /^([A-G]#?)(\d)$/.exec(n); return m ? 440 * 2 ** ((N.indexOf(m[1]) - 9) / 12 + Number(m[2]) - 4) : 0; };

/** Одна нота на шестнадцатую, точка означает паузу. */
const TRACKS: Record<string, Track> = {
  title: { bpm: 62, bass: "D2 . . . . . . . A#1 . . . . . . . F1 . . . . . . . A1 . . . . . . .", lead: ". . D4 . F4 . A4 . . . D4 . F4 . A#4 . . . C4 . F4 . A4 . . . C#4 . E4 . G4 .", pad: "D3 . . . . . . . A#2 . . . . . . . F3 . . . . . . . E3 . . . . . . ." },
  town: { bpm: 74, bass: "D2 . . . D2 . . . A1 . . . . . A1 . G1 . . . G1 . . . A1 . . . C2 . . .", lead: "A3 . . D4 . . F4 . E4 . . C4 . . . . A#3 . . D4 . . G4 . F4 . E4 . C#4 . . .", pad: "F3 . . . . . . . E3 . . . . . . . D3 . . . . . . . E3 . . . . . . ." },
  temple: { bpm: 54, bass: "D2 . . . . . . . . . . . . . . . C2 . . . . . . . . . . . . . . .", lead: "D4 . . . F4 . . . E4 . . . D4 . . . C4 . . . E4 . . . G4 . . . E4 . . .", pad: "A3 . . . . . . . . . . . . . . . G3 . . . . . . . . . . . . . . .", wave: "sine" },
  waste: { bpm: 66, bass: "E1 . . . . . . . E1 . . . . . F1 . E1 . . . . . . . D1 . . . . . . .", lead: ". . . . B3 . . . . . C4 . . . . . . . . . B3 . A3 . . . F3 . . . . .", pad: "E3 . . . . . . . . . . . . . . . F3 . . . . . . . D3 . . . . . . ." },
  mine: { bpm: 58, bass: "C2 . . . . . C2 . . . . . . . . . C#2 . . . . . C#2 . . . . . . . . .", lead: ". . . . . . . . G4 . . F#4 . . . . . . . . . . . . G#4 . . G4 . . . .", pad: "C3 . . . . . . . . . . . . . . . C#3 . . . . . . . . . . . . . . .", wave: "sine" },
  ruins: { bpm: 60, bass: "F1 . . . . . . . . . . . B1 . . . F1 . . . . . . . . . . . E1 . . .", lead: "F4 . B4 . . . E5 . . . . . . . . . F4 . A#4 . . . D#5 . . . . . . . . .", pad: "F3 . . . . . . . B2 . . . . . . . F3 . . . . . . . A#2 . . . . . . .", wave: "sine" },
  battle: { bpm: 128, bass: "D2 . D2 D2 . D2 D2 . F2 . F2 F2 . F2 E2 . D2 . D2 D2 . D2 D2 . C2 . C2 C2 . C#2 C#2 .", lead: "D4 . . F4 . . A4 . G#4 . . A4 . . F4 . D4 . . F4 . . A4 . C5 . A#4 . A4 . C#4 .", pad: "D3 . . . . . . . F3 . . . . . . . D3 . . . . . . . C3 . . . . . . .", drum: "k . h . s . h . k . h k s . h . k . h . s . h . k k h . s . h s" },
  boss: { bpm: 112, bass: "C2 . C2 C2 . C2 F#2 . C2 . C2 C2 . C2 G2 . C2 . C2 C2 . C2 F#2 . C#2 . C#2 . F2 . G2 .", lead: "C4 . D#4 . F#4 . . . G4 . F#4 . D#4 . . . C4 . D#4 . F#4 . A4 . G#4 . . . F4 . C#4 .", pad: "C3 . . . . . . . D#3 . . . . . . . C3 . . . . . . . C#3 . . . . . . .", drum: "k . h k s . h . k . h . s . k h k . h k s . h . k k h . s s h s" },
};

class Sound {
  private ctx: AudioContext | null = null;
  private music: GainNode | null = null;
  private fx: GainNode | null = null;
  private timer = 0;
  private step = 0;
  private at = 0;
  private track = "";
  private vol = { music: 0.5, sfx: 0.7 };
  /** Вызывается после первого нажатия: до него браузер звук не разрешает. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return; }
    try {
      const c = new AudioContext(); this.ctx = c; this.music = c.createGain(); this.fx = c.createGain();
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600; this.music.connect(lp).connect(c.destination); this.fx.connect(c.destination); this.volume(this.vol.music, this.vol.sfx);
      this.timer = window.setInterval(() => this.schedule(), 90); this.at = c.currentTime + 0.1;
    } catch { /* звук недоступен, игра продолжается без него */ }
  }
  volume(music: number, sfx: number) { this.vol = { music, sfx }; if (this.music) this.music.gain.value = music * 0.34; if (this.fx) this.fx.gain.value = sfx * 0.5; }
  play(name: string) { if (this.track === name) return; this.track = name; this.step = 0; if (this.ctx) this.at = this.ctx.currentTime + 0.12; }
  pause(on: boolean) { if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()); }
  private tone(out: AudioNode, type: OscillatorType, f: number, t: number, len: number, v: number, slide = 0) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.02, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  private noise(out: AudioNode, t: number, len: number, v: number, cut: number, type: BiquadFilterType = "lowpass") {
    const c = this.ctx!, n = Math.floor(c.sampleRate * len), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); s.buffer = buf; q.type = type; q.frequency.value = cut; g.gain.value = v; s.connect(q).connect(g).connect(out); s.start(t);
  }
  private schedule() {
    const c = this.ctx, tr = TRACKS[this.track]; if (!c || !this.music || !tr || c.state !== "running" || this.vol.music <= 0) { if (c) this.at = c.currentTime + 0.1; return; }
    const len = 60 / tr.bpm / 4, b = tr.bass.split(" "), l = tr.lead.split(" "), p = tr.pad.split(" "), d = tr.drum?.split(" ");
    if (this.at < c.currentTime - 0.5) this.at = c.currentTime + 0.05;
    while (this.at < c.currentTime + 0.3) {
      const i = this.step % b.length, t = this.at, bar = Math.floor(this.step / b.length);
      if (freq(b[i])) this.tone(this.music, "triangle", freq(b[i]), t, len * 3.4, 0.55);
      if (freq(l[i]) && !(bar % 4 === 3 && !d)) this.tone(this.music, tr.wave ?? "square", freq(l[i]), t, len * (tr.wave ? 5 : 2.4), tr.wave ? 0.3 : 0.13);
      if (freq(p[i])) for (const m of [1, 1.004, 1.5]) this.tone(this.music, "sawtooth", freq(p[i]) * m, t, len * 7.6, 0.055);
      if (d?.[i] === "k") this.tone(this.music, "sine", 120, t, 0.12, 0.8, 40); if (d?.[i] === "s") this.noise(this.music, t, 0.11, 0.4, 1500, "highpass"); if (d?.[i] === "h") this.noise(this.music, t, 0.03, 0.18, 6000, "highpass");
      this.at += len; this.step++;
    }
  }
  sfx(name: string) {
    const c = this.ctx, o = this.fx; if (!c || !o || c.state !== "running" || this.vol.sfx <= 0) return;
    const t = c.currentTime + 0.005, T = (w: OscillatorType, f: number, d: number, l: number, v = 0.3, s = 0) => this.tone(o, w, f, t + d, l, v, s);
    switch (name) {
      case "tick": T("square", 520, 0, 0.03, 0.12); break;
      case "ok": T("square", 440, 0, 0.05, 0.16); T("square", 660, 0.05, 0.07, 0.16); break;
      case "back": T("square", 380, 0, 0.05, 0.14); T("square", 260, 0.05, 0.07, 0.14); break;
      case "no": T("square", 150, 0, 0.12, 0.2); break;
      case "talk": T("square", 300 + Math.random() * 90, 0, 0.025, 0.07); break;
      case "step": this.noise(o, t, 0.04, 0.1, 700); break;
      case "pick": T("square", 620, 0, 0.05, 0.16); T("square", 930, 0.05, 0.1, 0.16); break;
      case "coin": T("square", 980, 0, 0.05, 0.16); T("square", 1470, 0.05, 0.16, 0.14); break;
      case "dig": this.noise(o, t, 0.08, 0.3, 1100); T("triangle", 180, 0, 0.07, 0.3, 90); break;
      case "hit": this.noise(o, t, 0.09, 0.42, 1700); T("square", 210, 0, 0.09, 0.24, 70); break;
      case "crit": this.noise(o, t, 0.16, 0.5, 2600); T("square", 340, 0, 0.16, 0.3, 60); T("square", 760, 0.02, 0.1, 0.16, 200); break;
      case "hurt": this.noise(o, t, 0.14, 0.4, 800); T("sawtooth", 170, 0, 0.18, 0.26, 55); break;
      case "miss": this.noise(o, t, 0.08, 0.14, 3000, "highpass"); break;
      case "die": T("sawtooth", 260, 0, 0.36, 0.24, 40); this.noise(o, t, 0.3, 0.22, 600); break;
      case "shot": this.noise(o, t, 0.1, 0.5, 2300); T("square", 700, 0, 0.09, 0.2, 90); break;
      case "throw": T("triangle", 300, 0, 0.2, 0.24, 720); break;
      case "boom": this.noise(o, t, 0.42, 0.7, 500); T("sine", 110, 0, 0.36, 0.6, 30); break;
      case "acid": this.noise(o, t, 0.24, 0.24, 1500, "highpass"); T("sawtooth", 130, 0, 0.2, 0.18, 300); break;
      case "charge": T("sawtooth", 90, 0, 0.4, 0.22, 420); break;
      case "dash": this.noise(o, t, 0.16, 0.24, 1900, "highpass"); T("triangle", 260, 0, 0.14, 0.2, 640); break;
      case "guard": T("square", 180, 0, 0.12, 0.24); T("triangle", 360, 0.03, 0.2, 0.24); break;
      case "mark": T("square", 880, 0, 0.05, 0.14); T("square", 622, 0.06, 0.12, 0.14); break;
      case "heal": [523, 659, 784].forEach((f, i) => T("triangle", f, i * 0.07, 0.18, 0.3)); break;
      case "turn": T("triangle", 392, 0, 0.08, 0.24); T("triangle", 587, 0.08, 0.14, 0.24); break;
      case "quest": [392, 523, 659, 784].forEach((f, i) => T("square", f, i * 0.09, 0.2, 0.15)); break;
      case "level": [392, 494, 587, 784, 988].forEach((f, i) => T("square", f, i * 0.08, 0.26, 0.17)); break;
      case "win": [294, 370, 440, 587, 440, 587].forEach((f, i) => T("square", f, i * 0.11, 0.2, 0.17)); break;
      case "lose": [294, 277, 233, 147].forEach((f, i) => T("sawtooth", f, i * 0.2, 0.36, 0.2)); break;
      case "door": this.noise(o, t, 0.2, 0.3, 420); T("triangle", 120, 0, 0.16, 0.3, 70); break;
      case "caw": T("sawtooth", 520, 0, 0.09, 0.07, 340); T("sawtooth", 480, 0.13, 0.1, 0.06, 300); break;
      case "thunder": this.noise(o, t, 1.4, 0.5, 220); break;
      default:
    }
  }
}
export const sound = new Sound();
