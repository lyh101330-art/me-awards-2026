"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  LogOut,
  ArrowLeft,
  Sliders,
  ListChecks,
  BarChart3,
  ShieldAlert,
  Plus,
  Trash2,
  CheckCircle2,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { AwardDTO, EventConfigDTO, EventPhase } from "@/types/awards";
import type { AwardResultSummary } from "@/lib/scoring";
import { AnimeSearchInput } from "@/components/AnimeSearchInput";

interface AggregatedNomination {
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

interface AdminAwardGroup {
  award: AwardDTO;
  aggregated: AggregatedNomination[];
}

interface AuditVote {
  id: string;
  voterHashShort: string;
  ipHashShort: string;
  isFlagged: boolean;
  flagReason: string | null;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
}

const PHASE_OPTIONS: Array<{
  key: EventPhase;
  label: string;
  desc: string;
}> = [
  { key: "NOMINATION", label: "1. 公开提名期", desc: "开放用户每项提 1 部" },
  { key: "CURATION", label: "2. 整理入围期", desc: "暂停前台，后台整理名单" },
  { key: "VOTING", label: "3. 正式投票期", desc: "开放 Top 3 排序加权投票" },
  { key: "REVEAL", label: "4. 盛典开奖期", desc: "前台公开展示最终榜单" },
];

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [tab, setTab] = useState<"config" | "curation" | "results" | "audit">(
    "config"
  );

  // Config state
  const [config, setConfig] = useState<EventConfigDTO | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Curation state
  const [awardGroups, setAwardGroups] = useState<AdminAwardGroup[]>([]);
  const [selectedAwardId, setSelectedAwardId] = useState<number | null>(null);
  const [totalNomSubs, setTotalNomSubs] = useState(0);

  // Manual add nominee form
  const [manualTitle, setManualTitle] = useState("");
  const [manualAnimeId, setManualAnimeId] = useState<number | null>(null);
  const [manualBgmId, setManualBgmId] = useState<number | null>(null);
  const [manualCover, setManualCover] = useState<string | null>(null);
  const [manualSubDetail, setManualSubDetail] = useState("");
  const [manualMediaUrl, setManualMediaUrl] = useState("");
  const [manualTagline, setManualTagline] = useState("");

  // Results state
  const [results, setResults] = useState<{
    totalValidVoters: number;
    totalFlaggedVoters: number;
    awards: AwardResultSummary[];
  } | null>(null);
  const [includeFlagged, setIncludeFlagged] = useState(false);

