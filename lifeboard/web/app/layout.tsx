import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "人生董事会 · Life Committee",
    template: "%s · 人生董事会",
  },
  description:
    "收录 438 位认真思考过工作、决策与人生的思想者与 591 篇长文索引。自由漫游原文，或通过配套 AI Skill 为你的困境召集董事会。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hans" className="h-full">
      <body className="flex min-h-full flex-col bg-paper text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[2px] focus:bg-cinnabar focus:px-3 focus:py-2 focus:text-sm focus:text-paper"
        >
          跳到主要内容
        </a>
        <div className="paper-grain" aria-hidden="true" />
        <SiteHeader />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
