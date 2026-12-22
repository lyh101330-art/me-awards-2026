"use client";

import { useEffect, useState } from "react";
import { Trophy, Flame, Loader2, Crown } from "lucide-react";
import { CATEGORY_LABELS } from "@/types/awards";
import type { AwardResultSummary } from "@/lib/scoring";

interface ResultsPayload {
  totalValidVoters: number;
  totalFlaggedVoters: number;
  awards: AwardResultSummary[];
}

const CATEGORY_ORDER = ["main", "craft", "genre", "razzie"];

export function RevealBoard() {
  const [data, setData] = useState<ResultsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/results")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "加载结果失败");
        setData(json);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-28 text-zinc-400">
        <Loader2 className="h-9 w-9 animate-spin text-amber-400" />
        <p className="mt-4 text-sm tracking-wide">正在开启年度获奖信封...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="glass-panel rounded-3xl border border-white/10 p-12 text-center text-zinc-400">
        {error || "暂无开奖数据"}
      </div>
    );
  }

  return (
    <div className="space-y-16 pb-24">
      {/* Grand Summary Banner */}
      <div className="glass-panel-gold relative overflow-hidden rounded-3xl border border-amber-400/35 p-7 sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="font-display text-xs font-bold tracking-[0.26em] text-amber-300 uppercase">
              OFFICIAL CEREMONY RESULTS
            </div>
            <h2 className="font-serif-sc gold-foil mt-2 text-2xl font-black sm:text-4xl">
              2026 年度日漫颁奖典礼 · 荣誉殿堂
            </h2>
            <p className="mt-2 text-xs text-zinc-300 sm:text-sm">
              采用 Top 3 排序加权计分（第 1 名 3 分 / 第 2 名 2 分 / 第 3 名 1 分），同分按头名票数决胜。
            </p>
          </div>
          <div className="rounded-2xl border border-amber-400/25 bg-black/50 px-6 py-4 text-right backdrop-blur-md">
            <div className="text-[11px] tracking-wider text-zinc-400 uppercase">
              有效参与选票
            </div>
            <div className="font-display mt-0.5 text-4xl font-extrabold text-amber-300">
              {data.totalValidVoters}
            </div>
          </div>
        </div>
      </div>

      {CATEGORY_ORDER.map((cat) => {
        const groupAwards = data.awards.filter((a) => a.category === cat);
        if (groupAwards.length === 0) return null;
        const meta = CATEGORY_LABELS[cat];
        const isRazzieSection = cat === "razzie";

        return (
          <section
            key={cat}
            className={
              isRazzieSection
                ? "relative overflow-hidden rounded-3xl border border-fuchsia-500/35 bg-gradient-to-b from-fuchsia-950/30 via-[#0b0710] to-[#08060c] p-5 sm:p-8"
                : "space-y-7"
            }
          >
            {isRazzieSection && (
              <div className="razzie-stripes absolute inset-x-0 top-0 h-2 opacity-90" />
            )}

            <div
              className={`flex flex-wrap items-end justify-between gap-3 pb-4 ${
                isRazzieSection
                  ? "mt-2 border-b border-fuchsia-500/25"
                  : "border-b border-white/[0.08]"
              }`}
            >
              <div>
                <div
                  className={`font-display text-[11px] font-bold tracking-[0.26em] uppercase ${
                    isRazzieSection ? "text-fuchsia-400" : "text-amber-400"
                  }`}
                >
                  {meta.badge}
                </div>
                <h3 className="font-serif-sc mt-1.5 flex items-center gap-2.5 text-2xl font-bold text-white sm:text-3xl">
                  {isRazzieSection ? (
                    <Flame className="h-6 w-6 text-fuchsia-400" />
                  ) : (
                    <Trophy className="h-6 w-6 text-amber-400" />
                  )}
                  {meta.title}
                </h3>
              </div>
              <p className="text-xs text-zinc-400">{meta.desc}</p>
            </div>

            <div
              className={`grid gap-6 lg:grid-cols-2 ${
                isRazzieSection ? "mt-6" : ""
              }`}
            >
              {groupAwards.map((award) => {
                const isRazzie = award.theme === "razzie";
                const winner = award.standings[0];
                const maxPoints = Math.max(winner?.totalPoints ?? 1, 1);

                return (
                  <div
                    key={award.awardId}
                    className={`relative overflow-hidden rounded-3xl border p-6 ${
                      isRazzie
                        ? "glass-panel-razzie border-fuchsia-500/40"
                        : "glass-panel-gold border-amber-400/30"
                    }`}
                  >
                    {/* Ambient Winner Poster Glow */}
                    {winner?.coverUrl && (
                      <div className="pointer-events-none absolute inset-0 overflow-hidden">
                        <img
                          src={winner.coverUrl}
                          alt=""
                          aria-hidden="true"
                          className="h-full w-full scale-110 object-cover opacity-[0.14] blur-2xl"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#09090f] via-[#09090f]/80 to-transparent" />
                      </div>
                    )}

                    <div className="relative flex items-start justify-between gap-3">
                      <div>
                        <h4 className="font-serif-sc text-xl font-bold text-white">
                          {award.name}
                        </h4>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {award.totalBallotsForAward} 份有效选票参与本项评选
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${
                          isRazzie
                            ? "bg-fuchsia-500/20 text-fuchsia-300 ring-1 ring-fuchsia-400/40"
                            : "bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/35"
                        }`}
                      >
                        <Crown className="h-3.5 w-3.5" />
                        {isRazzie ? "金酸梅得主" : "年度桂冠"}
                      </span>
                    </div>

                    {winner && winner.totalPoints > 0 ? (
                      <div className="relative mt-5 flex gap-4 rounded-2xl border border-white/12 bg-black/50 p-4 backdrop-blur-md">
                        {winner.coverUrl ? (
                          <img
                            src={winner.coverUrl}
                            alt={winner.title}
                            className={`h-32 w-22 shrink-0 rounded-xl object-cover shadow-xl ring-2 ${
                              isRazzie
                                ? "ring-fuchsia-400/60"
                                : "ring-amber-400/60"
                            }`}
                          />
                        ) : (
                          <div className="flex h-32 w-22 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-xs font-bold text-zinc-500">
                            WINNER
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div
                            className={`font-display text-xs font-extrabold tracking-widest ${
                              isRazzie ? "text-fuchsia-300" : "text-amber-300"
                            }`}
                          >
                            WINNER · {winner.totalPoints} PTS
                          </div>
                          <div className="font-serif-sc mt-1 text-xl font-black text-white">
                            {winner.title}
                          </div>
                          {winner.subDetail && (
                            <div className="mt-1 text-xs font-medium text-amber-300/90">
                              {winner.subDetail}
                            </div>
                          )}
                          <div className="mt-3.5 flex flex-wrap gap-2 text-[11px]">
                            <span className="rounded-lg border border-amber-400/20 bg-amber-400/10 px-2.5 py-1 text-amber-200">
                              🥇 头名 {winner.firstPlaceCount}
                            </span>
                            <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-zinc-300">
                              🥈 次席 {winner.secondPlaceCount}
                            </span>
                            <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-zinc-400">
                              🥉 季军 {winner.thirdPlaceCount}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative mt-5 rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-500">
                        暂无得票记录
                      </div>
                    )}

                    {award.standings.length > 1 && (
                      <div className="relative mt-5 space-y-3">
                        {award.standings.slice(1, 5).map((item) => {
                          const pct = Math.round(
                            (item.totalPoints / maxPoints) * 100
                          );
                          return (
                            <div key={item.nomineeId} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="truncate font-medium text-zinc-200">
                                  <span className="font-display mr-2 text-zinc-500">
                                    #{item.rank}
                                  </span>
                                  {item.title}
                                  {item.subDetail ? ` · ${item.subDetail}` : ""}
                                </span>
                                <span className="ml-2 shrink-0 font-mono text-[11px] text-zinc-400">
                                  {item.totalPoints} 分 · 🥇{item.firstPlaceCount}
                                </span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                                <div
                                  className={`h-full rounded-full ${
                                    isRazzie
                                      ? "bg-gradient-to-r from-fuchsia-600 to-rose-400"
                                      : "bg-gradient-to-r from-amber-600 to-yellow-300"
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
