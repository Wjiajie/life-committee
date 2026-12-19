import Link from "next/link";
import { CopyBlock } from "@/components/CopyBlock";
import { HomeGalleryTabs } from "@/components/HomeGalleryTabs";
import { Mark } from "@/components/Mark";
import { ReadToggle } from "@/components/ReadToggle";
import { SerendipityCard } from "@/components/SerendipityCard";
import {
  loadArticleTimelineItems,
  loadAuthors,
  loadDilemmaMap,
  loadDilemmas,
  loadTags,
  toMemberCard,
} from "@/lib/data";
import { formatArticleDate, padIndex, readingMinutes } from "@/lib/format";

const CLI_INSTALL = "npx skills add Wjiajie/life-committee --skill life-committee";

const HERO_QUICK_DILEMMAS = ["ai-shift", "deciding", "lost", "plateau", "venture"];

export default async function HomePage() {
  const [{ groups }, authors, articles, dilemmaMap, tags] = await Promise.all([
    loadDilemmas(),
    loadAuthors(),
    loadArticleTimelineItems(),
    loadDilemmaMap(),
    loadTags(),
  ]);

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
    .map(toMemberCard);

  const oneEssayAuthors = authors.filter((a) => a.article_count === 1);
  const oneEssayGems = oneEssayAuthors
    .filter((a) => a.avatar && a.quote_hook)
    .sort((a, b) => a.id.localeCompare(b.id))
    .slice(0, 8)
    .map(toMemberCard);

  const serendipityPool = [
    ...authors.filter((a) => a.featured && a.avatar),
    ...authors.filter((a) => !(a.featured && a.avatar)),
  ].map(toMemberCard);

  const latestArticles = articles.slice(0, 5);
  const quickDilemmas = HERO_QUICK_DILEMMAS.map((id) => dilemmaMap[id]).filter(
    Boolean,
  );

  return (
    <div className="mx-auto max-w-6xl px-5">
      {/* Hero：12 栏非对称认知校准对页 */}
      <section className="grid gap-10 border-b border-border py-12 lg:grid-cols-12 lg:items-start lg:py-16">
        <div className="lg:col-span-7">
          <p className="font-mono-num text-xs tracking-[0.14em] text-text-3">
            COGNITIVE CALIBRATION · {authors.length} THINKERS · {articles.length} ESSAYS
          </p>
          <h1 className="hero-title mt-4 font-semibold text-text">
            在喧嚣与变局中，
            <br />
            校准你的思考坐标系。
          </h1>
          <p className="prose-copy mt-5 text-base text-text-2">
            围绕「找到个人定位与锻炼独立思维」策展的纯静态档案库。精选 {authors.length}{" "}
            位长期主义思想者与 {articles.length} 篇高半衰期经典及 AI 时代深度长文，覆盖{" "}
            {dilemmaTotal} 项真实困境与 {tags.length} 个受控思维标签。
          </p>

          {/* 直达当前困境胶囊 */}
          {quickDilemmas.length ? (
            <div className="mt-6 space-y-2.5">
              <p className="font-mono-num text-xs text-text-3">
                直达当前困境：
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {quickDilemmas.map((d) => (
                  <Link
                    key={d.id}
                    href={`/dilemmas/${d.id}/`}
                    className="inline-flex min-h-9 items-center rounded-[3px] border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text no-underline transition-colors hover:border-accent hover:text-accent"
                  >
                    {d.name} →
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/articles/" className="btn-primary">
              进入文章时间线
            </Link>
            <a href="#dilemmas" className="btn-ghost">
              按困境找定位
            </a>
            <Link
              href="/members/"
              className="inline-flex min-h-10 items-center px-2 text-sm text-text-2 underline decoration-border underline-offset-4 hover:text-accent hover:decoration-accent"
            >
              漫游全部 {authors.length} 位委员 →
            </Link>
          </div>

          <p className="mt-6 text-xs text-text-3">
            提示：随时按{" "}
            <kbd className="font-mono-num rounded-[2px] border border-border bg-surface px-1.5 py-0.5 text-xs text-text-2">
              Ctrl K
            </kbd>{" "}
            或{" "}
            <kbd className="font-mono-num rounded-[2px] border border-border bg-surface px-1.5 py-0.5 text-xs text-text-2">
              /
            </kbd>{" "}
            全站检索委员、思维模型、标签与文章；右上角切换昼画廊与夜沙龙。
          </p>
        </div>

        <div className="lg:col-span-5">
          <SerendipityCard pool={serendipityPool} dilemmaNames={dilemmaNames} />
        </div>
      </section>

      {/* 01 最新收录 · 严格日期倒序 */}
      <section className="border-b border-border py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono-num text-xs tracking-[0.14em] text-text-3">
              01 / CHRONOLOGICAL INDEX
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
              最新收录 · 严格日期倒序
            </h2>
            <p className="mt-1 text-sm text-text-2">
              优先呈现最新核验发布的高半衰期长文与 AI 时代认知校准文献。
            </p>
          </div>
          <Link
            href="/articles/"
            className="text-xs font-medium text-accent no-underline hover:underline underline-offset-4"
          >
            查看全部 {articles.length} 篇文章时间线 →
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
                      <Link
                        key={aid}
                        href={`/members/${aid}/`}
                        className="text-text-2 no-underline hover:text-accent hover:underline"
                      >
                        {authorNames[aid] || aid}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="flex min-w-0 flex-col gap-2 md:col-span-9">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="min-w-0 flex-1 text-base font-semibold leading-snug text-text">
                      {art.url ? (
                        <a
                          href={art.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group underline decoration-border underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                        >
                          <span>{art.title}</span>
                          <span
                            aria-hidden="true"
                            className="ml-1.5 inline-block text-xs text-text-3 group-hover:text-accent"
                          >
                            ↗
                          </span>
                          <span className="sr-only">（外部链接）</span>
                        </a>
                      ) : (
                        <span>{art.title}</span>
                      )}
                    </h3>
                    <ReadToggle articleId={art.id} title={art.title} />
                  </div>

                  {art.mental_models.length ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {art.mental_models.map((m) => (
                        <Link
                          key={m}
                          href={`/articles/?q=${encodeURIComponent(m)}`}
                          className="rounded-[2px] border border-border bg-surface-2 px-2 py-0.5 text-xs text-text-2 no-underline transition-colors hover:border-control hover:text-text"
                        >
                          {m}
                        </Link>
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

      {/* 02 困境专题馆：建筑索引网格 */}
      <section id="dilemmas" className="py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono-num text-xs tracking-[0.14em] text-text-3">
              02 / DILEMMA EXHIBITION HALLS
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
              {dilemmaTotal} 座困境专题馆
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
              <div className="mb-4 flex items-center gap-3">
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
                    <Link
                      key={d.id}
                      href={`/dilemmas/${d.id}/`}
                      className="group flex flex-col justify-between rounded-[3px] border border-border bg-surface p-4 no-underline transition-colors hover:border-control"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-base font-semibold text-text transition-colors group-hover:text-accent">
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
                          <span className="text-xs text-text-3 transition-colors group-hover:text-text">
                            进入 →
                          </span>
                        </div>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 03 精选人物卷宗 */}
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
            探索全部 {authors.length} 位委员会成员 →
          </Link>
        </div>
      </section>

      {/* 04 远程 Agent Skill 接入条 */}
      <section className="border-t border-border py-14">
        <div className="rounded-[3px] border border-border bg-surface p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="min-w-0 lg:col-span-6">
              <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
                04 / REMOTE AGENT SKILL
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
                把「人生董事会」接入你的 AI 助手
              </h2>
              <p className="prose-copy mt-3 text-sm text-text-2">
                网站专注安静浏览与收藏，零登录、无站内聊天框。遇到具体难题时，直接把公开仓库地址交给你的
                AI 助手，自动按困境与受控标签检索 {authors.length} 位委员与 {articles.length} 篇长文，提取思维模型与破局推演。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/skill/" className="btn-primary">
                  查看完整接入指南
                </Link>
                <Link href="/board/" className="btn-ghost">
                  打开我的收藏
                </Link>
              </div>
            </div>

            <div className="min-w-0 space-y-4 lg:col-span-6">
              <CopyBlock label="CLI 一键安装（无需手动下载仓库）" content={CLI_INSTALL} />
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { step: "01", title: "定焦真困境" },
                  { step: "02", title: "提取思维模型" },
                  { step: "03", title: "行动推演与反问" },
                ].map((s) => (
                  <div
                    key={s.step}
                    className="rounded-[3px] bg-surface-2 px-3.5 py-3"
                  >
                    <span className="font-mono-num text-xs text-accent">
                      {s.step}
                    </span>
                    <p className="mt-0.5 text-xs font-medium text-text">
                      {s.title}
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
