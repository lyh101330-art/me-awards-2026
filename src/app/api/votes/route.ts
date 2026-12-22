import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { resolveVoterIdentity, VOTER_COOKIE_NAME } from "@/lib/voter";

const voteSelectionSchema = z.object({
  awardId: z.number().int().positive(),
  nomineeIds: z
    .array(z.number().int().positive())
    .min(1)
    .max(3, "每个奖项最多排序选择 3 个候选"),
});

const submitVoteSchema = z.object({
  deviceId: z.string().max(64).optional(),
  selections: z.array(voteSelectionSchema).min(1, "请至少为 1 个奖项投票"),
});

export async function POST(req: NextRequest) {
  try {
    const config = await prisma.eventConfig.findUnique({ where: { id: 1 } });
    if (!config || config.phase !== "VOTING") {
      return NextResponse.json(
        { error: "当前不在正式投票阶段，无法提交选票" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = submitVoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数格式错误" },
        { status: 400 }
      );
    }

    const { deviceId, selections } = parsed.data;

    // Validate unique awards & unique nominees per award, and verify nominee belongs to award
    const allNominees = await prisma.nominee.findMany({
      select: { id: true, awardId: true },
    });
    const nomineeAwardMap = new Map<number, number>();
    for (const n of allNominees) {
      nomineeAwardMap.set(n.id, n.awardId);
    }

    const seenAwards = new Set<number>();
    const voteItemsToCreate: Array<{
      awardId: number;
      nomineeId: number;
      rank: number;
      points: number;
    }> = [];

    for (const sel of selections) {
      if (seenAwards.has(sel.awardId)) {
        return NextResponse.json({ error: "重复的奖项提交" }, { status: 400 });
      }
      seenAwards.add(sel.awardId);

      const seenNominees = new Set<number>();
      sel.nomineeIds.forEach((nomineeId, idx) => {
        if (seenNominees.has(nomineeId)) {
          throw new Error("同一奖项不能重复选择同一个候选作品");
        }
        if (nomineeAwardMap.get(nomineeId) !== sel.awardId) {
          throw new Error("候选作品与奖项不匹配");
        }
        seenNominees.add(nomineeId);
        const rank = idx + 1; // 1, 2, 3
        const points = 4 - rank; // 3, 2, 1
        voteItemsToCreate.push({
          awardId: sel.awardId,
          nomineeId,
          rank,
          points,
        });
      });
    }

    const voter = await resolveVoterIdentity(deviceId);
    const ipSoftLimit = config.ipSoftLimit ?? 5;

    const existing = await prisma.vote.findUnique({
      where: { voterHash: voter.voterHash },
    });

    const sameIpCount = await prisma.vote.count({
      where: {
        ipHash: voter.ipHash,
        ...(existing ? { NOT: { id: existing.id } } : {}),
      },
    });

    const isFlagged = sameIpCount >= ipSoftLimit;
    const flagReason = isFlagged
      ? `同 IP 选票数超过阈值 (${sameIpCount + 1} > ${ipSoftLimit})`
      : null;

    const vote = await prisma.$transaction(async (tx) => {
      if (existing) {
        await tx.voteItem.deleteMany({ where: { voteId: existing.id } });
        return tx.vote.update({
          where: { id: existing.id },
          data: {
            ipHash: voter.ipHash,
            uaHash: voter.uaHash,
            isFlagged: existing.isFlagged || isFlagged,
            flagReason: existing.flagReason || flagReason,
            items: { create: voteItemsToCreate },
          },
          include: { items: true },
        });
      }

      return tx.vote.create({
        data: {
          voterHash: voter.voterHash,
          ipHash: voter.ipHash,
          uaHash: voter.uaHash,
          isFlagged,
          flagReason,
          items: { create: voteItemsToCreate },
        },
        include: { items: true },
      });
    });

    const res = NextResponse.json({
      ok: true,
      voteId: vote.id,
      awardCount: selections.length,
    });

    res.cookies.set(VOTER_COOKIE_NAME, voter.signedCookieValue, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 90,
    });

    return res;
  } catch (error) {
    const msg = error instanceof Error ? error.message : "提交选票失败";
    console.error("POST /api/votes error:", error);
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
