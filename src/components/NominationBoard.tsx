"use client";

import { useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Flame,
  Music,
  Film,
  Send,
  AlertTriangle,
  Loader2,
  Sparkles,
  Quote,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  type AwardDTO,
  type NominationItemDTO,
} from "@/types/awards";
import { AnimeSearchInput } from "./AnimeSearchInput";
import { getOrCreateDeviceId } from "@/lib/device";

interface NominationBoardProps {
  awards: AwardDTO[];
  initialItems: NominationItemDTO[];
  submittedAt?: string | null;
  onSubmitted: () => void;
}

type DraftMap = Record<
  number,
  {
    animeId?: number | null;
    bgmId?: number | null;
    title: string;
    subDetail: string;
    coverUrl?: string | null;
    reason: string;
  }
>;

const CATEGORY_ORDER = ["main", "craft", "genre", "razzie"];

export function NominationBoard({
  awards,
  initialItems,
  submittedAt,
  onSubmitted,
}: NominationBoardProps) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [drafts, setDrafts] = useState<DraftMap>(() => {
    const map: DraftMap = {};
    for (const item of initialItems) {
      map[item.awardId] = {
        animeId: item.animeId ?? null,
        bgmId: item.bgmId ?? null,
        title: item.title,
        subDetail: item.subDetail || "",
        coverUrl: item.coverUrl ?? null,
        reason: item.reason || "",
      };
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
      const done = list.filter((a) => drafts[a.id]?.title.trim()).length;
      return {
        key: cat,
        meta: CATEGORY_LABELS[cat],
        awards: list,
        doneCount: done,
      };
    }).filter((g) => g.awards.length > 0);
  }, [awards, drafts]);

  const visibleGroups = useMemo(() => {
    if (activeCategory === "all") return grouped;
    return grouped.filter((g) => g.key === activeCategory);
  }, [grouped, activeCategory]);

  const filledCount = useMemo(() => {
    return Object.values(drafts).filter((d) => d.title.trim().length > 0).length;
  }, [drafts]);

  const progressPct = awards.length
    ? Math.round((filledCount / awards.length) * 100)
    : 0;

  function updateDraft(awardId: number, patch: Partial<DraftMap[number]>) {
    setDrafts((prev) => {
      const current = prev[awardId] ?? {
        animeId: null,
        bgmId: null,
        title: "",
        subDetail: "",
        coverUrl: null,
        reason: "",
      };
      return {
        ...prev,
        [awardId]: { ...current, ...patch },
      };
    });
  }

  function clearDraft(awardId: number) {
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[awardId];
      return next;
    });
  }

  async function handleSubmit() {
    const items = Object.entries(drafts)
      .filter(([, d]) => d.title.trim().length > 0)
      .map(([awardIdStr, d]) => ({
        awardId: Number(awardIdStr),
        animeId: d.animeId ?? null,
        bgmId: d.bgmId ?? null,
        title: d.title.trim(),
        subDetail: d.subDetail.trim() || null,
        coverUrl: d.coverUrl ?? null,
        reason: d.reason.trim() || null,
      }));

    if (items.length === 0) {
      setMessage({ type: "err", text: "请至少为 1 个奖项填写提名后再提交。" });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const res = await fetch("/api/nominations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: getOrCreateDeviceId(),
          items,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        count?: number;
        error?: string;
      };
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "提交失败" });
      } else {
        setMessage({
          type: "ok",
          text: `已保存你的 ${data.count} 项提名，截止前随时可修改。`,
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
            <span className="font-semibold text-amber-200">提名规则：</span>
            每人每项限提 <strong className="text-white">1 部</strong> 2026 年动画，没看过的分类直接留空跳过；输入框支持{" "}
            <strong className="text-amber-300">Bangumi 实时搜索</strong> 或自由手填。
          </div>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-zinc-400">
          汇总后进入 Top 3 排序投票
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
            全部奖项 ({filledCount}/{awards.length})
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

      {/* Category Sections */}
      {visibleGroups.map((group) => {
        const isRazzieSection = group.key === "razzie";
        return (
          <section
            key={group.key}
            className={
              isRazzieSection
                ? "relative overflow-hidden rounded-3xl border border-fuchsia-500/30 bg-gradient-to-b from-fuchsia-950/25 via-[#0b0710] to-[#08060c] p-5 sm:p-8"
                : "space-y-6"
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

            <div
              className={`grid gap-5 md:grid-cols-2 ${
                isRazzieSection ? "mt-6" : ""
              }`}
            >
              {group.awards.map((award) => {
                const draft = drafts[award.id];
                const isRazzie = award.theme === "razzie";
                const isFilled = Boolean(draft?.title.trim());

                return (
                  <div
                    key={award.id}
                    className={`group relative overflow-visible rounded-2xl border p-5 transition duration-300 ${
                      isRazzie
                        ? isFilled
                          ? "glass-panel-razzie border-fuchsia-400/60"
                          : "glass-panel-razzie border-fuchsia-500/20 hover:border-fuchsia-400/45"
                        : isFilled
                        ? "glass-panel-gold border-amber-400/55"
                        : "glass-panel border-white/[0.08] hover:border-amber-400/30"
                    }`}
                  >
                    {/* Dynamic Ambient Poster Bleed when a Bangumi cover is selected */}
                    {draft?.coverUrl && (
                      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                        <img
                          src={draft.coverUrl}
                          alt=""
                          aria-hidden="true"
                          className="h-full w-full scale-110 object-cover opacity-[0.14] blur-2xl"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#09090f] via-[#09090f]/75 to-transparent" />
                      </div>
                    )}

                    {/* Top Metallic Accent Line */}
                    {isFilled && (
                      <div
                        className={`absolute inset-x-6 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent ${
                          isRazzie ? "via-fuchsia-400" : "via-amber-400"
                        } to-transparent`}
                      />
                    )}

                    <div className="relative flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`font-display text-xs font-bold tracking-widest ${
                              isRazzie ? "text-fuchsia-400" : "text-amber-400/90"
                            }`}
                          >
                            {String(award.sortOrder).padStart(2, "0")}
                          </span>
                          <span className="h-3 w-[1px] bg-white/15" />
                          <h3 className="font-serif-sc text-lg font-bold text-white">
                            {award.name}
                          </h3>
                        </div>
                        {award.englishName && (
                          <div className="font-display mt-1 text-[10px] tracking-[0.16em] text-zinc-500 uppercase">
                            {award.englishName}
                          </div>
                        )}
                      </div>

                      {isFilled ? (
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            isRazzie
                              ? "bg-fuchsia-500/20 text-fuchsia-300 ring-1 ring-fuchsia-400/40"
                              : "bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/35"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          已提名
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full border border-white/[0.06] bg-white/[0.02] px-2.5 py-1 text-[11px] text-zinc-500">
                          可跳过
                        </span>
                      )}
                    </div>

                    <p className="relative mt-2.5 text-xs leading-relaxed text-zinc-400">
                      {award.description}
                    </p>

                    <div className="relative mt-4 space-y-2.5">
                      <AnimeSearchInput
                        value={draft?.title || ""}
                        coverUrl={draft?.coverUrl}
                        bgmId={draft?.bgmId}
                        isRazzie={isRazzie}
                        placeholder={
                          isRazzie
                            ? "搜索一部让你血压升高的 2026 番剧..."
                            : "搜索 Bangumi 番剧名，或直接手填..."
                        }
                        onSelect={(picked) =>
                          updateDraft(award.id, {
                            title: picked.title,
                            animeId: picked.animeId ?? null,
                            bgmId: picked.bgmId ?? null,
                            coverUrl: picked.coverUrl ?? null,
                          })
                        }
                        onClear={() => clearDraft(award.id)}
                      />

                      {award.nomineeType === "song" && (
                        <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/35 px-3.5 py-2.5">
                          <Music className="h-4 w-4 shrink-0 text-amber-400/80" />
                          <input
                            type="text"
                            value={draft?.subDetail || ""}
                            onChange={(e) =>
                              updateDraft(award.id, { subDetail: e.target.value })
                            }
                            placeholder={
                              award.slug === "best-ed"
                                ? "歌名 / 歌手（如：ED1《XXX》- 歌手名）"
                                : "歌名 / 歌手（如：OP1《XXX》- 歌手名）"
                            }
                            className="w-full bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                          />
                        </div>
                      )}

                      {award.nomineeType === "episode" && (
                        <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/35 px-3.5 py-2.5">
                          <Film className="h-4 w-4 shrink-0 text-amber-400/80" />
                          <input
                            type="text"
                            value={draft?.subDetail || ""}
                            onChange={(e) =>
                              updateDraft(award.id, { subDetail: e.target.value })
                            }
                            placeholder="集数与神回看点（如：第 7 集 / 决战回）"
                            className="w-full bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-black/25 px-3.5 py-2">
                        <Quote className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                        <input
                          type="text"
                          value={draft?.reason || ""}
                          onChange={(e) =>
                            updateDraft(award.id, { reason: e.target.value })
                          }
                          placeholder={
                            isRazzie
                              ? "一句话锐评/吐槽（选填，金句可能入选颁奖词）"
                              : "一句话安利理由（选填）"
                          }
                          maxLength={200}
                          className="w-full bg-transparent text-xs text-zinc-300 placeholder:text-zinc-600 focus:outline-none"
                        />
                      </div>
                    </div>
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
          {/* Thin top progress track */}
          <div className="h-[2px] w-full bg-white/[0.06]">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-fuchsia-400 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-3">
              <div className="text-sm font-medium text-zinc-200">
                已完成{" "}
                <span className="font-display text-base font-bold text-amber-300">
                  {filledCount}
                </span>
                <span className="text-zinc-500"> / {awards.length}</span>
              </div>
              {submittedAt && (
                <span className="hidden rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] text-emerald-300 sm:inline-flex">
                  已提交 · 可随时修改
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
                disabled={submitting || filledCount === 0}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-5 py-2.5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/25 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {submittedAt ? "更新我的提名" : "提交我的提名"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
