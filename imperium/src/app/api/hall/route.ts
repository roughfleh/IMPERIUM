import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { hall } from "@/db/schema";
import { CLASS } from "@/game/data/classes";
import { RACE } from "@/game/data/races";

export const dynamic = "force-dynamic";

let ready: Promise<unknown> | null = null;
/** Таблица создаётся при первом обращении, поэтому летопись работает и в чистой базе. */
const ensure = () =>
  (ready ??= db
    .execute(sql`create table if not exists hall (id text primary key, name varchar(16) not null, race_id varchar(24) not null, class_id varchar(24) not null, level integer not null, floor integer not null, score integer not null, kills integer not null, look jsonb not null, updated_at timestamptz not null default now())`)
    .then(() => db.execute(sql`create index if not exists hall_score_idx on hall (score)`))
    .catch((e) => { ready = null; throw e; }));

const publicCols = { name: hall.name, raceId: hall.raceId, classId: hall.classId, level: hall.level, floor: hall.floor, score: hall.score };

export async function GET(req: Request) {
  try {
    await ensure();
    if (new URL(req.url).searchParams.has("guests")) {
      const guests = await db.select({ ...publicCols, look: hall.look }).from(hall).orderBy(desc(hall.updatedAt)).limit(8);
      return Response.json({ guests });
    }
    const top = await db.select(publicCols).from(hall).orderBy(desc(hall.score)).limit(20);
    return Response.json({ top });
  } catch {
    return Response.json({ error: "Летопись сейчас недоступна." }, { status: 503 });
  }
}

const int = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? Math.floor(v) : null);
const LOOK_KEYS: Record<string, "string" | "number" | "boolean"> = { painter: "string", skin: "string", hair: "string", hairColor: "string", face: "number", broad: "boolean", outfit: "string", dye: "string", headgear: "string", headDye: "string" };

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 2000) return Response.json({ error: "Запись слишком длинная." }, { status: 413 });
    b = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Запись не читается." }, { status: 400 });
  }
  const id = typeof b.id === "string" && /^[\w-]{8,48}$/.test(b.id) ? b.id : null;
  const name = typeof b.name === "string" ? b.name.trim() : "";
  const level = int(b.level, 1, 99), floor = int(b.floor, 0, 500), score = int(b.score, 0, 9_999_999), kills = int(b.kills, 0, 999_999);
  if (!id || !/^[\p{L}\p{N}][\p{L}\p{N} '-]{1,13}$/u.test(name) || typeof b.raceId !== "string" || !RACE[b.raceId] || typeof b.classId !== "string" || !CLASS[b.classId] || level === null || floor === null || score === null || kills === null)
    return Response.json({ error: "Запись заполнена неверно." }, { status: 400 });
  const src = (typeof b.look === "object" && b.look ? b.look : {}) as Record<string, unknown>, look: Record<string, string | number | boolean> = {};
  for (const [k, type] of Object.entries(LOOK_KEYS)) { const v = src[k]; if (typeof v === type && String(v).length <= 16) look[k] = v as string | number | boolean; }
  try {
    await ensure();
    const row = { name, raceId: b.raceId, classId: b.classId, level, floor, score, kills, look, updatedAt: new Date() };
    await db.insert(hall).values({ id, ...row }).onConflictDoUpdate({ target: hall.id, set: row, setWhere: sql`${hall.score} <= ${score}` });
    const [{ place }] = await db.select({ place: sql<number>`count(*)::int + 1` }).from(hall).where(sql`${hall.score} > ${score}`);
    return Response.json({ ok: true, place });
  } catch {
    return Response.json({ error: "Летопись сейчас недоступна." }, { status: 503 });
  }
}
