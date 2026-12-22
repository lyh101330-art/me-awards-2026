"use client";

import { useMemo, useState } from "react";
import {
  Award,
  Flame,
  ExternalLink,
  Check,
  RotateCcw,
  Send,
  Loader2,
  AlertTriangle,
  X,
  Sparkles,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  type AwardDTO,
  type VoteItemDTO,
} from "@/types/awards";
import { getOrCreateDeviceId } from "@/lib/device";

interface VotingBoardProps {
  awards: AwardDTO[];
  initialItems: VoteItemDTO[];
  submittedAt?: string | null;
  onSubmitted: () => void;
}

const CATEGORY_ORDER = ["main", "craft", "genre", "razzie"];

const RANK_META = [
  {
    rank: 1,
    medal: "🥇",
    label: "第 1 名",
    pts: "+3 分",
    ribbon: "bg-gradient-to-r from-amber-300 to-yellow-500 text-zinc-950",
    slotBorder: "border-amber-400/50 bg-amber-400/10",
  },
  {
    rank: 2,
    medal: "🥈",
    label: "第 2 名",
    pts: "+2 分",
    ribbon: "bg-gradient-to-r from-zinc-100 to-zinc-300 text-zinc-950",
    slotBorder: "border-zinc-300/40 bg-zinc-300/10",
  },
  {
    rank: 3,
    medal: "🥉",
    label: "第 3 名",
    pts: "+1 分",
    ribbon: "bg-gradient-to-r from-amber-600 to-orange-700 text-amber-50",
    slotBorder: "border-amber-700/60 bg-amber-700/15",
  },
];

