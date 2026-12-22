import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/auth";

const createNomineeSchema = z.object({
  awardId: z.number().int().positive(),
  animeId: z.number().int().positive().nullable().optional(),
  bgmId: z.number().int().positive().nullable().optional(),
  title: z.string().trim().min(1, "作品名称不能为空").max(120),
  subDetail: z.string().trim().max(120).nullable().optional(),
  coverUrl: z.string().trim().max(500).nullable().optional(),
  mediaUrl: z.string().trim().max(500).nullable().optional(),
  tagline: z.string().trim().max(300).nullable().optional(),
  sortOrder: z.number().int().optional(),
});

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createNomineeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数错误" },
        { status: 400 }
      );
    }

    const nominee = await prisma.nominee.create({
      data: {
        awardId: parsed.data.awardId,
        animeId: parsed.data.animeId ?? null,
        bgmId: parsed.data.bgmId ?? null,
        title: parsed.data.title,
        subDetail: parsed.data.subDetail || null,
        coverUrl: parsed.data.coverUrl || null,
        mediaUrl: parsed.data.mediaUrl || null,
        tagline: parsed.data.tagline || null,
        sortOrder: parsed.data.sortOrder ?? 0,
      },
    });

    return NextResponse.json({ ok: true, nominee });
  } catch (error) {
    console.error("POST /api/admin/nominees error:", error);
    return NextResponse.json({ error: "添加入围候选失败" }, { status: 500 });
  }
}
