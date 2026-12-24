import type { Metadata } from "next";
import Link from "next/link";
import { BrandIcon, BrandWordmark } from "@/components/BrandIdentity";
import { loadArticles, loadAuthors, loadDilemmas, loadTags } from "@/lib/data";

export const metadata: Metadata = {
  title: "关于与版权",
  description: "关于 LifeCommittee（人生董事会）的定位、双端架构、数据策展方法与版权底线。",
};

export default async function AboutPage() {
  const [authors, articles, { groups }, tags] = await Promise.all([
    loadAuthors(),
    loadArticles(),
    loadDilemmas(),
    loadTags(),
  ]);
  const dilemmaCount = groups.reduce((sum, g) => sum + g.dilemmas.length, 0);

  return (
    <article className="mx-auto max-w-2xl px-5 pb-16 pt-12">
      <header className="border-b border-border pb-7">
        <div className="flex items-center gap-3">
          <BrandIcon size={32} />
          <BrandWordmark variant="header" />
        </div>
        <h1 className="font-serif-display mt-4 text-3xl font-bold tracking-[0.04em] text-text sm:text-4xl">
          关于人生董事会
        </h1>
      </header>

      <div className="prose-copy mt-8 space-y-6 text-[0.98rem] text-text">
        <p>
          LifeCommittee（人生董事会）围绕「帮助遇到决策困难的人重新找到定位、锻炼独立思维能力」而策展：将经全量定位审计与源站核验后留存的{" "}
          {authors.length} 位思想者与 {articles.length} 篇高半衰期长文，按{" "}
          {dilemmaCount} 项人生与 AI 时代核心困境及 {tags.length}{" "}
          个受控思维标签整理成一座安静、优雅、可漫游的思想星盘与书阁。昼为宣纸书阁，夜为烛光天文台。
        </p>

        <h2 className="font-serif-display pt-2 text-xl font-semibold text-text">
          为什么是「纯静态网站 + Agent Skill」？
        </h2>
        <p className="text-text-2">
          本站刻意不引入账号系统、云端数据库、广告或站内聊天框。静态网站专注于策展、日期严格倒序时间线与自由探索，终点永远是让你点击外链、去读作者的原文；当你需要结合自身具体处境寻找建议时，可以通过配套的{" "}
          <Link
            href="/skill/"
            className="text-text underline underline-offset-4 hover:text-accent"
          >
            life-committee Skill
          </Link>
          ，在你自己的 AI 客户端里直接从公开仓库拉取这份真实档案并展开深度推演。
        </p>

        <h2 className="font-serif-display pt-2 text-xl font-semibold text-text">
          数据来源与版权底线
        </h2>
        <p className="text-text-2">
          本站不发布、不托管任何文章正文，仅展示公开的作者姓名、我们原创撰写的简介、思维模型提炼与决策适用场景，以及指向公开原文出处与作者主站点的外部链接。所有外链文章的版权归原作者及原发布方所有。
        </p>

        <h2 className="font-serif-display pt-2 text-xl font-semibold text-text">
          隐私说明
        </h2>
        <p className="text-text-2">
          本站不收集任何个人信息，不加载第三方统计脚本，不发起任何后端存储请求。你在{" "}
          <Link
            href="/board/"
            className="text-text underline underline-offset-4 hover:text-accent"
          >
            董事会圆桌
          </Link>{" "}
          中保存的圆桌席位（上限 7 席）、候补收藏、已读/待读记录、讨论议题、私密备忘以及主题与交互偏好，均仅存储在当前设备的浏览器本地缓存中，并支持随时导出标准 JSON 备份文件至本地设备或从备份文件离线恢复。
        </p>
      </div>
    </article>
  );
}
