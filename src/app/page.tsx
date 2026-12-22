"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Trophy,
  Clock,
  ShieldCheck,
  Loader2,
  Megaphone,
  Users,
  Calendar,
  Flame,
} from "lucide-react";
import type { EventPayload, EventPhase } from "@/types/awards";
import { getOrCreateDeviceId } from "@/lib/device";
import { NominationBoard } from "@/components/NominationBoard";
import { VotingBoard } from "@/components/VotingBoard";
import { RevealBoard } from "@/components/RevealBoard";

const PHASES: Array<{
  key: EventPhase;
  step: string;
  label: string;
  desc: string;
}> = [
  { key: "NOMINATION", step: "01", label: "公开提名", desc: "每项限提 1 部" },
  { key: "CURATION", step: "02", label: "整理入围", desc: "汇总审核名单" },
  { key: "VOTING", step: "03", label: "排序投票", desc: "Top 3 加权计分" },
  { key: "REVEAL", step: "04", label: "盛典开奖", desc: "揭晓年度桂冠" },
];

const PHASE_LIVE_TEXT: Record<EventPhase, string> = {
  NOMINATION: "第一阶段 · 公开提名进行中",
  CURATION: "第二阶段 · 正在整理正式入围名单",
  VOTING: "第三阶段 · Top 3 排序投票进行中",
  REVEAL: "盛典揭晓 · 2026 年度获奖名单已公布",
};

