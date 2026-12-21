import Link from "next/link";
import { CopyBlock } from "@/components/CopyBlock";
import { HomeCinematicHero } from "@/components/home/HomeCinematicHero";
import { HomeDilemmasShowcase } from "@/components/home/HomeDilemmasShowcase";
import { HomeHighlightsReel } from "@/components/home/HomeHighlightsReel";
import { HomePortraitRibbon } from "@/components/home/HomePortraitRibbon";
import { HomeRoundtableLab } from "@/components/home/HomeRoundtableLab";
import { HomeGalleryTabs } from "@/components/HomeGalleryTabs";
import { HomeStarAtlasSection } from "@/components/HomeStarAtlasSection";
import {
  IconArrowRight,
  IconAtlas,
  IconRoundtable,
  IconSpark,
} from "@/components/Icons";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { ReadToggle } from "@/components/ReadToggle";
import { SerendipityCard } from "@/components/SerendipityCard";
import { buildHomeShowcaseData } from "@/lib/home-showcase";
import {
  loadArticleTimelineItems,
  loadAuthors,
  loadDilemmaMap,
  loadDilemmas,
  loadTags,
  toAtlasMemberNode,
  toMemberMiniCard,
} from "@/lib/data";
import { formatArticleDate, readingMinutes } from "@/lib/format";

const CLI_INSTALL = "npx skills add Wjiajie/life-committee --skill life-committee";

