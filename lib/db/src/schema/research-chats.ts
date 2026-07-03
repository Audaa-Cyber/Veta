import { pgTable, text, timestamp, uuid, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const researchChatsTable = pgTable("research_chats", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: text("client_id").notNull(),
  title: text("title").notNull(),
  query: text("query").notNull(),
  researchType: text("research_type").notNull(),
  scope: text("scope").notNull(),
  content: text("content").notNull(),
  sources: jsonb("sources").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertResearchChatSchema = createInsertSchema(researchChatsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertResearchChat = z.infer<typeof insertResearchChatSchema>;
export type ResearchChat = typeof researchChatsTable.$inferSelect;
