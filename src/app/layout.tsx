import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "2026 年度日漫颁奖典礼 | ANIME AWARDS 2026",
  description:
    "2026 年度日本动画颁奖典礼 —— 自由提名、Top 3 排序加权投票与年度大雷清算。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="min-h-screen bg-[#06060a] text-zinc-100 antialiased selection:bg-amber-400/30 selection:text-amber-200">
        {children}
      </body>
    </html>
  );
}