export default async function HomePage() {
  const [{ groups }, authors, articles, dilemmaMap, tags] =
    await Promise.all([
      loadDilemmas(),
      loadAuthors(),
      loadArticleTimelineItems(),
      loadDilemmaMap(),
      loadTags(),
    ]);

  const showcase = buildHomeShowcaseData({
    authors,
    groups,
    articleCount: articles.length,
    tagCount: tags.length,
  });

  // 仅在首屏 SSR 序列化少量精选偶遇池（12 位），完整 382 位池由共享客户端索引按需复用
  const serendipitySeedPool = [
    ...authors.filter((a) => a.featured && a.avatar),
    ...authors.filter((a) => !(a.featured && a.avatar)),
  ]
    .slice(0, 12)
    .map(toAtlasMemberNode);

  const dilemmaNames = Object.fromEntries(
    Object.entries(dilemmaMap).map(([id, d]) => [id, d.name]),
  );
  const authorNames = Object.fromEntries(authors.map((a) => [a.id, a.name]));

  const featured = authors
    .filter((a) => a.featured)
    .sort((a, b) => b.article_count - a.article_count || a.id.localeCompare(b.id))
    .slice(0, 4)
    .map(toMemberMiniCard);

  const oneEssayAuthors = authors.filter((a) => a.article_count === 1);
  const oneEssayGems = oneEssayAuthors
    .filter((a) => a.avatar && a.quote_hook)
    .sort((a, b) => a.id.localeCompare(b.id))
    .slice(0, 4)
    .map(toMemberMiniCard);

  const latestArticles = articles.slice(0, 4);

  return (
    <div>
      {/* 第 1 幕 · 电影感开幕舞台 + 即时情景切换 */}
      <HomeCinematicHero
        scenarios={showcase.scenarios}
        backdropMembers={showcase.heroBackdropMembers}
        stats={showcase.stats}
      />

      {/* 第 2 幕 · 核心亮点横滑故事剧场（对标 Apple Highlights + 悬浮毛玻璃胶囊） */}
      <HomeHighlightsReel
        stats={showcase.stats}
        portraitSamples={showcase.highlightPortraitSamples}
      />

      {/* 第 3 幕 · 交互式圆桌沙盘实验室（对标 Apple Product Viewer） */}
      <HomeRoundtableLab scenarios={showcase.scenarios} />

      {/* 第 4 幕 · 深空换幕沉浸星图 */}
      <section id="star-atlas" className="home-cosmos-band py-14 sm:py-18">
        <div className="mx-auto max-w-6xl px-5">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-700/70 pb-4">
            <div>
              <p className="font-mono-num text-xs tracking-[0.14em] text-sky-300">
                ACT 04 / STAR ATLAS · 深空星海
              </p>
              <h2 className="font-serif-display mt-1.5 inline-flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-50 sm:text-4xl">
                <IconAtlas size={24} className="text-sky-300" />
                <span>思想星图</span>
                <span className="font-mono-num rounded-[2px] border border-slate-700/80 bg-slate-900/90 px-2 py-0.5 text-xs font-normal text-sky-200">
                  {authors.length}
                </span>
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                翻过纸页，步入思想星海。在 6 大知识星域与 {showcase.stats.dilemmaCount} 项现实议题中，循着脉络发现同频与互补的视角。
              </p>
            </div>
            <Link
              href="/atlas/"
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-slate-900/80 px-4 py-2 text-xs font-medium text-sky-200 no-underline transition-colors hover:border-sky-300 hover:text-white"
            >
              <span>全屏进入星图</span>
              <IconArrowRight size={13} />
            </Link>
          </div>

          <HomeStarAtlasSection
            groups={groups}
            tags={tags}
            totalMembers={authors.length}
          />
        </div>
      </section>

      {/* 第 5 幕 A · 聚焦交战区 Bento 探索器 */}
      <HomeDilemmasShowcase groups={showcase.dilemmaGroups} />

      {/* 第 5 幕 B · 银盐肖像画廊带 + 今日思想签 */}
      <section className="reveal-on-scroll border-b border-border py-14 sm:py-16">
        <div className="mx-auto grid max-w-6xl gap-5 px-5 lg:grid-cols-12 lg:items-stretch">
          <div className="min-w-0 lg:col-span-7">
            <HomePortraitRibbon
              members={showcase.portraitRibbonMembers}
              totalCount={showcase.stats.authorCount}
            />
          </div>
          <div className="min-w-0 lg:col-span-5">
            <SerendipityCard
              initialPool={serendipitySeedPool}
              dilemmaNames={dilemmaNames}
              priority={false}
            />
          </div>
        </div>
      </section>

      {/* 第 5 幕 C · 精简编辑部近作速览 + 精选人物卷宗（单行 4 卡） */}
      <div className="mx-auto max-w-6xl px-5">
        <section className="reveal-on-scroll border-b border-border py-12">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="font-mono-num text-xs tracking-[0.14em] text-text-3">
                LATEST ESSAYS · 编辑部近作速览
              </p>
              <h2 className="font-serif-display mt-1 text-2xl font-bold tracking-tight text-text sm:text-3xl">
                最新收录
              </h2>
            </div>
            <Link
              href="/articles/"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent no-underline hover:underline underline-offset-4"
            >
              <span>全部 {articles.length} 篇</span>
              <IconArrowRight size={13} />
            </Link>
          </div>

          <div className="divide-y divide-border border-b border-border">
            {latestArticles.map((art) => {
              const dateInfo = formatArticleDate(art.published_at, art.date_status);
              return (
                <article
                  key={art.id}
                  className="cv-row grid grid-cols-1 gap-2.5 py-4 md:grid-cols-12 md:items-center"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-text-3 md:col-span-3">
                    <span className="font-mono-num text-sm font-medium text-text">
                      {dateInfo.text}
                    </span>
                    <span className="font-mono-num">
                      · {readingMinutes(art.est_minutes, art.char_count)}
                    </span>
                    {art.is_signature ? (
                      <span className="rounded-[2px] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] font-medium text-accent-soft-text">
                        代表篇
                      </span>
                    ) : null}
                  </div>

                  <div className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between md:col-span-9">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold leading-snug text-text">
                        <PreviewTrigger
                          target={{ kind: "article", id: art.id }}
                          className="font-serif-display text-[1.02rem] font-bold text-text"
                        >
                          {art.title}
                        </PreviewTrigger>
                        {art.url ? (
                          <a
                            href={art.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-2 inline-flex items-center rounded-[2px] border border-border bg-surface px-1.5 py-0.5 align-middle text-[11px] font-normal text-text-2 no-underline hover:border-accent hover:text-accent"
                          >
                            原文 ↗
                          </a>
                        ) : null}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-3">
                        {art.author_ids.map((aid) => (
                          <PreviewTrigger
                            key={aid}
                            target={{ kind: "author", id: aid }}
                            className="text-text-2"
                          >
                            {authorNames[aid] || aid}
                          </PreviewTrigger>
                        ))}
                        {art.mental_models[0] ? (
                          <>
                            <span>·</span>
                            <PreviewTrigger
                              target={{
                                kind: "model",
                                id: art.mental_models[0],
                                sourceArticleId: art.id,
                              }}
                              asChip
                            >
                              {art.mental_models[0]}
                            </PreviewTrigger>
                          </>
                        ) : null}
                      </div>
                    </div>
                    <ReadToggle articleId={art.id} title={art.title} />
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="reveal-on-scroll py-14">
          <HomeGalleryTabs
            featured={featured}
            oneEssayGems={oneEssayGems}
            dilemmaNames={dilemmaNames}
            oneEssayCount={oneEssayAuthors.length}
            totalAuthors={authors.length}
          />
          <div className="mt-10 text-center">
            <Link href="/members/" className="btn-ghost">
              探索全部 {authors.length} 位委员会图谱 →
            </Link>
          </div>
        </section>

        {/* 第 5 幕 D · AI Skill 接入与收口 */}
        <section className="reveal-on-scroll border-t border-border py-14">
          <div className="rounded-[8px] border border-border bg-surface p-6 sm:p-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-6">
                <p className="font-mono-num inline-flex items-center gap-1.5 text-xs tracking-[0.14em] text-accent">
                  <IconSpark size={13} />
                  <span>ACT 05 / AGENT SKILL</span>
                </p>
                <h2 className="font-serif-display mt-2 text-2xl font-bold tracking-tight text-text sm:text-3xl">
                  将完整文献库接入你的 AI 助手
                </h2>
                <p className="prose-copy mt-2.5 text-sm text-text-2">
                  导出圆桌 Prompt 或安装零依赖 Skill，基于真实档案与日期倒序展开独立推演。
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/board/" className="btn-primary gap-1.5">
                    <IconRoundtable size={15} />
                    <span>打开 7 席圆桌</span>
                  </Link>
                  <Link href="/skill/" className="btn-ghost gap-1.5">
                    <IconSpark size={14} />
                    <span>Skill 指南</span>
                  </Link>
                </div>
              </div>

              <div className="min-w-0 space-y-4 lg:col-span-6">
                <CopyBlock label="CLI 一键安装" content={CLI_INSTALL} />
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { step: "01", title: "召集 1–7 席", icon: IconRoundtable },
                    { step: "02", title: "动态分阵营", icon: IconAtlas },
                    { step: "03", title: "交锋与推演", icon: IconSpark },
                  ].map(({ step, title, icon: StepIcon }) => (
                    <div
                      key={step}
                      className="rounded-[4px] bg-surface-2 px-3.5 py-3"
                    >
                      <div className="flex items-center justify-between text-accent">
                        <span className="font-mono-num text-xs">{step}</span>
                        <StepIcon size={14} />
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-text">
                        {title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
