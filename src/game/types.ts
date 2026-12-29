import type { IconName, PortraitName, SpriteName } from "./render/atlas";

export type StatId = "might" | "agility" | "endurance" | "intellect" | "will";
export type Stats = Record<StatId, number>;
export type Slot = "weapon" | "body" | "head" | "trinket";
export type FactionId = "empire" | "inquisition" | "temple" | "free";
/** 0 вниз, 1 влево, 2 вправо, 3 вверх */
export type Dir = 0 | 1 | 2 | 3;

/* ---------- внешний вид ---------- */
export type HairStyle = "none" | "short" | "long" | "knot" | "mohawk" | "wild" | "ridge" | "crystal" | "antenna" | "fin";
export type Outfit = "overalls" | "coat" | "robe" | "jacket" | "plate" | "ancient" | "vest" | "uniform";
export type Headgear = "none" | "hood" | "crestHelm" | "goggles" | "mask" | "wideHat" | "cap" | "minerHelm";
export type WeaponLook = "none" | "blade" | "hammer" | "rifle" | "staff" | "pistol" | "knife";
/** Первые пять силуэтов остались от прежних рас: ими нарисованы старые сохранения и гости из летописи. */
export type Painter = "human" | "horned" | "grey" | "stone" | "machine" | "mammoth" | "giant" | "atlant" | "dusk" | "fourarm" | "obsidian" | "clay" | "synth";

export type Look = {
  painter: Painter;
  skin: string;
  hair: HairStyle;
  hairColor: string;
  /** 0 чистое лицо, 1 борода, 2 шрам, 3 роспись */
  face: number;
  broad: boolean;
  outfit: Outfit;
  dye: string;
  headgear: Headgear;
  headDye?: string;
  scarf?: string;
  small?: boolean;
};

/* ---------- данные ---------- */
export type Race = {
  id: string;
  name: string;
  blurb: string;
  painter: Painter;
  stats: Partial<Stats>;
  skins: string[];
  hairs: HairStyle[];
  hairLabel: string;
  faces: string[];
};

export type GameClass = {
  id: string;
  name: string;
  blurb: string;
  /** true — набор приёмов временный, до отдельной спецификации */
  provisional: boolean;
  stats: Partial<Stats>;
  abilities: { id: string; level: number }[];
  items: [string, number][];
  icon: IconName;
};

export type Effect =
  | { kind: "push"; cells: number }
  | { kind: "stun"; turns: number; chance: number }
  | { kind: "mark"; turns: number; bonus: number }
  | { kind: "burn"; turns: number; dmg: number }
  | { kind: "guard"; bonus: number }
  | { kind: "heal"; base: number; stat: StatId; mult: number }
  | { kind: "fire"; turns: number; dmg: number };

export type Ability = {
  id: string;
  name: string;
  desc: string;
  icon: IconName;
  ap: number;
  en: number;
  target: "foe" | "self" | "cell" | "around";
  range: "weapon" | number;
  /** множитель урона, 0 — приём без урона */
  power: number;
  scale: "weapon" | "mind";
  pierce?: number;
  accuracy?: number;
  dash?: boolean;
  effects?: Effect[];
};

export type Item = {
  id: string;
  name: string;
  desc: string;
  icon: IconName;
  kind: "weapon" | "armor" | "consumable" | "resource" | "quest";
  slot?: Slot;
  price: number;
  tier: 0 | 1 | 2 | 3;
  weapon?: { dmg: number; range: number; look: WeaponLook; stat: StatId; acc?: number; mind?: number };
  armor?: number;
  stats?: Partial<Stats>;
  hp?: number;
  en?: number;
  outfit?: Outfit;
  headgear?: Headgear;
  dye?: string;
  use?: { hp?: number; en?: number; cure?: boolean; throw?: { dmg: number; radius: number; fire?: number } };
};

export type FoeSkill = "pounce" | "slam" | "beam" | "acid" | "drain" | "summon";
export type Foe = {
  /** как существо двигается в покое: зверь, тяжёлый, парящий, слизь, машина */
  anim?: "beast" | "heavy" | "float" | "ooze" | "machine";
  id: string;
  name: string;
  desc: string;
  sprite: SpriteName;
  hp: number;
  dmg: number;
  def: number;
  acc: number;
  eva: number;
  speed: number;
  range: number;
  ai: "rusher" | "shooter" | "brute";
  skill?: FoeSkill;
  xp: number;
  score: number;
  crowns: [number, number];
  /** [предмет, шанс, максимум штук] */
  loot: [string, number, number][];
  floats?: boolean;
  boss?: boolean;
};

export type GoalType = "talk" | "collect" | "kill" | "floor" | "event";
export type QuestStage = { text: string; goal: { type: GoalType; target: string; count?: number; where?: string; /** кто поможет с этапом: [персонаж, флаг, после которого он уже сказал своё] */ ask?: [string, string][] } };
export type Quest = {
  id: string;
  title: string;
  giver: string;
  about: string;
  /** показывать «!» над заказчиком, когда условие выполнено */
  offered: (s: GameState) => boolean;
  stages: QuestStage[];
  outro: string;
  reward: { xp: number; score: number; crowns?: number; items?: [string, number][] };
};

