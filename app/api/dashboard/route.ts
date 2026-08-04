import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { projects, weeklyReports } from "../../../db/schema";

const demoProjects = [
  {
    id: "p-metro",
    name: "智慧轨道综合平台",
    client: "华东轨道集团",
    owner: "陈悦",
    amount: 12800000,
    stage: "方案评审",
    expectedClose: "2026-10-30",
  },
  {
    id: "p-factory",
    name: "智能工厂升级项目",
    client: "远峰制造",
    owner: "周明",
    amount: 6800000,
    stage: "商务谈判",
    expectedClose: "2026-09-18",
  },
  {
    id: "p-energy",
    name: "园区能源管理系统",
    client: "临港产业园",
    owner: "林岚",
    amount: 4200000,
    stage: "需求确认",
    expectedClose: "2026-11-15",
  },
];

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export async function GET() {
  try {
    const db = getDb();
    const existing = await db.select().from(projects).limit(1);
    if (existing.length === 0) {
      await db.insert(projects).values(demoProjects);
    }

    const projectRows = await db.select().from(projects).orderBy(asc(projects.name));
    const reportRows = await db
      .select()
      .from(weeklyReports)
      .orderBy(desc(weeklyReports.weekStart), desc(weeklyReports.createdAt));

    return Response.json({
      projects: projectRows,
      reports: reportRows.map((report) => ({
        ...report,
        cScores: parseJson<number[]>(report.cScores, []),
        cEvidence: parseJson<string[]>(report.cEvidence, []),
        fScores: parseJson<number[]>(report.fScores, []),
        fEvidence: parseJson<string[]>(report.fEvidence, []),
      })),
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "读取项目数据失败" },
      { status: 500 },
    );
  }
}
