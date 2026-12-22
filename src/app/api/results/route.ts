import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/auth";
import { computeAwardResults } from "@/lib/scoring";

export async function GET(req: NextRequest) {
  try {
    const config = await prisma.eventConfig.findUnique({ where: { id: 1 } });
    const isAdmin = await isAdminAuthenticated();

    if (!isAdmin && config?.phase !== "REVEAL") {
      return NextResponse.json(
        { error: "颁奖结果尚未揭晓，请耐心等待开奖阶段！" },
        { status: 403 }
      );
    }

    const includeFlagged =
      isAdmin && req.nextUrl.searchParams.get("includeFlagged") === "1";

    const results = await computeAwardResults({ includeFlagged });
    return NextResponse.json({
      phase: config?.phase ?? "NOMINATION",
      ...results,
    });
  } catch (error) {
    console.error("GET /api/results error:", error);
    return NextResponse.json({ error: "计算结果失败" }, { status: 500 });
  }
}
