import { pgTable, text, timestamp, uuid, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

import { researchReportsTable } from "./research-reports";

export const researchLikesTable = pgTable(
  "research_likes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => researchReportsTable.id, { onDelete: "cascade" }),
    clientId: text("client_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique().on(table.reportId, table.clientId)],
);

export const insertResearchLikeSchema = createInsertSchema(researchLikesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertResearchLike = z.infer<typeof insertResearchLikeSchema>;
export type ResearchLike = typeof researchLikesTable.$inferSelect;
