import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const [awards, nominations, totalSubmissions, flaggedSubmissions] =
      await Promise.all([
        prisma.award.findMany({
          orderBy: { sortOrder: "asc" },
          include: {
            nominees: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
          },
        }),
        prisma.nomination.findMany({
          include: {
            submission: {
              select: { isFlagged: true, createdAt: true },
            },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.nominationSubmission.count(),
        prisma.nominationSubmission.count({ where: { isFlagged: true } }),
      ]);

    // Group nominations per award by normalized (bgmId or title + subDetail)
    const groupedByAward = new Map<
      number,
      Map<
        string,
        {
          key: string;
          awardId: number;
          animeId: number | null;
          bgmId: number | null;
          title: string;
          subDetail: string | null;
          coverUrl: string | null;
          count: number;
          flaggedCount: number;
          reasons: string[];
        }
      >
    >();

    for (const nom of nominations) {
      let awardMap = groupedByAward.get(nom.awardId);
      if (!awardMap) {
        awardMap = new Map();
        groupedByAward.set(nom.awardId, awardMap);
      }

      const normTitle = nom.title.trim().toLowerCase();
      const normSub = (nom.subDetail || "").trim().toLowerCase();
      const key = nom.bgmId
        ? `bgm:${nom.bgmId}|${normSub}`
        : `txt:${normTitle}|${normSub}`;

      const existing = awardMap.get(key);
      if (existing) {
        if (nom.submission.isFlagged) {
          existing.flaggedCount += 1;
        } else {
          existing.count += 1;
        }
        if (!existing.coverUrl && nom.coverUrl) {
          existing.coverUrl = nom.coverUrl;
        }
        if (nom.reason && existing.reasons.length < 8) {
          existing.reasons.push(nom.reason);
        }
      } else {
        awardMap.set(key, {
          key,
          awardId: nom.awardId,
          animeId: nom.animeId,
          bgmId: nom.bgmId,
          title: nom.title,
          subDetail: nom.subDetail,
          coverUrl: nom.coverUrl,
          count: nom.submission.isFlagged ? 0 : 1,
          flaggedCount: nom.submission.isFlagged ? 1 : 0,
          reasons: nom.reason ? [nom.reason] : [],
        });
      }
    }

    const result = awards.map((award) => {
      const map = groupedByAward.get(award.id);
      const aggregated = map
        ? Array.from(map.values()).sort((a, b) => b.count - a.count)
        : [];
      return {
        award,
        aggregated,
      };
    });

    return NextResponse.json({
      totalSubmissions,
      flaggedSubmissions,
      awards: result,
    });
  } catch (error) {
    console.error("GET /api/admin/nominations error:", error);
    return NextResponse.json({ error: "读取提名数据失败" }, { status: 500 });
  }
}
