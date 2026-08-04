import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  client: text("client").notNull(),
  owner: text("owner").notNull(),
  amount: integer("amount").notNull().default(0),
  stage: text("stage").notNull().default("需求确认"),
  expectedClose: text("expected_close").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const weeklyReports = sqliteTable(
  "weekly_reports",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    weekStart: text("week_start").notNull(),
    reporter: text("reporter").notNull(),
    cScores: text("c_scores").notNull(),
    cEvidence: text("c_evidence").notNull(),
    fScores: text("f_scores").notNull(),
    fEvidence: text("f_evidence").notNull(),
    wScore: integer("w_score").notNull(),
    wEvidence: text("w_evidence").notNull(),
    evidenceConfidence: integer("evidence_confidence").notNull(),
    coachName: text("coach_name").notNull().default(""),
    coachRole: text("coach_role").notNull().default(""),
    progressNote: text("progress_note").notNull().default(""),
    blocker: text("blocker").notNull().default(""),
    nextAction: text("next_action").notNull().default(""),
    probability: integer("probability").notNull(),
    momentum: integer("momentum").notNull().default(0),
    zone: text("zone").notNull(),
    progressLabel: text("progress_label").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("idx_weekly_reports_project_week").on(
      table.projectId,
      table.weekStart,
    ),
  ],
);
