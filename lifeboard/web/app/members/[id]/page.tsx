import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mark } from "@/components/Mark";
import { MemberCard } from "@/components/MemberCard";
import { ReadToggle } from "@/components/ReadToggle";
import { SaveButton } from "@/components/SaveButton";
import { getAuthor, loadAuthors, loadDilemmaMap } from "@/lib/data";
import { helpLabel, kindLabel, padIndex, readingMinutes } from "@/lib/format";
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
  const [author, allAuthors, dilemmaMap] = await Promise.all([
    getAuthor(id),
    loadAuthors(),
    loadDilemmaMap(),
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

  return (
    <article className="mx-auto max-w-4xl px-5 pb-16 pt-10">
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
          />
        </div>

        <div className="md:col-span-8">
          <p className="font-mono-num text-[11px] tracking-[0.14em] text-text-3">
            {noLabel ? `${noLabel} · ` : ""}
            {kindLabel(author.kind)} · 收录 {author.article_count} 篇
          </p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight text-text sm:text-4xl">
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
            <p className="prose-copy mt-5 rounded-[3px] bg-surface-2 px-4 py-3 text-[0.95rem] font-medium text-text">
              {author.quote_hook}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <SaveButton authorId={author.id} authorName={author.name} />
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
      <section className="grid gap-8 border-b border-border py-10 md:grid-cols-12">
        <div className="space-y-6 md:col-span-7">
          <div>
            <h2 className="font-mono-num text-[11px] tracking-[0.14em] text-text-3">
              PROFILE · 人物简介
            </h2>
            <p className="prose-copy mt-3 text-[0.95rem] text-text">
              {author.bio || `本合集收录 TA 的 ${author.article_count} 篇文章。`}
            </p>
          </div>

          {author.lens.length ? (
            <div>
              <h2 className="font-mono-num text-[11px] tracking-[0.14em] text-text-3">
                LENS · 思想透镜
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {author.lens.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[2px] bg-surface-2 px-2.5 py-1 text-xs text-text-2"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <aside className="rounded-[3px] border border-border bg-surface p-5 md:col-span-5">
          <h2 className="font-mono-num text-[11px] tracking-[0.14em] text-text-3">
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
                  <Link
                    key={did}
                    href={`/dilemmas/${did}/`}
                    className="rounded-[2px] border border-border bg-bg px-2.5 py-1 text-xs text-text no-underline transition-colors hover:border-accent hover:text-accent"
                  >
                    {dilemmaMap[did]?.name || did} →
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </section>

      {/* 收录文章与导读 */}
      <section className="border-b border-border py-10">
        <p className="font-mono-num text-[11px] tracking-[0.14em] text-text-3">
          READING LIST · 原文外链索引
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-text">
          代表文章与导读（{author.articles.length}）
        </h2>

        <ol className="mt-6 divide-y divide-border border-t border-border">
          {author.articles.map((art, idx) => {
            const hLabel = helpLabel(art.help);
            return (
              <li key={art.id} className="py-5">
                <div className="flex items-start gap-4">
                  <span className="font-mono-num mt-1 w-6 shrink-0 text-xs text-text-3">
                    {padIndex(idx + 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      {art.url ? (
                        <a
                          href={art.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group text-[1.05rem] font-semibold leading-snug text-text underline decoration-border underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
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
                        <span className="text-[1.05rem] font-semibold text-text">
                          {art.title}
                        </span>
                      )}
                      <ReadToggle articleId={art.id} title={art.title} />
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-text-3">
                      <span className="font-mono-num">
                        {art.year || "年份不详"}
                      </span>
                      <span>·</span>
                      <span>{readingMinutes(art.char_count)}</span>
                      {hLabel ? (
                        <>
                          <span>·</span>
                          <span className="rounded-[2px] bg-surface-2 px-1.5 py-0.5 text-text-2">
                            {hLabel}
                          </span>
                        </>
                      ) : null}
                      {!art.url ? (
                        <>
                          <span>·</span>
                          <span>原文出处未收录</span>
                        </>
                      ) : null}
                    </div>

                    {art.summary ? (
                      <p className="prose-copy mt-2.5 text-sm text-text-2">
                        {art.summary}
                      </p>
                    ) : null}

                    {art.dilemmas.length ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {art.dilemmas.map((d) => (
                          <Link
                            key={`${art.id}-${d.id}`}
                            href={`/dilemmas/${d.id}/`}
                            className="rounded-[2px] border border-border px-2 py-0.5 text-[11px] text-text-3 no-underline hover:border-control hover:text-text"
                          >
                            {dilemmaMap[d.id]?.name || d.id}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 思想近邻 */}
      {relatedCards.length ? (
        <section className="pt-12">
          <p className="font-mono-num text-[11px] tracking-[0.14em] text-text-3">
            RELATED THINKERS · 继续漫游
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-text">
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
