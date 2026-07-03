import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

import { researchReportsTable } from "./research-reports";

export const researchCommentsTable = pgTable("research_comments", {
  id: uuid("id").primaryKey().defaultRandom(),
  reportId: uuid("report_id")
    .notNull()
    .references(() => researchReportsTable.id, { onDelete: "cascade" }),
  clientId: text("client_id").notNull(),
  authorName: text("author_name").notNull().default("Anonymous"),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertResearchCommentSchema = createInsertSchema(researchCommentsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertResearchComment = z.infer<typeof insertResearchCommentSchema>;
export type ResearchComment = typeof researchCommentsTable.$inferSelect;
