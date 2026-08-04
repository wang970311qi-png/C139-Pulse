import { and, asc, desc, eq, gt, lt } from "drizzle-orm";
import { getDb } from "../../../db";
import { weeklyReports } from "../../../db/schema";
import { calculateScore, getProgressLabel } from "../../lib/scoring";

type Payload = {
  projectId?: string;
  weekStart?: string;
  reporter?: string;
  cScores?: number[];
  cEvidence?: string[];
  fScores?: number[];
  fEvidence?: string[];
  wScore?: number;
  wEvidence?: string;
  evidenceConfidence?: number;
  coachName?: string;
  coachRole?: string;
  progressNote?: string;
  blocker?: string;
  nextAction?: string;
};

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Payload;
    if (!payload.projectId || !payload.weekStart || !payload.reporter?.trim()) {
      return Response.json({ error: "项目、周次和填报人不能为空" }, { status: 400 });
    }
    if (payload.cScores?.length !== 9 || payload.fScores?.length !== 3) {
      return Response.json({ error: "C139评分项不完整" }, { status: 400 });
    }
    const allScores = [...payload.cScores, ...payload.fScores, payload.wScore ?? 0];
    if (allScores.some((score) => !Number.isInteger(score) || score < 0 || score > 2)) {
      return Response.json({ error: "C139评分值无效" }, { status: 400 });
    }
    const evidenceConfidence = payload.evidenceConfidence;
    if (
      typeof evidenceConfidence !== "number" ||
      !Number.isInteger(evidenceConfidence) ||
      evidenceConfidence < 1 ||
      evidenceConfidence > 5
    ) {
      return Response.json({ error: "证据可信度必须为1至5" }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.weekStart)) {
      return Response.json({ error: "周起始日格式无效" }, { status: 400 });
    }
    if (new Date(`${payload.weekStart}T00:00:00Z`).getUTCDay() !== 1) {
      return Response.json({ error: "周起始日必须选择周一" }, { status: 400 });
    }

    const score = calculateScore({
      cScores: payload.cScores,
      fScores: payload.fScores,
      wScore: payload.wScore ?? 0,
      evidenceConfidence: payload.evidenceConfidence ?? 1,
    });
    const db = getDb();
    const [previous] = await db
      .select()
      .from(weeklyReports)
      .where(
        and(
          eq(weeklyReports.projectId, payload.projectId),
          lt(weeklyReports.weekStart, payload.weekStart),
        ),
      )
      .orderBy(desc(weeklyReports.weekStart))
      .limit(1);

    const momentum = previous ? score.probability - previous.probability : 0;
    const values = {
      id: crypto.randomUUID(),
      projectId: payload.projectId,
      weekStart: payload.weekStart,
      reporter: payload.reporter.trim(),
      cScores: JSON.stringify(payload.cScores),
      cEvidence: JSON.stringify(payload.cEvidence ?? Array(9).fill("")),
      fScores: JSON.stringify(payload.fScores),
      fEvidence: JSON.stringify(payload.fEvidence ?? Array(3).fill("")),
      wScore: payload.wScore ?? 0,
      wEvidence: payload.wEvidence?.trim() ?? "",
      evidenceConfidence: payload.evidenceConfidence ?? 1,
      coachName: payload.coachName?.trim() ?? "",
      coachRole: payload.coachRole?.trim() ?? "",
      progressNote: payload.progressNote?.trim() ?? "",
      blocker: payload.blocker?.trim() ?? "",
      nextAction: payload.nextAction?.trim() ?? "",
      probability: score.probability,
      momentum,
      zone: score.zone,
      progressLabel: getProgressLabel(momentum),
    };

    const [existing] = await db
      .select({ id: weeklyReports.id })
      .from(weeklyReports)
      .where(
        and(
          eq(weeklyReports.projectId, payload.projectId),
          eq(weeklyReports.weekStart, payload.weekStart),
        ),
      )
      .limit(1);

    let savedReport;
    let updated = false;
    if (existing) {
      const [report] = await db
        .update(weeklyReports)
        .set(values)
        .where(eq(weeklyReports.id, existing.id))
        .returning();
      savedReport = report;
      updated = true;
    } else {
      const [report] = await db.insert(weeklyReports).values(values).returning();
      savedReport = report;
    }

    const laterReports = await db
      .select()
      .from(weeklyReports)
      .where(
        and(
          eq(weeklyReports.projectId, payload.projectId),
          gt(weeklyReports.weekStart, payload.weekStart),
        ),
      )
      .orderBy(asc(weeklyReports.weekStart));
    let previousProbability = score.probability;
    for (const laterReport of laterReports) {
      const laterMomentum = laterReport.probability - previousProbability;
      await db
        .update(weeklyReports)
        .set({
          momentum: laterMomentum,
          progressLabel: getProgressLabel(laterMomentum),
        })
        .where(eq(weeklyReports.id, laterReport.id));
      previousProbability = laterReport.probability;
    }

    return Response.json(
      { report: savedReport, updated },
      { status: updated ? 200 : 201 },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "保存周报失败" },
      { status: 500 },
    );
  }
}
