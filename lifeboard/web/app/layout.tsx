import type { Metadata, Viewport } from "next";
import { BackupCenterDialog } from "@/components/BackupCenterDialog";
import { CommandSearch } from "@/components/CommandSearch";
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
      default: "人生董事会 · Life Committee",
      template: "%s · 人生董事会",
    },
    description: `收录 ${authors.length} 位高半衰期思想者与 ${articles.length} 篇深度长文，覆盖 ${dilemmaCount} 项人生与 AI 时代核心交战区困境。集成科幻思想星图（星域/交战区）、7 席圆桌辩论 Prompt 生成、两层递归预览与纯本地数据备份。`,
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
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-bg text-text">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[3px] focus:bg-accent focus:px-3 focus:py-2 focus:text-sm focus:text-accent-fg"
        >
          跳到主要内容
        </a>
        <RecursivePreviewProvider>
          <SiteHeader authorCount={authors.length} />
          <CommandSearch
            memberCount={authors.length}
            articleCount={articles.length}
            dilemmaCount={dilemmaCount}
            tagCount={tags.length}
          />
          <BackupCenterDialog />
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