export function VotingBoard({
  awards,
  initialItems,
  submittedAt,
  onSubmitted,
}: VotingBoardProps) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [selections, setSelections] = useState<Record<number, number[]>>(() => {
    const map: Record<number, number[]> = {};
    const sorted = [...initialItems].sort((a, b) => a.rank - b.rank);
    for (const item of sorted) {
      if (!map[item.awardId]) map[item.awardId] = [];
      if (!map[item.awardId].includes(item.nomineeId)) {
        map[item.awardId].push(item.nomineeId);
      }
    }
    return map;
  });

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const grouped = useMemo(() => {
    return CATEGORY_ORDER.map((cat) => {
      const list = awards.filter((a) => a.category === cat);
      const done = list.filter((a) => (selections[a.id]?.length ?? 0) > 0).length;
      return {
        key: cat,
        meta: CATEGORY_LABELS[cat],
        awards: list,
        doneCount: done,
      };
    }).filter((g) => g.awards.length > 0);
  }, [awards, selections]);

  const visibleGroups = useMemo(() => {
    if (activeCategory === "all") return grouped;
    return grouped.filter((g) => g.key === activeCategory);
  }, [grouped, activeCategory]);

  const votedAwardCount = useMemo(() => {
    return Object.values(selections).filter((arr) => arr.length > 0).length;
  }, [selections]);

  const progressPct = awards.length
    ? Math.round((votedAwardCount / awards.length) * 100)
    : 0;

  function toggleNominee(awardId: number, nomineeId: number) {
    setSelections((prev) => {
      const current = prev[awardId] ?? [];
      const existsIdx = current.indexOf(nomineeId);
      if (existsIdx >= 0) {
        return { ...prev, [awardId]: current.filter((id) => id !== nomineeId) };
      }
      if (current.length >= 3) return prev;
      return { ...prev, [awardId]: [...current, nomineeId] };
    });
  }

  function clearAward(awardId: number) {
    setSelections((prev) => {
      const next = { ...prev };
      delete next[awardId];
      return next;
    });
  }

  async function handleSubmit() {
    const payload = Object.entries(selections)
      .filter(([, ids]) => ids.length > 0)
      .map(([awardIdStr, nomineeIds]) => ({
        awardId: Number(awardIdStr),
        nomineeIds,
      }));

    if (payload.length === 0) {
      setMessage({ type: "err", text: "请至少为 1 个奖项投票后再提交。" });
      return;
    }

    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: getOrCreateDeviceId(),
          selections: payload,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        awardCount?: number;
        error?: string;
      };
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "提交选票失败" });
      } else {
        setMessage({
          type: "ok",
          text: `选票已送达！共完成 ${data.awardCount} 个奖项的排序投票。`,
        });
        onSubmitted();
      }
    } catch {
      setMessage({ type: "err", text: "网络异常，请稍后重试。" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-10 pb-36">
      {/* Compact Rules Strip */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] px-5 py-4 text-xs text-zinc-300">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <span className="font-semibold text-amber-200">排序加权规则：</span>
            依次点击海报排定心目中的{" "}
            <strong className="text-amber-300">第 1 名 (3分)</strong>、
            <strong className="text-zinc-100">第 2 名 (2分)</strong>、
            <strong className="text-amber-500">第 3 名 (1分)</strong>；支持只投 1~2 名或跳过未看过的奖项。
          </div>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-zinc-400">
          平分按头名票数决胜
        </span>
      </div>

      {/* Category Filter Pill Bar */}
      <div className="sticky top-[62px] z-30 -mx-4 bg-[#06060a]/80 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setActiveCategory("all")}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              activeCategory === "all"
                ? "bg-amber-400 text-zinc-950 shadow-lg shadow-amber-500/20"
                : "border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white"
            }`}
          >
            全部奖项 ({votedAwardCount}/{awards.length})
          </button>
          {grouped.map((g) => {
            const isRazzie = g.key === "razzie";
            const active = activeCategory === g.key;
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => setActiveCategory(g.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  active
                    ? isRazzie
                      ? "bg-gradient-to-r from-fuchsia-500 to-rose-500 text-white shadow-lg shadow-fuchsia-500/25"
                      : "bg-amber-400 text-zinc-950 shadow-lg shadow-amber-500/20"
                    : isRazzie
                    ? "border border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300 hover:bg-fuchsia-500/20"
                    : "border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white"
                }`}
              >
                {isRazzie && <Flame className="h-3.5 w-3.5" />}
                {g.meta.title}
                <span className="opacity-75">
                  {g.doneCount}/{g.awards.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {visibleGroups.map((group) => {
        const isRazzieSection = group.key === "razzie";
        return (
          <section
            key={group.key}
            className={
              isRazzieSection
                ? "relative overflow-hidden rounded-3xl border border-fuchsia-500/30 bg-gradient-to-b from-fuchsia-950/25 via-[#0b0710] to-[#08060c] p-5 sm:p-8"
                : "space-y-8"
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
                    isRazzieSection ? "text-fuchsia-400" : "text-amber-400/90"
                  }`}
                >
                  {group.meta.badge}
                </div>
                <h2 className="font-serif-sc mt-1.5 flex items-center gap-2.5 text-2xl font-bold text-white sm:text-3xl">
                  {isRazzieSection ? (
                    <Flame className="h-6 w-6 text-fuchsia-400" />
                  ) : (
                    <Award className="h-6 w-6 text-amber-400" />
                  )}
                  {group.meta.title}
                </h2>
              </div>
              <p
                className={`text-xs sm:text-sm ${
                  isRazzieSection ? "text-fuchsia-200/75" : "text-zinc-400"
                }`}
              >
                {group.meta.desc}
              </p>
            </div>

            <div className={`space-y-8 ${isRazzieSection ? "mt-6" : ""}`}>
              {group.awards.map((award) => {
                const picked = selections[award.id] ?? [];
                const isRazzie = award.theme === "razzie";

                return (
                  <div
                    key={award.id}
                    className={`rounded-3xl border p-5 sm:p-7 ${
                      isRazzie
                        ? "glass-panel-razzie border-fuchsia-500/30"
                        : "glass-panel border-white/[0.08]"
                    }`}
                  >
                    {/* Award Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`font-display text-xs font-bold tracking-widest ${
                              isRazzie ? "text-fuchsia-400" : "text-amber-400"
                            }`}
                          >
                            {String(award.sortOrder).padStart(2, "0")}
                          </span>
                          <span className="h-3.5 w-[1px] bg-white/15" />
                          <h3 className="font-serif-sc text-xl font-bold text-white sm:text-2xl">
                            {award.name}
                          </h3>
                        </div>
                        <p className="mt-1.5 text-xs text-zinc-400">
                          {award.description}
                        </p>
                      </div>

                      {picked.length > 0 && (
                        <button
                          type="button"
                          onClick={() => clearAward(award.id)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-zinc-300 transition hover:bg-white/10 hover:text-white"
                        >
                          <RotateCcw className="h-3 w-3" />
                          清空本项重选
                        </button>
                      )}
                    </div>

                    {/* Top 3 Podium Slot Strip */}
                    <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
                      {RANK_META.map((slot, idx) => {
                        const nomId = picked[idx];
                        const nom = award.nominees.find((n) => n.id === nomId);
                        return (
                          <div
                            key={slot.rank}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                              nom
                                ? slot.slotBorder
                                : "border-dashed border-white/[0.09] bg-black/25 text-zinc-500"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="text-sm">{slot.medal}</span>
                              {nom ? (
                                <span className="truncate font-semibold text-white">
                                  {nom.title}
                                </span>
                              ) : (
                                <span>
                                  {slot.label}（{slot.pts}）
                                </span>
                              )}
                            </div>
                            {nom ? (
                              <button
                                type="button"
                                onClick={() => toggleNominee(award.id, nom.id)}
                                className="rounded p-0.5 text-zinc-300 hover:bg-white/10 hover:text-white"
                                title="移除"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <span className="text-[10px] opacity-60">待选</span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Poster-Forward Nominee Grid */}
                    {award.nominees.length === 0 ? (
                      <div className="mt-5 rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-zinc-500">
                        该奖项暂未配置入围候选作品
                      </div>
                    ) : (
                      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
                        {award.nominees.map((nom) => {
                          const rankIndex = picked.indexOf(nom.id);
                          const isSelected = rankIndex >= 0;
                          const isDisabled = !isSelected && picked.length >= 3;
                          const meta = isSelected ? RANK_META[rankIndex] : null;

                          return (
                            <div
                              key={nom.id}
                              onClick={() => {
                                if (!isDisabled) toggleNominee(award.id, nom.id);
                              }}
                              className={`group relative flex flex-col overflow-hidden rounded-2xl border transition duration-300 select-none ${
                                isSelected
                                  ? isRazzie
                                    ? "cursor-pointer border-fuchsia-400 ring-2 ring-fuchsia-400/50"
                                    : "cursor-pointer border-amber-400 ring-2 ring-amber-400/50"
                                  : isDisabled
                                  ? "cursor-not-allowed border-white/[0.05] opacity-40"
                                  : "cursor-pointer border-white/[0.09] hover:-translate-y-1 hover:border-amber-400/50 hover:shadow-xl hover:shadow-black/60"
                              }`}
                            >
                              {/* Poster Visual Area */}
                              <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-900">
                                {nom.coverUrl ? (
                                  <img
                                    src={nom.coverUrl}
                                    alt={nom.title}
                                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 p-4 text-center text-xs font-medium text-zinc-500">
                                    {nom.title}
                                  </div>
                                )}

                                {/* Dark Vignette Gradient */}
                                <div className="absolute inset-0 bg-gradient-to-t from-[#09090f] via-[#09090f]/35 to-transparent" />

                                {/* Rank Ribbon */}
                                {meta && (
                                  <div
                                    className={`absolute top-2.5 left-2.5 flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black shadow-lg ${meta.ribbon}`}
                                  >
                                    <Check className="h-3 w-3 stroke-[3]" />
                                    {meta.label} · {meta.pts}
                                  </div>
                                )}

                                {/* Bottom Text Overlay */}
                                <div className="absolute inset-x-0 bottom-0 p-3">
                                  <div className="line-clamp-2 text-sm font-bold text-white drop-shadow">
                                    {nom.title}
                                  </div>
                                  {nom.subDetail && (
                                    <div
                                      className={`mt-0.5 truncate text-[11px] font-semibold ${
                                        isRazzie
                                          ? "text-fuchsia-300"
                                          : "text-amber-300"
                                      }`}
                                    >
                                      {nom.subDetail}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Optional Tagline / Media Footer */}
                              {(nom.tagline || nom.mediaUrl) && (
                                <div className="flex flex-1 flex-col justify-between gap-2 bg-[#0c0c13] px-3 py-2.5 text-[11px]">
                                  {nom.tagline && (
                                    <p className="line-clamp-2 text-zinc-400">
                                      {nom.tagline}
                                    </p>
                                  )}
                                  {nom.mediaUrl && (
                                    <a
                                      href={nom.mediaUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="inline-flex items-center gap-1 font-medium text-amber-300 hover:underline"
                                    >
                                      试听 / 片段
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  )}
                                </div>
                              )}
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

      {/* Floating Glass Pill Submit Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 px-4">
        <div className="pointer-events-auto mx-auto max-w-3xl overflow-hidden rounded-2xl border border-amber-400/25 bg-[#0c0c13]/90 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
          <div className="h-[2px] w-full bg-white/[0.06]">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-fuchsia-400 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-3">
              <div className="text-sm font-medium text-zinc-200">
                已投{" "}
                <span className="font-display text-base font-bold text-amber-300">
                  {votedAwardCount}
                </span>
                <span className="text-zinc-500"> / {awards.length} 项</span>
              </div>
              {submittedAt && (
                <span className="hidden rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] text-emerald-300 sm:inline-flex">
                  已投票 · 截止前可修改
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {message && (
                <span
                  className={`flex items-center gap-1.5 text-xs ${
                    message.type === "ok" ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {message.type === "err" && (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {message.text}
                </span>
              )}
              <button
                type="button"
                disabled={submitting || votedAwardCount === 0}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-5 py-2.5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/25 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {submittedAt ? "更新我的选票" : "提交正式选票"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