export type NpcDef = {
  id: string;
  name: string;
  role: string;
  /** null для прохожих без портрета */
  portrait: PortraitName | null;
  look: Look;
  loc: string;
  x: number;
  y: number;
  dir?: Dir;
  behave: "stand" | "wander" | "patrol";
  radius?: number;
  route?: [number, number][];
  /** ночью персонаж уходит в помещение */
  nightHome?: { loc: string; x: number; y: number };
  faction?: FactionId;
  barks: string[];
  greet?: string[];
  /** чем занят персонаж: небольшой эффект рядом с ним */
  work?: "sparks" | "dust" | "smoke" | "motes";
};

export type DNode = {
  say: string | ((s: GameState) => string);
  run?: (api: GameApi) => void;
  opts?: DOpt[];
};
export type DOpt = {
  t: string;
  /** следующий узел; без него разговор заканчивается */
  to?: string;
  if?: (s: GameState) => boolean;
  need?: { stat: StatId; min: number };
  cost?: number;
  run?: (api: GameApi) => void;
};
export type Dialogue = { start: (s: GameState) => string; nodes: Record<string, DNode> };

export type ShopDef = { id: string; name: string; portrait: PortraitName; /** торговец без написанного портрета */ look?: Look; keeper: string; faction: FactionId; stock: string[]; buys: Item["kind"][]; rate: number };

/* ---------- состояние ---------- */
export type HeroLook = { skin: number; hair: number; hairColor: number; face: number; broad: boolean; dye: number };
export type QuestState = { stage: number; n: number; done: boolean };
export type Contract = { kind: "kill" | "collect"; target: string; need: number; got: number; crowns: number; xp: number; score: number };

export type GameState = {
  v: 1;
  id: string;
  name: string;
  raceId: string;
  classId: string;
  look: HeroLook;
  played: number;
  level: number;
  xp: number;
  points: number;
  stats: Stats;
  hp: number;
  en: number;
  crowns: number;
  inv: { id: string; n: number }[];
  equip: Record<Slot, string | null>;
  belt: (string | null)[];
  tune: number;
  quests: Record<string, QuestState>;
  flags: Record<string, number>;
  rep: Record<FactionId, number>;
  contract: Contract | null;
  contracts: number;
  loc: string;
  x: number;
  y: number;
  dir: Dir;
  clock: number;
  weather: string;
  floor: number;
  maxFloor: number;
  seed: number;
  score: number;
  kills: number;
  /** ключ собранного узла или побеждённой группы -> игровое время возвращения */
  spent: Record<string, number>;
  seen: string[];
};

export type GameApi = {
  readonly s: GameState;
  give(id: string, n?: number): void;
  take(id: string, n?: number): boolean;
  has(id: string, n?: number): boolean;
  pay(n: number): void;
  rep(f: FactionId, n: number): void;
  flag(k: string, v?: number): void;
  start(q: string): void;
  stage(q: string, n: number): void;
  finish(q: string): void;
  event(name: string): void;
  score(n: number, why?: string): void;
  xp(n: number): void;
  shop(id: string): void;
  rest(): void;
  heal(): void;
  /** полностью восстановить энергию */
  recharge(): void;
  log(text: string, tone?: LogTone): void;
  tune(): void;
  contract(): void;
  descend(floor: number): void;
};

export type LogTone = "plain" | "good" | "bad" | "gold" | "quest" | "talk";

/* ---------- карты ---------- */
export type Prop = {
  sprite: string;
  x: number;
  y: number;
  /** твёрдая область в пикселях относительно точки опоры */
  solid?: { w: number; h: number };
  use?: string;
  label?: string;
  door?: { to: string; at: string };
  flip?: boolean;
  flat?: boolean;
  glow?: { r: number; color: string; dy: number };
};
export type Node = { key: string; kind: string; x: number; y: number };
export type FoeSpawn = { key: string; x: number; y: number; foes: string[]; level: number; keeper?: boolean };
export type Exit = { x: number; y: number; w: number; h: number; to: string; at: string; label: string };
export type MapData = {
  id: string;
  name: string;
  w: number;
  h: number;
  ground: Uint8Array;
  wall: Uint8Array;
  /** проходимость в клетках по 8 пикселей */
  block: Uint8Array;
  wallTex: number;
  rough: boolean;
  props: Prop[];
  nodes: Node[];
  foes: FoeSpawn[];
  exits: Exit[];
  spots: Record<string, { x: number; y: number; dir: Dir }>;
  areas: { name: string; x: number; y: number; w: number; h: number }[];
  lamps: { x: number; y: number; r: number; color: string }[];
  outdoor: boolean;
  dark: [number, number, number] | null;
  theme: "town" | "waste" | "mine" | "ruins";
  music: string;
  weathers: string[];
};
