import Link from "next/link";
import { CopyBlock } from "@/components/CopyBlock";
import { HomeGalleryTabs } from "@/components/HomeGalleryTabs";
import { HomeStarAtlasSection } from "@/components/HomeStarAtlasSection";
import {
  IconArrowRight,
  IconAtlas,
  IconDilemmaGroup,
  IconRoundtable,
  IconSpark,
  IconZone,
} from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { ReadToggle } from "@/components/ReadToggle";
import { SerendipityCard } from "@/components/SerendipityCard";
import { SmartLink } from "@/components/SmartLink";
import {
  loadArticleTimelineItems,
  loadAuthors,
  loadDilemmaMap,
  loadDilemmas,
  loadTags,
  toAtlasMemberNode,
  toMemberMiniCard,
} from "@/lib/data";
import { formatArticleDate, padIndex, readingMinutes } from "@/lib/format";

const CLI_INSTALL = "npx skills add Wjiajie/life-committee --skill life-committee";

const HERO_QUICK_DILEMMAS = ["ai-shift", "deciding", "lost", "plateau", "venture"];

export default async function HomePage() {
  const [{ groups }, authors, articles, dilemmaMap, tags] =
    await Promise.all([
      loadDilemmas(),
      loadAuthors(),
      loadArticleTimelineItems(),
      loadDilemmaMap(),
      loadTags(),
    ]);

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
  const dilemmaTotal = groups.reduce((sum, g) => sum + g.dilemmas.length, 0);

  const dilemmaPreview = new Map<
    string,
    { count: number; samples: typeof authors }
  >();
  for (const g of groups) {
    for (const d of g.dilemmas) {
      const matched = authors
        .filter((a) => a.primary_dilemmas.includes(d.id))
        .sort(
          (x, y) =>
            Number(y.featured) - Number(x.featured) ||
            Number(Boolean(y.avatar)) - Number(Boolean(x.avatar)) ||
            y.article_count - x.article_count,
        );
      dilemmaPreview.set(d.id, {
        count: matched.length,
        samples: matched.slice(0, 3),
      });
    }
  }

  const featured = authors
    .filter((a) => a.featured)
    .sort((a, b) => b.article_count - a.article_count || a.id.localeCompare(b.id))
    .slice(0, 8)
    .map(toMemberMiniCard);

  const oneEssayAuthors = authors.filter((a) => a.article_count === 1);
  const oneEssayGems = oneEssayAuthors
    .filter((a) => a.avatar && a.quote_hook)
    .sort((a, b) => a.id.localeCompare(b.id))
    .slice(0, 8)
    .map(toMemberMiniCard);

  const latestArticles = articles.slice(0, 6);
  const quickDilemmas = HERO_QUICK_DILEMMAS.map((id) => dilemmaMap[id]).filter(
    Boolean,
  );

  return (
    <div className="mx-auto max-w-6xl px-5">
      {/* Hero：12 栏非对称认知校准对页 */}
      <section className="grid gap-10 border-b border-border py-10 lg:grid-cols-12 lg:items-start lg:py-14">
        <div className="lg:col-span-7">
          <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
            THOUGHT ATLAS & ROUNDTABLE · {authors.length} THINKERS · {articles.length} ESSAYS
          </p>
          <h1 className="hero-title mt-3.5 font-bold text-text">
            在思想星海中校准坐标，
            <br />
            召集你的 7 席人生董事会。
          </h1>
          <p className="prose-copy mt-4 text-[0.98rem] text-text-2">
            精选跨时代与 AI 时代高半衰期长文，助你校准坐标、独立推演。
          </p>

          {/* 快捷交战区胶囊 */}
          {quickDilemmas.length ? (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {quickDilemmas.map((d) => (
                <SmartLink
                  key={d.id}
                  href={`/atlas/?zone=${encodeURIComponent(d.id)}`}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-[3px] border border-border bg-surface px-2.5 py-1 text-xs font-medium text-text no-underline transition-colors hover:border-accent hover:text-accent"
                >
                  <IconZone size={12} className="text-accent" />
                  <span>{d.name}</span>
                </SmartLink>
              ))}
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a href="#star-atlas" className="btn-primary gap-1.5">
              <IconAtlas size={15} />
              <span>进入思想星图</span>
            </a>
            <Link href="/board/" className="btn-ghost gap-1.5">
              <IconRoundtable size={15} />
              <span>7 席圆桌</span>
            </Link>
            <Link
              href="/members/"
              className="inline-flex min-h-10 items-center gap-1 px-2 text-sm text-text-2 underline decoration-border underline-offset-4 hover:text-accent hover:decoration-accent"
            >
              <span>委员会图谱</span>
              <IconArrowRight size={14} />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <SerendipityCard
            initialPool={serendipitySeedPool}
            dilemmaNames={dilemmaNames}
          />
        </div>
      </section>

      {/* 01 思想星图 */}
      <section id="star-atlas" className="border-b border-border py-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
              01 / STAR ATLAS
            </p>
            <h2 className="font-serif-display mt-1 inline-flex items-center gap-2.5 text-2xl font-bold tracking-tight text-text sm:text-3xl">
              <IconAtlas size={22} className="text-accent" />
              <span>思想星图</span>
              <span className="font-mono-num rounded-[2px] bg-surface-2 px-2 py-0.5 text-xs font-normal text-text-3">
                {authors.length}
              </span>
            </h2>
          </div>
          <Link
            href="/atlas/"
            className="inline-flex items-center gap-1 text-xs font-medium text-accent no-underline hover:underline underline-offset-4"
          >
            <span>全屏打开</span>
            <IconArrowRight size={13} />
          </Link>
        </div>

        <HomeStarAtlasSection
          groups={groups}
          tags={tags}
          totalMembers={authors.length}
        />
      </section>

      {/* 02 最新收录 */}
      <section className="border-b border-border py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono-num text-xs tracking-[0.14em] text-text-3">
              02 / LATEST ESSAYS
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
                className="cv-row grid grid-cols-1 gap-3 py-5 md:grid-cols-12 md:items-start"
              >
                <div className="flex flex-wrap items-center gap-2 md:col-span-3 md:flex-col md:items-start md:gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-sm font-medium text-text">
                      {dateInfo.text}
                    </span>
                    {art.is_signature ? (
                      <span className="rounded-[2px] bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-accent-soft-text">
                        代表篇
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-text-3">
                    <span className="font-mono-num">
                      {readingMinutes(art.est_minutes, art.char_count)}
                    </span>
                    <span>·</span>
                    {art.author_ids.map((aid) => (
                      <PreviewTrigger
                        key={aid}
                        target={{ kind: "author", id: aid }}
                        className="text-text-2"
                      >
                        {authorNames[aid] || aid}
                      </PreviewTrigger>
                    ))}
                  </div>
                </div>

                <div className="flex min-w-0 flex-col gap-2 md:col-span-9">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                    <h3 className="min-w-0 flex-1 text-base font-semibold leading-snug text-text">
                      <PreviewTrigger
                        target={{ kind: "article", id: art.id }}
                        className="font-serif-display text-[1.04rem] font-bold text-text"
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
                    <ReadToggle articleId={art.id} title={art.title} />
                  </div>

                  {art.mental_models.length ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {art.mental_models.map((m) => (
                        <PreviewTrigger
                          key={m}
                          target={{
                            kind: "model",
                            id: m,
                            sourceArticleId: art.id,
                          }}
                          asChip
                        >
                          {m}
                        </PreviewTrigger>
                      ))}
                    </div>
                  ) : null}

                  {art.decision_scenarios.length ? (
                    <p className="text-xs leading-relaxed text-text-2">
                      <span className="font-medium text-text">适用场景：</span>
                      {art.decision_scenarios[0]}
                    </p>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 03 15 座交战区困境专题馆 */}
      <section id="dilemmas" className="py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono-num text-xs tracking-[0.14em] text-text-3">
              03 / CONTESTED ZONES · 交战区困境馆
            </p>
            <h2 className="font-serif-display mt-1 text-2xl font-bold tracking-tight text-text sm:text-3xl">
              {dilemmaTotal} 座交战区专题馆
            </h2>
          </div>
          <Link
            href="/dilemmas/"
            className="text-xs text-text-2 no-underline hover:text-accent"
          >
            查看全部总览 →
          </Link>
        </div>

        <div className="mt-8 space-y-10">
          {groups.map((group, gIdx) => (
            <div key={group.id}>
              <div className="mb-4 flex items-center gap-2.5">
                <IconDilemmaGroup
                  groupId={group.id}
                  size={16}
                  className="text-accent"
                />
                <span className="font-mono-num text-xs text-text-3">
                  {padIndex(gIdx + 1)}
                </span>
                <h3 className="text-sm font-semibold text-text">{group.name}</h3>
                <span className="h-px flex-1 bg-border" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {group.dilemmas.map((d) => {
                  const info = dilemmaPreview.get(d.id);
                  return (
                    <SmartLink
                      key={d.id}
                      href={`/dilemmas/${d.id}/`}
                      className="group flex flex-col justify-between rounded-[3px] border border-border bg-surface p-4 no-underline transition-colors hover:border-accent"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-serif-display text-base font-bold text-text transition-colors group-hover:text-accent">
                            {d.name}
                          </span>
                          <span className="font-mono-num text-xs text-text-3">
                            {info?.count ?? 0} 位
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-text-2">
                          {d.example}
                        </p>
                      </div>

                      {info?.samples.length ? (
                        <div className="mt-4 flex items-center justify-between border-t border-border/80 pt-3">
                          <div className="flex -space-x-2">
                            {info.samples.map((s) => (
                              <Mark
                                key={s.id}
                                mark={s.mark}
                                avatar={s.avatar}
                                variant="circle"
                                size={24}
                                className="ring-2 ring-surface"
                              />
                            ))}
                          </div>
                          <span className="text-xs text-text-3 transition-colors group-hover:text-accent">
                            进入交战区 →
                          </span>
                        </div>
                      ) : null}
                    </SmartLink>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 04 精选人物卷宗 */}
      <section className="border-t border-border py-14">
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

      {/* 05 AI Skill 接入 */}
      <section className="border-t border-border py-14">
        <div className="rounded-[3px] border border-border bg-surface p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="min-w-0 lg:col-span-6">
              <p className="font-mono-num inline-flex items-center gap-1.5 text-xs tracking-[0.14em] text-accent">
                <IconSpark size={13} />
                <span>05 / AGENT SKILL</span>
              </p>
              <h2 className="font-serif-display mt-2 text-2xl font-bold tracking-tight text-text sm:text-3xl">
                接入你的 AI 客户端
              </h2>
              <p className="prose-copy mt-2.5 text-sm text-text-2">
                把圆桌 Prompt 或公开仓库 Skill 交给任意 AI 助手，直接基于档案展开推演。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/board/" className="btn-primary gap-1.5">
                  <IconRoundtable size={15} />
                  <span>董事会圆桌</span>
                </Link>
                <Link href="/skill/" className="btn-ghost gap-1.5">
                  <IconSpark size={14} />
                  <span>Skill 指南</span>
                </Link>
              </div>
            </div>

            <div className="min-w-0 space-y-4 lg:col-span-6">
              <CopyBlock
                label="CLI 一键安装"
                content={CLI_INSTALL}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { step: "01", title: "召集 1–7 席", icon: IconRoundtable },
                  { step: "02", title: "动态分阵营", icon: IconAtlas },
                  { step: "03", title: "交锋与推演", icon: IconSpark },
                ].map(({ step, title, icon: StepIcon }) => (
                  <div
                    key={step}
                    className="rounded-[3px] bg-surface-2 px-3.5 py-3"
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
  );
}
