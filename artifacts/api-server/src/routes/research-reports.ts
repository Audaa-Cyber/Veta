import { Router, type IRouter } from "express";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db, researchReportsTable } from "@workspace/db";
import {
  ListResearchReportsQueryParams,
  ListResearchReportsResponse,
  CreateResearchReportBody,
  CreateResearchReportResponse,
  ListRecentResearchReportsQueryParams,
  ListRecentResearchReportsResponse,
  GetResearchDashboardSummaryResponse,
  GetResearchReportParams,
  GetResearchReportResponse,
  DeleteResearchReportParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeDates<T extends { createdAt: Date; updatedAt: Date }>(
  report: T,
): Omit<T, "createdAt" | "updatedAt"> & { createdAt: string; updatedAt: string } {
  return {
    ...report,
    createdAt: report.createdAt.toISOString(),
    updatedAt: report.updatedAt.toISOString(),
  };
}

router.get("/research-reports", async (req, res): Promise<void> => {
  const query = ListResearchReportsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { category, search } = query.data;
  const conditions = [];
  if (category) {
    conditions.push(eq(researchReportsTable.researchType, category));
  }
  if (search) {
    conditions.push(
      or(
        ilike(researchReportsTable.title, `%${search}%`),
        ilike(researchReportsTable.query, `%${search}%`),
      ),
    );
  }

  const reports = await db
    .select({
      id: researchReportsTable.id,
      title: researchReportsTable.title,
      query: researchReportsTable.query,
      researchType: researchReportsTable.researchType,
      scope: researchReportsTable.scope,
      createdAt: researchReportsTable.createdAt,
      updatedAt: researchReportsTable.updatedAt,
    })
    .from(researchReportsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(researchReportsTable.createdAt));

  res.json(ListResearchReportsResponse.parse(reports.map(serializeDates)));
});

router.get("/research-reports/recent", async (req, res): Promise<void> => {
  const query = ListRecentResearchReportsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const limit = query.data.limit ?? 5;

  const reports = await db
    .select({
      id: researchReportsTable.id,
      title: researchReportsTable.title,
      query: researchReportsTable.query,
      researchType: researchReportsTable.researchType,
      scope: researchReportsTable.scope,
      createdAt: researchReportsTable.createdAt,
      updatedAt: researchReportsTable.updatedAt,
    })
    .from(researchReportsTable)
    .orderBy(desc(researchReportsTable.createdAt))
    .limit(limit);

  res.json(ListRecentResearchReportsResponse.parse(reports.map(serializeDates)));
});

router.get("/research-reports/summary", async (_req, res): Promise<void> => {
  const [{ totalReports } = { totalReports: 0 }] = await db
    .select({ totalReports: sql<number>`count(*)::int` })
    .from(researchReportsTable);

  const byType = await db
    .select({
      researchType: researchReportsTable.researchType,
      count: sql<number>`count(*)::int`,
    })
    .from(researchReportsTable)
    .groupBy(researchReportsTable.researchType);

  const [latest] = await db
    .select({ createdAt: researchReportsTable.createdAt })
    .from(researchReportsTable)
    .orderBy(desc(researchReportsTable.createdAt))
    .limit(1);

  res.json(
    GetResearchDashboardSummaryResponse.parse({
      totalReports,
      byType,
      lastResearchAt: latest?.createdAt.toISOString() ?? null,
    }),
  );
});

router.get("/research-reports/:id", async (req, res): Promise<void> => {
  const params = GetResearchReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [report] = await db
    .select()
    .from(researchReportsTable)
    .where(eq(researchReportsTable.id, params.data.id));

  if (!report) {
    res.status(404).json({ error: "Research report not found" });
    return;
  }

  res.json(GetResearchReportResponse.parse(serializeDates(report)));
});

router.post("/research-reports", async (req, res): Promise<void> => {
  const parsed = CreateResearchReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [report] = await db
    .insert(researchReportsTable)
    .values({
      title: parsed.data.title,
      query: parsed.data.query,
      researchType: parsed.data.researchType,
      scope: parsed.data.scope,
      content: parsed.data.content,
      sources: parsed.data.sources ?? [],
      chartsData: parsed.data.chartsData ?? null,
    })
    .returning();

  res.status(201).json(CreateResearchReportResponse.parse(serializeDates(report)));
});

router.delete("/research-reports/:id", async (req, res): Promise<void> => {
  const params = DeleteResearchReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [report] = await db
    .delete(researchReportsTable)
    .where(eq(researchReportsTable.id, params.data.id))
    .returning();

  if (!report) {
    res.status(404).json({ error: "Research report not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