  // Audit state
  const [votes, setVotes] = useState<AuditVote[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadAll = useCallback(async () => {
    const [evRes, nomRes, voteRes] = await Promise.all([
      fetch("/api/event", { cache: "no-store" }),
      fetch("/api/admin/nominations", { cache: "no-store" }),
      fetch("/api/admin/votes", { cache: "no-store" }),
    ]);

    if (evRes.ok) {
      const evData = await evRes.json();
      setConfig(evData.config);
    }
    if (nomRes.ok) {
      const nomData = await nomRes.json();
      setAwardGroups(nomData.awards || []);
      setTotalNomSubs(nomData.totalSubmissions || 0);
      setSelectedAwardId((prev) => prev ?? nomData.awards?.[0]?.award?.id ?? null);
    }
    if (voteRes.ok) {
      const vData = await voteRes.json();
      setVotes(vData.votes || []);
    }
  }, []);

  const loadResults = useCallback(async (withFlagged: boolean) => {
    const res = await fetch(
      `/api/results?includeFlagged=${withFlagged ? "1" : "0"}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      setResults(await res.json());
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/login")
      .then((r) => r.json())
      .then((d: { authenticated: boolean }) => {
        setAuthed(d.authenticated);
      })
      .catch(() => setAuthed(false));
  }, []);

  useEffect(() => {
    if (authed) {
      loadAll();
      loadResults(includeFlagged);
    }
  }, [authed, loadAll, loadResults, includeFlagged]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setAuthed(true);
      setPassword("");
    } else {
      const d = await res.json();
      setLoginError(d.error || "密码错误");
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthed(false);
  }

  async function saveConfig(patch: Partial<EventConfigDTO>) {
    setSavingConfig(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const d = await res.json();
        setConfig(d.config);
        showToast("活动配置已保存");
      }
    } finally {
      setSavingConfig(false);
    }
  }

  async function promoteNomination(agg: AggregatedNomination) {
    const res = await fetch("/api/admin/nominees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        awardId: agg.awardId,
        animeId: agg.animeId,
        bgmId: agg.bgmId,
        title: agg.title,
        subDetail: agg.subDetail,
        coverUrl: agg.coverUrl,
        tagline: agg.reasons[0] || null,
      }),
    });
    if (res.ok) {
      showToast(`已将「${agg.title}」加入正式入围名单`);
      await loadAll();
    }
  }

  async function addManualNominee(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAwardId || !manualTitle.trim()) return;
    const res = await fetch("/api/admin/nominees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        awardId: selectedAwardId,
        animeId: manualAnimeId,
        bgmId: manualBgmId,
        title: manualTitle.trim(),
        subDetail: manualSubDetail.trim() || null,
        coverUrl: manualCover,
        mediaUrl: manualMediaUrl.trim() || null,
        tagline: manualTagline.trim() || null,
      }),
    });
    if (res.ok) {
      setManualTitle("");
      setManualAnimeId(null);
      setManualBgmId(null);
      setManualCover(null);
      setManualSubDetail("");
      setManualMediaUrl("");
      setManualTagline("");
      showToast("已添加正式候选");
      await loadAll();
    }
  }

  async function deleteNominee(id: number) {
    const res = await fetch(`/api/admin/nominees/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("已移除候选");
      await loadAll();
    }
  }

  async function toggleVoteFlag(vote: AuditVote) {
    const res = await fetch(`/api/admin/votes/${vote.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFlagged: !vote.isFlagged }),
    });
    if (res.ok) {
      showToast(vote.isFlagged ? "已恢复为有效票" : "已标记为异常票");
      await loadAll();
      await loadResults(includeFlagged);
    }
  }

  async function deleteVote(id: string) {
    const res = await fetch(`/api/admin/votes/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("已删除该选票");
      await loadAll();
      await loadResults(includeFlagged);
    }
  }

  if (authed === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090d] text-zinc-400">
        <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="gala-bg flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/80 p-8 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-2 text-amber-400">
            <ShieldCheck className="h-6 w-6" />
            <h1 className="text-xl font-bold text-white">颁奖典礼管理后台</h1>
          </div>
          <p className="mt-2 text-xs text-zinc-400">
            请输入管理员密码（本地默认密码：<code className="text-amber-300">admin2026</code>，可在 <code className="text-zinc-300">.env</code> 中修改）
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="输入管理员密码"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              autoFocus
            />
            {loginError && (
              <p className="text-xs text-rose-400">{loginError}</p>
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-amber-400"
            >
              登录后台
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回前台颁奖页
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentGroup = awardGroups.find((g) => g.award.id === selectedAwardId);

  return (
    <div className="min-h-screen bg-[#09090d] text-zinc-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-amber-400" />
            <span className="font-bold text-white">Anime Awards 2026 · 管理后台</span>
            {config && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                当前阶段：{config.phase}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => {
                loadAll();
                loadResults(includeFlagged);
                showToast("数据已刷新");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-zinc-300 hover:bg-zinc-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              刷新
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-zinc-300 hover:bg-zinc-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              前台预览
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-rose-300 hover:bg-rose-950/50"
            >
              <LogOut className="h-3.5 w-3.5" />
              退出
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed top-16 right-6 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/95 px-4 py-2.5 text-xs font-medium text-emerald-200 shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
          {[
            { id: "config", label: "阶段与全局设置", icon: Sliders },
            {
              id: "curation",
              label: `提名聚合与入围 (${totalNomSubs})`,
              icon: ListChecks,
            },
            { id: "results", label: "实时计分预览", icon: BarChart3 },
            {
              id: "audit",
              label: `选票防刷审计 (${votes.length})`,
              icon: ShieldAlert,
            },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-amber-500 text-zinc-950 font-bold"
                    : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: CONFIG & PHASE */}
        {tab === "config" && config && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
              <h2 className="text-lg font-bold text-white">一键切换典礼阶段</h2>
              <p className="mt-1 text-xs text-zinc-400">
                切换后前台页面会立即进入对应阶段（例如从提名期切换到整理期、投票期或最终开奖）。
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {PHASE_OPTIONS.map((p) => {
                  const active = config.phase === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      disabled={savingConfig}
                      onClick={() => saveConfig({ phase: p.key })}
                      className={`rounded-xl border p-4 text-left transition ${
                        active
                          ? "border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50"
                          : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-600"
                      }`}
                    >
                      <div
                        className={`text-sm font-bold ${
                          active ? "text-amber-300" : "text-zinc-200"
                        }`}
                      >
                        {p.label}
                      </div>
                      <div className="mt-1 text-xs text-zinc-400">{p.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
              <h2 className="text-lg font-bold text-white">基础信息与防刷参数</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs text-zinc-400">典礼主标题</label>
                  <input
                    type="text"
                    value={config.title}
                    onChange={(e) =>
                      setConfig({ ...config, title: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">副标题</label>
                  <input
                    type="text"
                    value={config.subtitle}
                    onChange={(e) =>
                      setConfig({ ...config, subtitle: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">提名截止时间</label>
                  <input
                    type="text"
                    value={config.nominationDeadline || ""}
                    onChange={(e) =>
                      setConfig({ ...config, nominationDeadline: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">投票截止时间</label>
                  <input
                    type="text"
                    value={config.votingDeadline || ""}
                    onChange={(e) =>
                      setConfig({ ...config, votingDeadline: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-zinc-400">顶部滚动/公告栏文案</label>
                  <input
                    type="text"
                    value={config.announcement || ""}
                    onChange={(e) =>
                      setConfig({ ...config, announcement: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">
                    单 IP 软阈值（超过自动标为异常票，默认 5）
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={config.ipSoftLimit}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        ipSoftLimit: Number(e.target.value) || 5,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={savingConfig}
                onClick={() =>
                  saveConfig({
                    title: config.title,
                    subtitle: config.subtitle,
                    nominationDeadline: config.nominationDeadline,
                    votingDeadline: config.votingDeadline,
                    announcement: config.announcement,
                    ipSoftLimit: config.ipSoftLimit,
                  })
                }
                className="mt-5 rounded-xl bg-amber-500 px-5 py-2 text-sm font-bold text-zinc-950 hover:bg-amber-400"
              >
                保存基础配置
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: CURATION & NOMINEES */}
        {tab === "curation" && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Award Selector Sidebar */}
            <div className="space-y-1.5 lg:col-span-4">
              {awardGroups.map((g) => {
                const active = g.award.id === selectedAwardId;
                const isRazzie = g.award.theme === "razzie";
                return (
                  <button
                    key={g.award.id}
                    type="button"
                    onClick={() => setSelectedAwardId(g.award.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                      active
                        ? isRazzie
                          ? "border-fuchsia-500 bg-fuchsia-950/40 text-fuchsia-200"
                          : "border-amber-500 bg-amber-500/15 text-amber-200"
                        : "border-zinc-800/80 bg-zinc-900/50 text-zinc-300 hover:bg-zinc-900"
                    }`}
                  >
                    <span className="truncate font-medium">
                      #{String(g.award.sortOrder).padStart(2, "0")} {g.award.name}
                    </span>
                    <span className="ml-2 shrink-0 text-xs text-zinc-400">
                      入围 {g.award.nominees.length} · 提名 {g.aggregated.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right Pane */}
            <div className="space-y-6 lg:col-span-8">
              {currentGroup && (
                <>
                  {/* Aggregated User Nominations */}
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
                    <h3 className="text-base font-bold text-white">
                      {currentGroup.award.name} · 用户提名聚合榜
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400">
                      点击“转正入围”可将用户高频提名一键加入正式投票名单。
                    </p>
                    {currentGroup.aggregated.length === 0 ? (
                      <div className="mt-4 rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
                        暂无用户提名数据
                      </div>
                    ) : (
                      <div className="mt-4 divide-y divide-zinc-800/80">
                        {currentGroup.aggregated.map((agg) => (
                          <div
                            key={agg.key}
                            className="flex flex-wrap items-center justify-between gap-3 py-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {agg.coverUrl ? (
                                <img
                                  src={agg.coverUrl}
                                  alt={agg.title}
                                  className="h-12 w-9 shrink-0 rounded object-cover"
                                />
                              ) : (
                                <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded bg-zinc-800 text-[10px] text-zinc-500">
                                  无图
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-zinc-100">
                                  {agg.title}
                                  {agg.subDetail && (
                                    <span className="ml-2 text-xs text-amber-300">
                                      ({agg.subDetail})
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-zinc-400">
                                  有效提名{" "}
                                  <strong className="text-amber-400">
                                    {agg.count}
                                  </strong>{" "}
                                  次
                                  {agg.flaggedCount > 0 &&
                                    ` · 异常 ${agg.flaggedCount} 次`}
                                </div>
                                {agg.reasons.length > 0 && (
                                  <div className="mt-0.5 truncate text-[11px] text-zinc-500">
                                    理由：{agg.reasons.join(" / ")}
                                  </div>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => promoteNomination(agg)}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/30"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              转正入围
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Official Shortlisted Nominees */}
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
                    <h3 className="text-base font-bold text-white">
                      正式入围候选名单（{currentGroup.award.nominees.length}）
                    </h3>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {currentGroup.award.nominees.map((nom) => (
                        <div
                          key={nom.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {nom.coverUrl ? (
                              <img
                                src={nom.coverUrl}
                                alt={nom.title}
                                className="h-12 w-9 shrink-0 rounded object-cover"
                              />
                            ) : (
                              <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded bg-zinc-800 text-[10px] text-zinc-500">
                                无图
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-zinc-100">
                                {nom.title}
                              </div>
                              {nom.subDetail && (
                                <div className="truncate text-xs text-amber-300">
                                  {nom.subDetail}
                                </div>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteNominee(nom.id)}
                            className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-950/50 hover:text-rose-400"
                            title="移除候选"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Manual Add Form */}
                    <form
                      onSubmit={addManualNominee}
                      className="mt-5 space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
                    >
                      <div className="text-xs font-bold text-zinc-300">
                        手动添加正式候选（支持 Bangumi 搜索自动带封面）
                      </div>
                      <AnimeSearchInput
                        value={manualTitle}
                        coverUrl={manualCover}
                        bgmId={manualBgmId}
                        onSelect={(p) => {
                          setManualTitle(p.title);
                          setManualAnimeId(p.animeId ?? null);
                          setManualBgmId(p.bgmId ?? null);
                          setManualCover(p.coverUrl ?? null);
                        }}
                        onClear={() => {
                          setManualTitle("");
                          setManualAnimeId(null);
                          setManualBgmId(null);
                          setManualCover(null);
                        }}
                      />
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          value={manualSubDetail}
                          onChange={(e) => setManualSubDetail(e.target.value)}
                          placeholder="副标题（OP/ED 歌名或单集集数，选填）"
                          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={manualMediaUrl}
                          onChange={(e) => setManualMediaUrl(e.target.value)}
                          placeholder="试听/视频链接（B站/YouTube，选填）"
                          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                      <input
                        type="text"
                        value={manualTagline}
                        onChange={(e) => setManualTagline(e.target.value)}
                        placeholder="入围短评 / 颁奖词（选填）"
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!manualTitle.trim()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        添加到「{currentGroup.award.name}」
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: LIVE RESULTS */}
        {tab === "results" && results && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
              <div className="flex gap-6 text-sm">
                <div>
                  有效选票：
                  <strong className="text-amber-400">
                    {results.totalValidVoters}
                  </strong>
                </div>
                <div>
                  异常拦截票：
                  <strong className="text-rose-400">
                    {results.totalFlaggedVoters}
                  </strong>
                </div>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={includeFlagged}
                  onChange={(e) => setIncludeFlagged(e.target.checked)}
                  className="accent-amber-500"
                />
                预览时包含异常标记选票
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {results.awards.map((award) => (
                <div
                  key={award.awardId}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white">{award.name}</h3>
                    <span className="text-xs text-zinc-500">
                      {award.totalBallotsForAward} 票参与
                    </span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {award.standings.length === 0 ? (
                      <div className="text-xs text-zinc-500">暂无入围候选</div>
                    ) : (
                      award.standings.slice(0, 5).map((s) => (
                        <div
                          key={s.nomineeId}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="truncate text-zinc-200">
                            <span className="mr-1.5 font-mono text-amber-400">
                              #{s.rank}
                            </span>
                            {s.title}
                            {s.subDetail ? ` (${s.subDetail})` : ""}
                          </span>
                          <span className="ml-2 shrink-0 font-mono text-zinc-400">
                            {s.totalPoints}分 · 🥇{s.firstPlaceCount} 🥈
                            {s.secondPlaceCount} 🥉{s.thirdPlaceCount}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: AUDIT */}
        {tab === "audit" && (
          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-800 bg-zinc-950/70 text-zinc-400">
                  <tr>
                    <th className="px-4 py-3">选票 ID</th>
                    <th className="px-4 py-3">设备指纹哈希</th>
                    <th className="px-4 py-3">IP 哈希</th>
                    <th className="px-4 py-3">投票项数</th>
                    <th className="px-4 py-3">状态</th>
                    <th className="px-4 py-3">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {votes.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-zinc-500"
                      >
                        暂无正式选票记录
                      </td>
                    </tr>
                  ) : (
                    votes.map((v) => (
                      <tr key={v.id} className="hover:bg-zinc-900/80">
                        <td className="px-4 py-3 font-mono text-zinc-300">
                          {v.id.slice(0, 10)}...
                        </td>
                        <td className="px-4 py-3 font-mono text-zinc-400">
                          {v.voterHashShort}
                        </td>
                        <td className="px-4 py-3 font-mono text-zinc-400">
                          {v.ipHashShort}
                        </td>
                        <td className="px-4 py-3 text-zinc-300">
                          {v.itemCount} 条排序
                        </td>
                        <td className="px-4 py-3">
                          {v.isFlagged ? (
                            <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-rose-300">
                              异常：{v.flagReason || "人工标记"}
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                              有效
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleVoteFlag(v)}
                              className="rounded border border-zinc-700 px-2 py-1 text-zinc-300 hover:bg-zinc-800"
                            >
                              {v.isFlagged ? "恢复有效" : "标记异常"}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteVote(v.id)}
                              className="rounded border border-rose-900/60 px-2 py-1 text-rose-400 hover:bg-rose-950/60"
                            >
                              删除
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
