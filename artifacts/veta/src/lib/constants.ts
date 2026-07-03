import { z } from "zod";

export const RESEARCH_TYPES = [
  "Market Analysis",
  "Protocol Review",
  "News",
  "DeFi",
  "L2s",
  "Narrative"
] as const;

export const SCOPES = [
  { id: "web_research", label: "Web research" },
  { id: "agent_deep_research", label: "Deep agent research" },
  { id: "market_data_only", label: "Market data only" }
] as const;

export const composerSchema = z.object({
  query: z.string().min(1, "Query is required"),
  researchType: z.enum(RESEARCH_TYPES),
  scope: z.enum([SCOPES[0].id, SCOPES[1].id, SCOPES[2].id]),
});

export type ComposerValues = z.infer<typeof composerSchema>;
