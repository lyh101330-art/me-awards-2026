import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const AWARDS = [
  // 一、综合主奖 (3)
  {
    slug: "anime-of-the-year",
    name: "年度最佳动画",
    englishName: "Anime of the Year",
    description: "含金量最高的终极大奖，表彰 2026 年综合表现最为卓越的日本动画作品。",
    category: "main",
    theme: "gold",
    nomineeType: "anime",
    sortOrder: 1,
  },
  {
    slug: "best-sequel",
    name: "年度最佳续作",
    englishName: "Best Continuing / Sequel",
    description: "致敬那些不负期待、甚至更上一层楼的续篇与新季度作品。",
    category: "main",
    theme: "gold",
    nomineeType: "anime",
    sortOrder: 2,
  },
  {
    slug: "best-original",
    name: "年度最佳原创动画",
    englishName: "Best Original Anime",
    description: "无原作依托、凭借原创世界观与剧本脱颖而出的诚意之作。",
    category: "main",
    theme: "gold",
    nomineeType: "anime",
    sortOrder: 3,
  },

  // 二、制作与视听类 (6)
  {
    slug: "best-direction",
    name: "最佳演出",
    englishName: "Best Direction & Storyboarding",
    description: "分镜调度、镜头语言、节奏把控与情绪渲染达到顶尖水准的作品。",
    category: "craft",
    theme: "gold",
    nomineeType: "anime",
    sortOrder: 4,
  },
  {
    slug: "best-adaptation",
    name: "最佳改编",
    englishName: "Best Adaptation",
    description: "对漫画、轻小说或游戏原作进行精准提炼甚至锦上添花的动画化改编。",
    category: "craft",
    theme: "gold",
    nomineeType: "anime",
    sortOrder: 5,
  },
  {
    slug: "best-animation",
    name: "最佳作画",
    englishName: "Best Animation",
    description: "打戏丝滑、演技作画细腻、名场面拉满的视觉盛宴担当。",
    category: "craft",
    theme: "gold",
    nomineeType: "anime",
    sortOrder: 6,
  },
  {
    slug: "best-art",
    name: "最佳美术",
    englishName: "Best Art Direction",
    description: "画风独特、背景美术与色彩摄影氛围感拉满的艺术表达。",
    category: "craft",
    theme: "gold",
    nomineeType: "anime",
    sortOrder: 7,
  },
  {
    slug: "best-op",
    name: "年度最佳 OP",
    englishName: "Best Opening Sequence",
    description: "旋律洗脑、画面信息量爆炸、每一集都舍不得跳过的片头曲。",
    category: "craft",
    theme: "gold",
    nomineeType: "song",
    sortOrder: 8,
  },
  {
    slug: "best-ed",
    name: "年度最佳 ED",
    englishName: "Best Ending Sequence",
    description: "余韵悠长、完美承接正片情绪的年度神级片尾曲。",
    category: "craft",
    theme: "gold",
    nomineeType: "song",
    sortOrder: 9,
  },

  // 三、类型与单集类 (5)
  {
    slug: "best-action",
    name: "最佳动作",
    englishName: "Best Action",
    description: "热血沸腾、战斗编排与张力拉满的动作番代表。",
    category: "genre",
    theme: "gold",
    nomineeType: "anime",
    sortOrder: 10,
  },
  {
    slug: "best-romance",
    name: "最佳恋爱",
    englishName: "Best Romance",
    description: "令人心动、酸甜拉扯或双向奔赴的年度恋爱动画。",
    category: "genre",
    theme: "gold",
    nomineeType: "anime",
    sortOrder: 11,
  },
  {
    slug: "best-slice-of-life",
    name: "最佳日常",
    englishName: "Best Slice of Life",
    description: "治愈人心、陪伴每周放松时光的最佳日常系作品。",
    category: "genre",
    theme: "gold",
    nomineeType: "anime",
    sortOrder: 12,
  },
  {
    slug: "best-comedy",
    name: "最佳喜剧",
    englishName: "Best Comedy",
    description: "密集输出笑点、让人笑出腹肌的年度快乐源泉。",
    category: "genre",
    theme: "gold",
    nomineeType: "anime",
    sortOrder: 13,
  },
  {
    slug: "best-episode",
    name: "年度最佳单集",
    englishName: "Best Single Episode",
    description: "一集封神！在 2026 年留下最深刻震撼记忆的单集神回。",
    category: "genre",
    theme: "gold",
    nomineeType: "episode",
    sortOrder: 14,
  },

  // 四、金酸梅特别单元 (2)
  {
    slug: "starfield-award",
    name: "年度“星空”奖",
    englishName: "The Starfield Award · Best Hype Scam",
    description: "最佳“诈骗”奖：开播前画饼吹上天、PV 封神或原作极佳，结果正片落差巨大的年度大雷。",
    category: "razzie",
    theme: "razzie",
    nomineeType: "anime",
    sortOrder: 15,
  },
  {
    slug: "worst-ending",
    name: "年度烂尾之王",
    englishName: "Worst Ending / Biggest Fall-Off",
    description: "高开低走典范：前期让人满怀期待，后期剧情暴走或大结局把观众直接创飞。",
    category: "razzie",
    theme: "razzie",
    nomineeType: "anime",
    sortOrder: 16,
  },
];

async function main() {
  await prisma.eventConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      title: "2026 年度日漫颁奖典礼",
      subtitle: "ANIME AWARDS 2026 · 致敬年度神作，清算年度大雷",
      phase: "NOMINATION",
      nominationDeadline: "2026-12-31 23:59",
      votingDeadline: "2027-01-15 23:59",
      announcement: "提名阶段已开启！每个奖项可提名 1 部你心中的 2026 年度代表作品，没看过的分类可直接跳过。",
      ipSoftLimit: 5,
    },
  });

  for (const award of AWARDS) {
    await prisma.award.upsert({
      where: { slug: award.slug },
      update: {
        name: award.name,
        englishName: award.englishName,
        description: award.description,
        category: award.category,
        theme: award.theme,
        nomineeType: award.nomineeType,
        sortOrder: award.sortOrder,
      },
      create: award,
    });
  }

  console.log(`Seeded EventConfig and ${AWARDS.length} awards.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
