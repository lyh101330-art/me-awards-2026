import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const votes = await prisma.vote.findMany({
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        _count: { select: { items: true } },
      },
    });

    return NextResponse.json({
      votes: votes.map((v) => ({
        id: v.id,
        voterHashShort: v.voterHash.slice(0, 10),
        ipHashShort: v.ipHash.slice(0, 10),
        isFlagged: v.isFlagged,
        flagReason: v.flagReason,
        itemCount: v._count.items,
        createdAt: v.createdAt,
        updatedAt: v.updatedAt,
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/votes error:", error);
    return NextResponse.json({ error: "读取选票失败" }, { status: 500 });
  }
}
