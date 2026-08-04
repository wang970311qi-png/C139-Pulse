import { getDb } from "../../../db";
import { projects } from "../../../db/schema";

type ProjectPayload = {
  name?: string;
  client?: string;
  owner?: string;
  amount?: number;
  stage?: string;
  expectedClose?: string;
};

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as ProjectPayload;
    const name = payload.name?.trim() ?? "";
    const client = payload.client?.trim() ?? "";
    const owner = payload.owner?.trim() ?? "";
    const stage = payload.stage?.trim() ?? "需求确认";
    const amount = Number(payload.amount ?? 0);
    const expectedClose = payload.expectedClose ?? "";

    if (!name || !client || !owner || !expectedClose) {
      return Response.json(
        { error: "项目名称、客户、负责人和预计签约日不能为空" },
        { status: 400 },
      );
    }
    if (!Number.isFinite(amount) || amount < 0 || amount > 100_000_000_000) {
      return Response.json({ error: "项目金额无效" }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expectedClose)) {
      return Response.json({ error: "预计签约日格式无效" }, { status: 400 });
    }

    const db = getDb();
    const [project] = await db
      .insert(projects)
      .values({
        id: crypto.randomUUID(),
        name,
        client,
        owner,
        amount: Math.round(amount),
        stage,
        expectedClose,
      })
      .returning();
    return Response.json({ project }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "新增项目失败" },
      { status: 500 },
    );
  }
}
