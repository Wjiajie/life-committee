import type { Metadata, Viewport } from "next";
import { GlobalOverlays } from "@/components/GlobalOverlays";
import { RecursivePreviewProvider } from "@/components/RecursivePreviewProvider";
import { RoundtableDeskTray } from "@/components/RoundtableDeskTray";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ToastHost } from "@/components/ToastHost";
import {
  loadArticles,
  loadAuthors,
  loadDilemmas,
  loadTags,
} from "@/lib/data";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const viewport: Viewport = {
  colorScheme: "light dark",
};

export async function generateMetadata(): Promise<Metadata> {
  const [authors, articles, { groups }] = await Promise.all([
    loadAuthors(),
    loadArticles(),
    loadDilemmas(),
  ]);
  const dilemmaCount = groups.reduce((sum, g) => sum + g.dilemmas.length, 0);

  return {
    title: {
      default: "LifeCommittee · 人生董事会",
      template: "%s · LifeCommittee",
    },
    description: `LifeCommittee（人生董事会）收录 ${authors.length} 位跨领域思想者与 ${articles.length} 篇经得起时间检验的深度长文，覆盖 ${dilemmaCount} 项人生与 AI 时代核心交战区困境。集成古典思想星盘、7 席圆桌辩论 Prompt 生成、两层递归预览与纯本地数据备份。`,
    icons: {
      icon: [
        { url: "/favicon.svg", type: "image/svg+xml" },
        { url: "/favicon.ico", sizes: "any" },
      ],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [authors, articles, { groups }, tags] = await Promise.all([
    loadAuthors(),
    loadArticles(),
    loadDilemmas(),
    loadTags(),
  ]);
  const dilemmaCount = groups.reduce((sum, g) => sum + g.dilemmas.length, 0);

  return (
    <html lang="zh-Hans" suppressHydrationWarning className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;600;700;900&display=swap"
        />
        <link
          rel="preload"
          href="/fonts/great-vibes-wordmark.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-bg text-text">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[6px] focus:bg-text focus:px-3.5 focus:py-2 focus:text-sm focus:text-bg"
        >
          跳到主要内容
        </a>
        <RecursivePreviewProvider>
          <SiteHeader authorCount={authors.length} />
          <GlobalOverlays
            memberCount={authors.length}
            articleCount={articles.length}
            dilemmaCount={dilemmaCount}
            tagCount={tags.length}
          />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <RoundtableDeskTray />
          <ToastHost />
        </RecursivePreviewProvider>
      </body>
    </html>
  );
}
