import { index, integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

/** Летопись: лучшие результаты. Из неё же берутся странники, которых другие игроки встречают на площади. */
export const hall = pgTable(
  "hall",
  {
    id: text("id").primaryKey(),
    name: varchar("name", { length: 16 }).notNull(),
    raceId: varchar("race_id", { length: 24 }).notNull(),
    classId: varchar("class_id", { length: 24 }).notNull(),
    level: integer("level").notNull(),
    floor: integer("floor").notNull(),
    score: integer("score").notNull(),
    kills: integer("kills").notNull(),
    look: jsonb("look").$type<Record<string, string | number | boolean>>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("hall_score_idx").on(t.score)],
);
