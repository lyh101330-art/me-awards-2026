import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/auth";

const updateNomineeSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  subDetail: z.string().trim().max(120).nullable().optional(),
  coverUrl: z.string().trim().max(500).nullable().optional(),
  mediaUrl: z.string().trim().max(500).nullable().optional(),
  tagline: z.string().trim().max(300).nullable().optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const { id } = await context.params;
  const nomineeId = Number(id);
  if (!Number.isInteger(nomineeId) || nomineeId <= 0) {
    return NextResponse.json({ error: "无效的候选 ID" }, { status: 400 });
  }

  try {
    const body = await req.json();
    const parsed = updateNomineeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "参数错误" }, { status: 400 });
    }

    const updated = await prisma.nominee.update({
      where: { id: nomineeId },
      data: parsed.data,
    });
    return NextResponse.json({ ok: true, nominee: updated });
  } catch (error) {
    console.error("PATCH /api/admin/nominees/[id] error:", error);
    return NextResponse.json({ error: "更新失败" }, { status: 500 });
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
  const nomineeId = Number(id);
  if (!Number.isInteger(nomineeId) || nomineeId <= 0) {
    return NextResponse.json({ error: "无效的候选 ID" }, { status: 400 });
  }

  try {
    await prisma.nominee.delete({ where: { id: nomineeId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/nominees/[id] error:", error);
    return NextResponse.json({ error: "删除失败" }, { status: 500 });
  }
}