export default function HomePage() {
  const [data, setData] = useState<EventPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvent = useCallback(async () => {
    try {
      const deviceId = getOrCreateDeviceId();
      const res = await fetch(
        `/api/event?deviceId=${encodeURIComponent(deviceId)}`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("加载活动失败");
      const json = (await res.json()) as EventPayload;
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const currentPhaseIndex = data
    ? PHASES.findIndex((p) => p.key === data.config.phase)
    : 0;

  return (
    <div className="gala-stage film-grain relative min-h-screen overflow-x-clip">
      {/* Top Floating Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#06060a]/75 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="group flex items-center gap-3">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 via-amber-500 to-yellow-700 text-zinc-950 shadow-lg shadow-amber-500/25 ring-1 ring-amber-200/40 transition group-hover:scale-105">
              <Trophy className="h-4 w-4 stroke-[2.5]" />
            </div>
            <div className="leading-tight">
              <div className="font-display text-xs font-bold tracking-[0.22em] text-amber-200/95">
                ANIME AWARDS
              </div>
              <div className="text-[11px] text-zinc-500">2026 年度日漫大赏</div>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-xs">
            {data && (
              <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 text-zinc-300 sm:inline-flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
                <Users className="h-3.5 w-3.5 text-amber-400/90" />
                <span>
                  {data.config.phase === "NOMINATION" ||
                  data.config.phase === "CURATION"
                    ? `${data.stats.nominationSubmissions} 位漫迷已提名`
                    : `${data.stats.voteBallots} 份有效选票`}
                </span>
              </div>
            )}
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 text-zinc-300 transition hover:border-amber-400/40 hover:bg-amber-500/10 hover:text-amber-200"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
              管理后台
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-36 text-zinc-400">
            <div className="relative">
              <div className="absolute inset-0 animate-ping rounded-full bg-amber-400/20" />
              <Loader2 className="relative h-9 w-9 animate-spin text-amber-400" />
            </div>
            <p className="mt-4 text-sm tracking-wide text-zinc-400">
              正在点亮颁奖典礼舞台灯光...
            </p>
          </div>
        ) : error || !data ? (
          <div className="mt-12 rounded-2xl border border-rose-500/30 bg-rose-950/20 p-10 text-center text-rose-200">
            {error || "无法加载活动数据"}
          </div>
        ) : (
          <div>
            {/* Theatrical Full-Bleed Stage Hero */}
            <section className="relative pt-12 pb-10 text-center sm:pt-16 sm:pb-14">
              {/* Giant Editorial Watermark */}
              <div
                aria-hidden="true"
                className="font-display pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 text-[120px] leading-none font-extrabold tracking-[0.18em] text-amber-300/[0.035] select-none sm:text-[210px]"
              >
                2026
              </div>

              {/* Live Status Pill */}
              <div className="relative inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/[0.08] px-4 py-1.5 text-xs font-medium text-amber-200 shadow-lg shadow-amber-500/10 backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
                </span>
                {PHASE_LIVE_TEXT[data.config.phase]}
              </div>

              {/* Monumental Title */}
              <h1 className="font-serif-sc gold-foil relative mt-6 text-4xl font-black tracking-tight sm:text-6xl">
                {data.config.title}
              </h1>

              <p className="relative mx-auto mt-4 max-w-2xl text-sm tracking-wide text-zinc-400 sm:text-base">
                {data.config.subtitle}
              </p>

              {/* Key Metric Pills */}
              <div className="relative mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/20 bg-amber-500/[0.06] px-3.5 py-1 text-amber-200/90">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  14 项年度荣耀
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/25 bg-fuchsia-500/[0.08] px-3.5 py-1 text-fuchsia-200/90">
                  <Flame className="h-3.5 w-3.5 text-fuchsia-400" />2 项金酸梅清算
                </span>
                {(data.config.phase === "NOMINATION"
                  ? data.config.nominationDeadline
                  : data.config.votingDeadline) && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1 text-zinc-300">
                    <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                    截止：
                    {data.config.phase === "NOMINATION"
                      ? data.config.nominationDeadline
                      : data.config.votingDeadline}
                  </span>
                )}
              </div>

              {/* Editorial 4-Stage Timeline */}
              <div className="relative mx-auto mt-10 max-w-4xl">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {PHASES.map((p, idx) => {
                    const isActive = idx === currentPhaseIndex;
                    const isDone = idx < currentPhaseIndex;
                    return (
                      <div
                        key={p.key}
                        className={`relative overflow-hidden rounded-2xl border px-4 py-3.5 text-left transition ${
                          isActive
                            ? "border-amber-400/50 bg-gradient-to-b from-amber-500/15 to-amber-500/[0.03] shadow-lg shadow-amber-500/10"
                            : isDone
                            ? "border-emerald-500/25 bg-emerald-500/[0.04]"
                            : "border-white/[0.06] bg-white/[0.02] opacity-55"
                        }`}
                      >
                        {isActive && (
                          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
                        )}
                        <div className="flex items-center justify-between">
                          <span
                            className={`font-display text-xs font-bold tracking-widest ${
                              isActive
                                ? "text-amber-300"
                                : isDone
                                ? "text-emerald-400"
                                : "text-zinc-500"
                            }`}
                          >
                            STAGE {p.step}
                          </span>
                          {isActive && (
                            <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                              进行中
                            </span>
                          )}
                        </div>
                        <div
                          className={`mt-1.5 text-sm font-bold ${
                            isActive ? "text-white" : "text-zinc-300"
                          }`}
                        >
                          {p.label}
                        </div>
                        <div className="mt-0.5 text-[11px] text-zinc-500">
                          {p.desc}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Announcement Strip */}
              {data.config.announcement && (
                <div className="mx-auto mt-6 flex max-w-4xl items-center justify-center gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-5 py-3 text-xs text-zinc-300 backdrop-blur-md">
                  <Megaphone className="h-4 w-4 shrink-0 text-amber-400" />
                  <span className="leading-relaxed">{data.config.announcement}</span>
                </div>
              )}
            </section>

            {/* Phase Content */}
            {data.config.phase === "NOMINATION" && (
              <NominationBoard
                awards={data.awards}
                initialItems={data.myNomination?.items ?? []}
                submittedAt={data.myNomination?.submittedAt}
                onSubmitted={loadEvent}
              />
            )}

            {data.config.phase === "CURATION" && (
              <div className="glass-panel-gold mx-auto my-8 max-w-2xl rounded-3xl border border-amber-400/25 p-12 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 ring-1 ring-amber-400/30">
                  <Clock className="h-8 w-8 text-amber-300" />
                </div>
                <h2 className="font-serif-sc mt-6 text-2xl font-bold text-white">
                  提名已截止，正在整理正式入围名单
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  感谢大家的踊跃提名！目前主办方正在去重与核对各奖项的入围候选作品，整理完毕后将立即开启
                  <strong className="text-amber-300"> Top 3 排序加权投票</strong>。
                </p>
                {data.config.votingDeadline && (
                  <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs text-zinc-300">
                    <Calendar className="h-3.5 w-3.5 text-amber-400" />
                    预计投票截止：{data.config.votingDeadline}
                  </div>
                )}
              </div>
            )}

            {data.config.phase === "VOTING" && (
              <VotingBoard
                awards={data.awards}
                initialItems={data.myVote?.items ?? []}
                submittedAt={data.myVote?.submittedAt}
                onSubmitted={loadEvent}
              />
            )}

            {data.config.phase === "REVEAL" && <RevealBoard />}
          </div>
        )}
      </main>
    </div>
  );
}
