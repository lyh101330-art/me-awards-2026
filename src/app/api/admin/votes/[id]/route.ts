import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = (await req.json()) as { isFlagged?: boolean };
    const updated = await prisma.vote.update({
      where: { id },
      data: {
        isFlagged: Boolean(body.isFlagged),
        flagReason: body.isFlagged ? "管理员手动标记异常" : null,
      },
    });
    return NextResponse.json({ ok: true, vote: updated });
  } catch (error) {
    console.error("PATCH /api/admin/votes/[id] error:", error);
    return NextResponse.json({ error: "更新选票状态失败" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    await prisma.vote.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/votes/[id] error:", error);
    return NextResponse.json({ error: "删除选票失败" }, { status: 500 });
  }
}
