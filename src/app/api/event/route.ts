import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveVoterIdentity } from "@/lib/voter";

export async function GET(req: NextRequest) {
  try {
    const deviceId = req.nextUrl.searchParams.get("deviceId") || undefined;
    const voter = await resolveVoterIdentity(deviceId);

    const [config, awards, myNomination, myVote, nominationCount, voteCount] =
      await Promise.all([
        prisma.eventConfig.findUnique({ where: { id: 1 } }),
        prisma.award.findMany({
          orderBy: { sortOrder: "asc" },
          include: {
            nominees: {
              orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
            },
          },
        }),
        prisma.nominationSubmission.findUnique({
          where: { voterHash: voter.voterHash },
          include: { items: true },
        }),
        prisma.vote.findUnique({
          where: { voterHash: voter.voterHash },
          include: { items: { orderBy: { rank: "asc" } } },
        }),
        prisma.nominationSubmission.count({ where: { isFlagged: false } }),
        prisma.vote.count({ where: { isFlagged: false } }),
      ]);

    const safeConfig = config ?? {
      id: 1,
      title: "2026 年度日漫颁奖典礼",
      subtitle: "ANIME AWARDS 2026 · 致敬年度神作，清算年度大雷",
      phase: "NOMINATION",
      nominationDeadline: "2026-12-31 23:59",
      votingDeadline: "2027-01-15 23:59",
      announcement: null,
      ipSoftLimit: 5,
    };

    return NextResponse.json({
      config: safeConfig,
      stats: {
        nominationSubmissions: nominationCount,
        voteBallots: voteCount,
      },
      awards,
      myNomination: myNomination
        ? {
            id: myNomination.id,
            submittedAt: myNomination.updatedAt,
            items: myNomination.items,
          }
        : null,
      myVote: myVote
        ? {
            id: myVote.id,
            submittedAt: myVote.updatedAt,
            items: myVote.items,
          }
        : null,
    });
  } catch (error) {
    console.error("GET /api/event error:", error);
    return NextResponse.json(
      { error: "加载活动信息失败" },
      { status: 500 }
    );
  }
}
