import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/auth";

const configPatchSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  subtitle: z.string().trim().max(200).optional(),
  phase: z.enum(["NOMINATION", "CURATION", "VOTING", "REVEAL"]).optional(),
  nominationDeadline: z.string().trim().max(64).nullable().optional(),
  votingDeadline: z.string().trim().max(64).nullable().optional(),
  announcement: z.string().trim().max(500).nullable().optional(),
  ipSoftLimit: z.number().int().min(1).max(100).optional(),
});

export async function PATCH(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = configPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数错误" },
        { status: 400 }
      );
    }

    const updated = await prisma.eventConfig.upsert({
      where: { id: 1 },
      update: parsed.data,
      create: {
        id: 1,
        ...parsed.data,
      },
    });

    return NextResponse.json({ ok: true, config: updated });
  } catch (error) {
    console.error("PATCH /api/admin/config error:", error);
    return NextResponse.json({ error: "更新配置失败" }, { status: 500 });
  }
}
