import { pgTable, text, timestamp, uuid, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const researchReportsTable = pgTable("research_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  query: text("query").notNull(),
  researchType: text("research_type").notNull(),
  scope: text("scope").notNull(),
  content: text("content").notNull(),
  sources: jsonb("sources").notNull().default([]),
  chartsData: jsonb("charts_data"),
  likeCount: integer("like_count").notNull().default(0),
  viewCount: integer("view_count").notNull().default(0),
  commentCount: integer("comment_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertResearchReportSchema = createInsertSchema(researchReportsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertResearchReport = z.infer<typeof insertResearchReportSchema>;
export type ResearchReport = typeof researchReportsTable.$inferSelect;
