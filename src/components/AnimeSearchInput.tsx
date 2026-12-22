"use client";

import { useEffect, useRef, useState } from "react";
import { Search, Loader2, X, Sparkles, Check } from "lucide-react";
import type { AnimeSearchItem } from "@/types/awards";

interface AnimeSearchInputProps {
  value: string;
  coverUrl?: string | null;
  bgmId?: number | null;
  isRazzie?: boolean;
  placeholder?: string;
  onSelect: (item: {
    title: string;
    animeId?: number | null;
    bgmId?: number | null;
    coverUrl?: string | null;
  }) => void;
  onClear: () => void;
}

export function AnimeSearchInput({
  value,
  coverUrl,
  bgmId,
  isRazzie = false,
  placeholder = "输入番剧名搜索 Bangumi，或直接手填...",
  onSelect,
  onClear,
}: AnimeSearchInputProps) {
  const [query, setQuery] = useState(value);
  const [only2026, setOnly2026] = useState(true);
  const [results, setResults] = useState<AnimeSearchItem[]>([]);
  const [source, setSource] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/anime/search?q=${encodeURIComponent(trimmed)}&only2026=${
            only2026 ? "1" : "0"
          }`
        );
        if (res.ok) {
          const data = (await res.json()) as {
            source: string;
            items: AnimeSearchItem[];
          };
          setResults(data.items || []);
          setSource(data.source || "");
        }
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, only2026, open]);

  const focusRing = isRazzie
    ? "focus-within:border-fuchsia-400/70 focus-within:bg-fuchsia-950/30 focus-within:ring-2 focus-within:ring-fuchsia-500/20"
    : "focus-within:border-amber-400/70 focus-within:bg-amber-950/20 focus-within:ring-2 focus-within:ring-amber-400/15";

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex items-center gap-2.5 rounded-xl border border-white/[0.1] bg-black/45 px-3.5 py-2.5 backdrop-blur-md transition ${focusRing}`}
      >
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={value}
            className="h-9 w-7 shrink-0 rounded-md object-cover shadow-md ring-1 ring-white/20"
          />
        ) : (
          <Search
            className={`h-4 w-4 shrink-0 ${
              isRazzie ? "text-fuchsia-400/70" : "text-amber-400/70"
            }`}
          />
        )}

        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            setOpen(true);
            onSelect({
              title: next,
              animeId: null,
              bgmId: null,
              coverUrl: null,
            });
          }}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm font-medium text-white placeholder:font-normal placeholder:text-zinc-500 focus:outline-none"
        />

        {loading && (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-400" />
        )}

        {bgmId && !loading && (
          <span className="hidden shrink-0 items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 sm:inline-flex">
            <Check className="h-2.5 w-2.5" />
            BGM
          </span>
        )}

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setResults([]);
              onClear();
            }}
            className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
            title="清空"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-2xl border border-white/15 bg-[#0c0c13]/98 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.95)] backdrop-blur-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.08] bg-white/[0.02] px-3.5 py-2 text-[11px] text-zinc-400">
            <span className="flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              {source === "bangumi"
                ? "Bangumi 实时联想"
                : source === "local_fallback"
                ? "本地缓存搜索"
                : "正在检索"}
            </span>
            <label className="flex cursor-pointer items-center gap-1.5 text-zinc-300 select-none">
              <input
                type="checkbox"
                checked={only2026}
                onChange={(e) => setOnly2026(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-amber-500"
              />
              <span>仅限 2026 年</span>
            </label>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
            {results.length > 0 ? (
              results.map((item, idx) => (
                <button
                  key={`${item.bgmId ?? "local"}-${idx}`}
                  type="button"
                  onClick={() => {
                    onSelect({
                      title: item.titleCn,
                      animeId: item.id ?? null,
                      bgmId: item.bgmId ?? null,
                      coverUrl: item.coverUrl ?? null,
                    });
                    setQuery(item.titleCn);
                    setOpen(false);
                  }}
                  className="group flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-amber-400/[0.08]"
                >
                  {item.coverUrl ? (
                    <img
                      src={item.coverUrl}
                      alt={item.titleCn}
                      className="h-14 w-10 shrink-0 rounded-lg object-cover shadow-md ring-1 ring-white/15 transition group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-[10px] text-zinc-500">
                      无图
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-zinc-100 group-hover:text-amber-200">
                      {item.titleCn}
                    </div>
                    {item.titleJp && item.titleJp !== item.titleCn && (
                      <div className="mt-0.5 truncate text-xs text-zinc-400">
                        {item.titleJp}
                      </div>
                    )}
                    {item.airDate && (
                      <div className="mt-1 inline-block rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-zinc-400">
                        首播 {item.airDate}
                      </div>
                    )}
                  </div>
                </button>
              ))
            ) : !loading ? (
              <div className="px-4 py-4 text-xs leading-relaxed text-zinc-400">
                未在 {only2026 ? "2026 年 " : ""}Bangumi 找到匹配条目。你可以取消勾选「仅限 2026 年」，或直接保留手填名称
                <span className="mx-1 font-semibold text-amber-200">
                  「{query.trim()}」
                </span>
                提交。
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
