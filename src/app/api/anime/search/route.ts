import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface BgmSubject {
  id: number;
  name: string;
  name_cn?: string;
  date?: string;
  summary?: string;
  images?: {
    large?: string;
    common?: string;
    medium?: string;
    small?: string;
  };
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const only2026 = req.nextUrl.searchParams.get("only2026") !== "0";

  if (!q) {
    const recent = await prisma.animeCatalog.findMany({
      take: 12,
      orderBy: { id: "desc" },
    });
    return NextResponse.json({ source: "local", items: recent });
  }

  // 1. Try Bangumi API v0 search first
  try {
    const filter: Record<string, unknown> = { type: [2] };
    if (only2026) {
      filter.air_date = [">=2026-01-01", "<=2026-12-31"];
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const bgmRes = await fetch("https://api.bgm.tv/v0/search/subjects?limit=10", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "anime-awards-2026/1.0 (https://github.com/anime-awards-2026)",
      },
      body: JSON.stringify({
        keyword: q,
        sort: "match",
        filter,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (bgmRes.ok) {
      const json = (await bgmRes.json()) as { data?: BgmSubject[] };
      const list = json.data ?? [];

      const items = await Promise.all(
        list.map(async (s) => {
          const titleCn = (s.name_cn || s.name || "").trim();
          const titleJp = s.name || null;
          const coverUrl =
            s.images?.common || s.images?.medium || s.images?.large || null;
          const airDate = s.date || null;
          const summary = s.summary ? s.summary.slice(0, 240) : null;

          // Cache into local SQLite AnimeCatalog
          try {
            const saved = await prisma.animeCatalog.upsert({
              where: { bgmId: s.id },
              update: {
                titleCn,
                titleJp,
                coverUrl,
                airDate,
              },
              create: {
                bgmId: s.id,
                titleCn,
                titleJp,
                coverUrl,
                airDate,
                summary,
              },
            });
            return saved;
          } catch {
            return {
              id: null,
              bgmId: s.id,
              titleCn,
              titleJp,
              coverUrl,
              airDate,
              summary,
            };
          }
        })
      );

      return NextResponse.json({ source: "bangumi", items });
    }
  } catch (err) {
    console.warn("Bangumi API fallback to local catalog:", err);
  }

  // 2. Graceful fallback to local PostgreSQL catalog
  const localItems = await prisma.animeCatalog.findMany({
    where: {
      OR: [
        { titleCn: { contains: q, mode: "insensitive" } },
        { titleJp: { contains: q, mode: "insensitive" } },
      ],
    },
    take: 10,
    orderBy: { id: "desc" },
  });

  return NextResponse.json({ source: "local_fallback", items: localItems });
}
