export type EventPhase = "NOMINATION" | "CURATION" | "VOTING" | "REVEAL";

export interface EventConfigDTO {
  id: number;
  title: string;
  subtitle: string;
  phase: EventPhase;
  nominationDeadline: string | null;
  votingDeadline: string | null;
  announcement: string | null;
  ipSoftLimit: number;
}

export interface NomineeDTO {
  id: number;
  awardId: number;
  animeId: number | null;
  bgmId: number | null;
  title: string;
  subDetail: string | null;
  coverUrl: string | null;
  mediaUrl: string | null;
  tagline: string | null;
  sortOrder: number;
}

export interface AwardDTO {
  id: number;
  slug: string;
  name: string;
  englishName: string | null;
  description: string;
  category: "main" | "craft" | "genre" | "razzie" | string;
  theme: "gold" | "razzie" | string;
  nomineeType: "anime" | "song" | "episode" | string;
  sortOrder: number;
  nominees: NomineeDTO[];
}

export interface NominationItemDTO {
  awardId: number;
  animeId?: number | null;
  bgmId?: number | null;
  title: string;
  subDetail?: string | null;
  coverUrl?: string | null;
  reason?: string | null;
}

export interface VoteItemDTO {
  awardId: number;
  nomineeId: number;
  rank: number;
  points: number;
}

export interface EventPayload {
  config: EventConfigDTO;
  stats: {
    nominationSubmissions: number;
    voteBallots: number;
  };
  awards: AwardDTO[];
  myNomination: {
    id: string;
    submittedAt: string;
    items: NominationItemDTO[];
  } | null;
  myVote: {
    id: string;
    submittedAt: string;
    items: VoteItemDTO[];
  } | null;
}

export interface AnimeSearchItem {
  id?: number | null;
  bgmId?: number | null;
  titleCn: string;
  titleJp?: string | null;
  coverUrl?: string | null;
  airDate?: string | null;
}

export const CATEGORY_LABELS: Record<
  string,
  { title: string; badge: string; desc: string }
> = {
  main: {
    title: "综合主奖",
    badge: "MAIN AWARDS",
    desc: "年度含金量最高的核心大奖",
  },
  craft: {
    title: "制作与视听",
    badge: "CRAFT & AUDIO",
    desc: "致敬顶尖的演出、作画、美术与音乐",
  },
  genre: {
    title: "类型与单集",
    badge: "GENRE & EPISODE",
    desc: "细分题材王者与一集封神名场面",
  },
  razzie: {
    title: "金酸梅特别单元",
    badge: "GOLDEN RASPBERRY",
    desc: "年度防雷指南 · 诚实吐槽翻车之作",
  },
};
