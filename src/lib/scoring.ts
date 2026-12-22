import { prisma } from "./prisma";

export interface RankedNomineeResult {
  nomineeId: number;
  title: string;
  subDetail: string | null;
  coverUrl: string | null;
  mediaUrl: string | null;
  tagline: string | null;
  totalPoints: number;
  firstPlaceCount: number;
  secondPlaceCount: number;
  thirdPlaceCount: number;
  totalVotes: number;
  rank: number;
}

export interface AwardResultSummary {
  awardId: number;
  slug: string;
  name: string;
  englishName: string | null;
  description: string;
  category: string;
  theme: string;
  nomineeType: string;
  sortOrder: number;
  totalBallotsForAward: number;
  standings: RankedNomineeResult[];
}

export async function computeAwardResults(options?: {
  includeFlagged?: boolean;
}): Promise<{
  totalValidVoters: number;
  totalFlaggedVoters: number;
  awards: AwardResultSummary[];
}> {
  const includeFlagged = options?.includeFlagged ?? false;

  const [awards, votes] = await Promise.all([
    prisma.award.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        nominees: {
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        },
      },
    }),
    prisma.vote.findMany({
      include: {
        items: true,
      },
    }),
  ]);

  let totalValidVoters = 0;
  let totalFlaggedVoters = 0;

  const activeVotes = votes.filter((v) => {
    if (v.isFlagged) {
      totalFlaggedVoters += 1;
      return includeFlagged;
    }
    totalValidVoters += 1;
    return true;
  });

  const statsMap = new Map<
    number,
    {
      totalPoints: number;
      firstPlaceCount: number;
      secondPlaceCount: number;
      thirdPlaceCount: number;
      totalVotes: number;
    }
  >();

  const awardVoterSets = new Map<number, Set<string>>();

  for (const vote of activeVotes) {
    for (const item of vote.items) {
      const current = statsMap.get(item.nomineeId) ?? {
        totalPoints: 0,
        firstPlaceCount: 0,
        secondPlaceCount: 0,
        thirdPlaceCount: 0,
        totalVotes: 0,
      };
      current.totalPoints += item.points;
      if (item.rank === 1) current.firstPlaceCount += 1;
      if (item.rank === 2) current.secondPlaceCount += 1;
      if (item.rank === 3) current.thirdPlaceCount += 1;
      current.totalVotes += 1;
      statsMap.set(item.nomineeId, current);

      let voterSet = awardVoterSets.get(item.awardId);
      if (!voterSet) {
        voterSet = new Set<string>();
        awardVoterSets.set(item.awardId, voterSet);
      }
      voterSet.add(vote.id);
    }
  }

  const summaries: AwardResultSummary[] = awards.map((award) => {
    const standings = award.nominees
      .map((nom) => {
        const st = statsMap.get(nom.id) ?? {
          totalPoints: 0,
          firstPlaceCount: 0,
          secondPlaceCount: 0,
          thirdPlaceCount: 0,
          totalVotes: 0,
        };
        return {
          nomineeId: nom.id,
          title: nom.title,
          subDetail: nom.subDetail,
          coverUrl: nom.coverUrl,
          mediaUrl: nom.mediaUrl,
          tagline: nom.tagline,
          ...st,
          rank: 0,
        };
      })
      .sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        if (b.firstPlaceCount !== a.firstPlaceCount)
          return b.firstPlaceCount - a.firstPlaceCount;
        if (b.secondPlaceCount !== a.secondPlaceCount)
          return b.secondPlaceCount - a.secondPlaceCount;
        if (b.thirdPlaceCount !== a.thirdPlaceCount)
          return b.thirdPlaceCount - a.thirdPlaceCount;
        return a.nomineeId - b.nomineeId;
      })
      .map((item, idx) => ({
        ...item,
        rank: idx + 1,
      }));

    return {
      awardId: award.id,
      slug: award.slug,
      name: award.name,
      englishName: award.englishName,
      description: award.description,
      category: award.category,
      theme: award.theme,
      nomineeType: award.nomineeType,
      sortOrder: award.sortOrder,
      totalBallotsForAward: awardVoterSets.get(award.id)?.size ?? 0,
      standings,
    };
  });

  return {
    totalValidVoters,
    totalFlaggedVoters,
    awards: summaries,
  };
}
