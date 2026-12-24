import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mark } from "@/components/Mark";
import { MemberCard } from "@/components/MemberCard";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { ReadToggle } from "@/components/ReadToggle";
import { RoundtableSeatButton } from "@/components/RoundtableSeatButton";
import { SaveButton } from "@/components/SaveButton";
import { SmartLink } from "@/components/SmartLink";
import {
  getAuthor,
  loadAuthors,
  loadDilemmaMap,
  loadTagMap,
} from "@/lib/data";
import {
  formatArticleDate,
  helpLabel,
  kindLabel,
  padIndex,
  readingMinutes,
} from "@/lib/format";
import type { MemberMiniCard } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  const authors = await loadAuthors();
  return authors.map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const author = await getAuthor(id);
  if (!author) return { title: "未找到委员" };
  return {
    title: author.name,
    description: author.bio || author.role || `人生董事会委员 ${author.name}`,
  };
}

export default async function MemberPage({ params }: Props) {
  const { id } = await params;
  const [author, allAuthors, dilemmaMap, tagMap] = await Promise.all([
    getAuthor(id),
    loadAuthors(),
    loadDilemmaMap(),
    loadTagMap(),
  ]);
  if (!author) notFound();

  const byId = new Map(allAuthors.map((a) => [a.id, a]));
  const relatedCards: Array<{ member: MemberMiniCard; relation: string }> = (
    author.related || []
  )
    .map((rel) => {
      const target = byId.get(rel.id);
      if (!target) return null;
      const mini: MemberMiniCard = {
        id: target.id,
        catalog_no: target.catalog_no,
        name: target.name,
        name_en: target.name_en,
        kind: target.kind,
        article_count: target.article_count,
        avatar: target.avatar ?? null,
        mark: target.mark,
        role: target.role,
        quote_hook: target.quote_hook,
        primary_dilemmas: target.primary_dilemmas,
      };
      return { member: mini, relation: rel.relation };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  // 仅序列化本页用到的困境名称，减小每页静态 HTML/RSC 载荷
  const usedDilemmaIds = new Set<string>(author.primary_dilemmas);
  for (const r of relatedCards) {
    for (const did of r.member.primary_dilemmas) usedDilemmaIds.add(did);
  }
  const localDilemmaNames: Record<string, string> = {};
  for (const did of usedDilemmaIds) {
    if (dilemmaMap[did]) localDilemmaNames[did] = dilemmaMap[did].name;
  }

  const noLabel =
    typeof author.catalog_no === "number"
      ? `NO.${String(author.catalog_no).padStart(3, "0")}`
      : null;

  const firstUndatedIdx = author.articles.findIndex(
    (art) => !art.published_at || art.date_status === "undated",
  );

  return (
    <article className="mx-auto max-w-5xl px-5 pb-16 pt-10">
      <nav aria-label="面包屑" className="text-xs text-text-3">
        <Link href="/members/" className="no-underline hover:text-text">
          委员会
        </Link>
        <span className="mx-2">/</span>
        <span className="text-text-2">{author.name}</span>
      </nav>

      {/* 人物志抬头 */}
      <header className="mt-8 grid gap-8 border-b border-border pb-10 md:grid-cols-12 md:items-start">
        <div className="mx-auto w-44 md:col-span-4 md:mx-0 md:w-full md:max-w-[230px]">
          <Mark
            mark={author.mark}
            avatar={author.avatar}
            name={author.name}
            catalogNo={author.catalog_no}
            articleCount={author.article_count}
            variant="plate"
            priority
          />
        </div>

        <div className="md:col-span-8">
          <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
            {noLabel ? `${noLabel} · ` : ""}
            {kindLabel(author.kind)} · 收录 {author.article_count} 篇
          </p>
          <h1 className="font-serif-display mt-2 text-3xl font-bold leading-tight tracking-[0.04em] text-text sm:text-4xl">
            {author.name}
          </h1>
          {author.name_en && author.name_en !== author.name ? (
            <p className="mt-1 text-base text-text-2" lang="en">
              {author.name_en}
            </p>
          ) : null}
          {author.role ? (
            <p className="mt-3 text-sm font-medium text-text-2">{author.role}</p>
          ) : null}

          {author.quote_hook ? (
            <blockquote className="prose-copy mt-5 rounded-[6px] border-l-2 border-accent bg-surface-2 px-4 py-3 text-[0.95rem] font-medium text-text">
              {author.quote_hook}
            </blockquote>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <RoundtableSeatButton authorId={author.id} authorName={author.name} />
            <SaveButton authorId={author.id} authorName={author.name} compact />
            {author.primary_site ? (
              <a
                href={author.primary_site.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost"
              >
                <span>主站点：{author.primary_site.label}</span>
                <span aria-hidden="true">↗</span>
                <span className="sr-only">（外部链接）</span>
              </a>
            ) : null}
          </div>
        </div>
      </header>

      {/* 简介 + 思想透镜 + 何时请教 */}
      <section className="grid gap-8 border-b border-border py-10 md:grid-cols-12 md:items-start">
        <div className="space-y-6 md:col-span-7">
          <div>
            <h2 className="font-mono-num text-xs tracking-[0.14em] text-text-3">
              PROFILE · 人物简介
            </h2>
            <p className="prose-copy mt-3 text-[0.95rem] text-text">
              {author.bio || `本合集收录 TA 的 ${author.article_count} 篇文章。`}
            </p>
          </div>

          {author.lens.length ? (
            <div>
              <h2 className="font-mono-num text-xs tracking-[0.14em] text-text-3">
                LENS · 思想透镜
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {author.lens.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[5px] border border-border bg-surface px-2.5 py-1 text-xs text-text-2"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <aside className="rounded-[10px] border border-border bg-surface p-5 shadow-[0_6px_18px_-14px_rgba(58,47,39,0.2)] md:sticky md:top-20 md:col-span-5">
          <h2 className="font-mono-num text-xs tracking-[0.14em] text-text-3">
            WHEN TO CONSULT · 何时请教 TA
          </h2>
          <p className="prose-copy mt-3 text-sm text-text">
            {author.when_to_consult}
          </p>
          {author.primary_dilemmas.length ? (
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-xs text-text-3">TA 回应的困境：</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {author.primary_dilemmas.map((did) => (
                  <SmartLink
                    key={did}
                    href={`/dilemmas/${did}/`}
                    className="rounded-[6px] border border-border bg-bg px-2.5 py-1 text-xs text-text no-underline transition-colors hover:border-accent hover:text-accent"
                  >
                    {dilemmaMap[did]?.name || did} →
                  </SmartLink>
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </section>

      {/* 收录文章与导读（严格按 published_at 倒序，代表篇角标原位高亮） */}
      <section className="border-b border-border py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
              READING LIST · 原文外链索引
            </p>
            <h2 className="font-serif-display mt-1 text-2xl font-semibold tracking-[0.03em] text-text">
              收录篇目与思维拆解（{author.articles.length}）
            </h2>
          </div>
          <span className="font-mono-num text-xs text-text-3">
            严格按发布/更新日期倒序 · 悬停或点击标题/模型可原地递归预览，辅助判断是否值得学习
          </span>
        </div>

        <ol className="mt-6 space-y-4">
          {author.articles.map((art, idx) => {
            const hLabel = helpLabel(art.help);
            const dateInfo = formatArticleDate(art.published_at, art.date_status);
            const isSignature = art.id === author.signature_article_id;
            const showUndatedNote = idx === firstUndatedIdx && firstUndatedIdx > 0;

            return (
              <li key={art.id}>
                {showUndatedNote ? (
                  <div className="mb-4 mt-2 flex flex-wrap items-center gap-2 border-t border-border pt-4 text-xs text-text-3">
                    <span className="font-mono-num rounded-[6px] border border-dashed border-control px-2 py-0.5 text-text-2">
                      源站未标日期
                    </span>
                    <span>以下篇目源站未标注明确日期，诚实置底收录。</span>
                  </div>
                ) : null}

                <div
                  className={`rounded-[10px] border bg-surface p-5 shadow-[0_6px_18px_-14px_rgba(58,47,39,0.18)] ${
                    isSignature ? "border-accent/55" : "border-border"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-num text-text-3">
                        {padIndex(idx + 1)}
                      </span>
                      {dateInfo.isUndated ? (
                        <span
                          title={art.date_note || "源站未标注明确发表日期"}
                          className="font-mono-num rounded-[5px] border border-dashed border-control px-2 py-0.5 text-text-3"
                        >
                          {dateInfo.text}
                        </span>
                      ) : (
                        <time
                          dateTime={dateInfo.text}
                          className="font-mono-num font-medium text-text"
                        >
                          {dateInfo.text}
                        </time>
                      )}
                      <span className="text-text-3">·</span>
                      <span className="font-mono-num text-text-3">
                        {readingMinutes(art.est_minutes, art.char_count)}
                      </span>
                      {isSignature ? (
                        <span className="rounded-[5px] bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-accent-soft-text">
                          代表篇
                        </span>
                      ) : null}
                      {hLabel ? (
                        <span className="rounded-[5px] bg-surface-2 px-2 py-0.5 text-text-2">
                          {hLabel}
                        </span>
                      ) : null}
                      {!art.url ? (
                        <span className="text-text-3">· 原文出处未收录</span>
                      ) : null}
                    </div>
                    <ReadToggle articleId={art.id} title={art.title} />
                  </div>

                  <h3 className="mt-3 flex flex-wrap items-baseline gap-2 text-[1.08rem] font-semibold leading-snug text-text">
                    <PreviewTrigger
                      target={{ kind: "article", id: art.id }}
                      className="font-serif-display text-[1.12rem] font-bold text-text"
                    >
                      {art.title}
                    </PreviewTrigger>
                    {art.url ? (
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center rounded-[5px] border border-border bg-bg px-2 py-0.5 text-xs font-normal text-text-2 no-underline transition-colors hover:border-accent hover:text-accent"
                      >
                        <span>前往原文</span>
                        <span aria-hidden="true" className="ml-1">
                          ↗
                        </span>
                        <span className="sr-only">（外部链接）</span>
                      </a>
                    ) : null}
                  </h3>

                  {art.summary ? (
                    <p className="prose-copy mt-2.5 text-sm text-text-2">
                      {art.summary}
                    </p>
                  ) : null}

                  {/* 思维模型胶囊 */}
                  {art.mental_models?.length ? (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-num text-xs text-text-3">
                        思维模型：
                      </span>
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

                  {/* 决策适用场景 */}
                  {art.decision_scenarios?.length ? (
                    <div className="mt-3 rounded-[6px] border-l-2 border-control bg-surface-2 px-3.5 py-2.5 text-xs leading-relaxed text-text-2">
                      <span className="font-medium text-text">适用场景：</span>
                      {art.decision_scenarios.join("；")}
                    </div>
                  ) : null}

                  {/* 受控标签与困境链接 */}
                  {art.tags?.length || art.dilemmas.length ? (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {art.tags?.map((tid) => (
                        <PreviewTrigger
                          key={`${art.id}-tag-${tid}`}
                          target={{ kind: "tag", id: tid }}
                          asChip
                          className="font-mono-num"
                        >
                          #{tagMap[tid]?.name || tid}
                        </PreviewTrigger>
                      ))}
                      {art.dilemmas.map((d) => (
                        <SmartLink
                          key={`${art.id}-${d.id}`}
                          href={`/dilemmas/${d.id}/`}
                          className="rounded-[5px] bg-surface-2 px-2 py-0.5 text-xs text-text-2 no-underline hover:text-accent"
                        >
                          {dilemmaMap[d.id]?.name || d.id}
                        </SmartLink>
                      ))}
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 思想近邻 */}
      {relatedCards.length ? (
        <section className="pt-12">
          <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
            RELATED THINKERS · 继续漫游
          </p>
          <h2 className="font-serif-display mt-1 text-2xl font-semibold tracking-[0.03em] text-text">
            思想近邻与对照视角
          </h2>
          <p className="mt-1 text-sm text-text-2">
            同样回应这些困境、或能提供互补方法的其他委员。
          </p>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedCards.map(({ member, relation }) => (
              <MemberCard
                key={member.id}
                member={member}
                dilemmaNames={localDilemmaNames}
                badge={relation}
              />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
