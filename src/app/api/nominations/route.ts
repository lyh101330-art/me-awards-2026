import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { resolveVoterIdentity, VOTER_COOKIE_NAME } from "@/lib/voter";

const nominationItemSchema = z.object({
  awardId: z.number().int().positive(),
  animeId: z.number().int().positive().nullable().optional(),
  bgmId: z.number().int().positive().nullable().optional(),
  title: z.string().trim().min(1, "作品名称不能为空").max(120),
  subDetail: z.string().trim().max(120).nullable().optional(),
  coverUrl: z.string().trim().max(500).nullable().optional(),
  reason: z.string().trim().max(300).nullable().optional(),
});

const submitNominationSchema = z.object({
  deviceId: z.string().max(64).optional(),
  items: z.array(nominationItemSchema).min(1, "请至少提名 1 个奖项"),
});

export async function POST(req: NextRequest) {
  try {
    const config = await prisma.eventConfig.findUnique({ where: { id: 1 } });
    if (config && config.phase !== "NOMINATION") {
      return NextResponse.json(
        { error: "当前不在提名阶段，无法提交提名" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = submitNominationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数格式错误" },
        { status: 400 }
      );
    }

    const { deviceId, items } = parsed.data;

    // Ensure 1 nomination per award
    const seenAwardIds = new Set<number>();
    for (const item of items) {
      if (seenAwardIds.has(item.awardId)) {
        return NextResponse.json(
          { error: "每个奖项仅限提名 1 个作品" },
          { status: 400 }
        );
      }
      seenAwardIds.add(item.awardId);
    }

    const voter = await resolveVoterIdentity(deviceId);
    const ipSoftLimit = config?.ipSoftLimit ?? 5;

    const existing = await prisma.nominationSubmission.findUnique({
      where: { voterHash: voter.voterHash },
    });

    const sameIpCount = await prisma.nominationSubmission.count({
      where: {
        ipHash: voter.ipHash,
        ...(existing ? { NOT: { id: existing.id } } : {}),
      },
    });

    const isFlagged = sameIpCount >= ipSoftLimit;
    const flagReason = isFlagged
      ? `同 IP 提名提交数超过阈值 (${sameIpCount + 1} > ${ipSoftLimit})`
      : null;

    const submission = await prisma.$transaction(async (tx) => {
      if (existing) {
        await tx.nomination.deleteMany({
          where: { submissionId: existing.id },
        });
        return tx.nominationSubmission.update({
          where: { id: existing.id },
          data: {
            ipHash: voter.ipHash,
            uaHash: voter.uaHash,
            isFlagged: existing.isFlagged || isFlagged,
            flagReason: existing.flagReason || flagReason,
            items: {
              create: items.map((i) => ({
                awardId: i.awardId,
                animeId: i.animeId ?? null,
                bgmId: i.bgmId ?? null,
                title: i.title,
                subDetail: i.subDetail || null,
                coverUrl: i.coverUrl || null,
                reason: i.reason || null,
              })),
            },
          },
          include: { items: true },
        });
      }

      return tx.nominationSubmission.create({
        data: {
          voterHash: voter.voterHash,
          ipHash: voter.ipHash,
          uaHash: voter.uaHash,
          isFlagged,
          flagReason,
          items: {
            create: items.map((i) => ({
              awardId: i.awardId,
              animeId: i.animeId ?? null,
              bgmId: i.bgmId ?? null,
              title: i.title,
              subDetail: i.subDetail || null,
              coverUrl: i.coverUrl || null,
              reason: i.reason || null,
            })),
          },
        },
        include: { items: true },
      });
    });

    const res = NextResponse.json({
      ok: true,
      submissionId: submission.id,
      count: submission.items.length,
    });

    res.cookies.set(VOTER_COOKIE_NAME, voter.signedCookieValue, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 90,
    });

    return res;
  } catch (error) {
    console.error("POST /api/nominations error:", error);
    return NextResponse.json({ error: "提交提名失败，请稍后重试" }, { status: 500 });
  }
}
