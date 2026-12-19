import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mark } from "@/components/Mark";
import { MemberCard } from "@/components/MemberCard";
import { ReadToggle } from "@/components/ReadToggle";
import { SaveButton } from "@/components/SaveButton";
import {
  getAuthor,
  loadAuthors,
  loadDilemmaMap,
  toMemberCard,
} from "@/lib/data";
import { helpLabel, kindLabel, padIndex, readingMinutes } from "@/lib/format";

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

  const dilemmaNames = Object.fromEntries(
    Object.entries(dilemmaMap).map(([did, d]) => [did, d.name]),
  );
  const byId = new Map(allAuthors.map((a) => [a.id, a]));
  const relatedCards = (author.related || [])
    .map((rel) => {
      const target = byId.get(rel.id);
      if (!target) return null;
      return { member: toMemberCard(target), relation: rel.relation };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return (
    <article className="mx-auto max-w-4xl px-5 pb-16 pt-10">
      {/* 面包屑 */}
      <nav aria-label="面包屑" className="text-xs text-ink-3">
        <Link href="/members/" className="no-underline hover:text-ink">
          委员会
        </Link>
        <span className="mx-2">/</span>
        <span className="text-ink-2">{author.name}</span>
      </nav>

      {/* 人物志抬头 */}
      <header className="mt-8 grid gap-8 border-b border-rule pb-10 md:grid-cols-12 md:items-start">
        <div className="mx-auto w-44 md:col-span-4 md:mx-0 md:w-full md:max-w-[230px]">
          <Mark
            mark={author.mark}
            avatar={author.avatar}
            name={author.name}
            articleCount={author.article_count}
            variant="plate"
          />
        </div>

        <div className="md:col-span-8">
          <p className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
            {kindLabel(author.kind)} · 收录 {author.article_count} 篇
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            {author.name}
          </h1>
          {author.name_en && author.name_en !== author.name ? (
            <p className="mt-1 text-base text-ink-2" lang="en">
              {author.name_en}
            </p>
          ) : null}
          {author.role ? (
            <p className="mt-3 text-sm font-medium text-ink-2">{author.role}</p>
          ) : null}

          {author.quote_hook ? (
            <p className="mt-5 border-l-2 border-cinnabar pl-4 font-serif text-base leading-relaxed text-ink">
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
      <section className="grid gap-8 border-b border-rule py-10 md:grid-cols-12">
        <div className="space-y-6 md:col-span-7">
          <div>
            <h2 className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
              人物简介 · PROFILE
            </h2>
            <p className="mt-3 text-[15px] leading-[1.9] text-ink">
              {author.bio || `本合集收录 TA 的 ${author.article_count} 篇文章。`}
            </p>
          </div>

          {author.lens.length ? (
            <div>
              <h2 className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
                思想透镜 · LENS
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {author.lens.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[2px] border border-rule bg-paper-2 px-2.5 py-1 text-xs text-ink-2"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <aside className="border border-rule bg-paper-2/60 p-5 md:col-span-5">
          <h2 className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
            何时请教 TA · WHEN TO CONSULT
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink">
            {author.when_to_consult}
          </p>
          {author.primary_dilemmas.length ? (
            <div className="mt-5 border-t border-rule pt-4">
              <p className="text-xs text-ink-3">TA 回应的困境：</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {author.primary_dilemmas.map((did) => (
                  <Link
                    key={did}
                    href={`/dilemmas/${did}/`}
                    className="rounded-[2px] border border-rule bg-paper px-2.5 py-1 text-xs text-ink no-underline transition-colors hover:border-cinnabar hover:text-cinnabar"
                  >
                    {dilemmaNames[did] || did} →
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </section>

      {/* 收录文章与导读 */}
      <section className="border-b border-rule py-10">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
              READING LIST · 原文外链索引
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">
              代表文章与导读（{author.articles.length}）
            </h2>
          </div>
        </div>

        <ol className="mt-6 divide-y divide-rule border-t border-rule">
          {author.articles.map((art, idx) => {
            const hLabel = helpLabel(art.help);
            return (
              <li key={art.id} className="py-5">
                <div className="flex items-start gap-4">
                  <span className="font-mono-num mt-1 w-6 shrink-0 text-xs text-ink-3">
                    {padIndex(idx + 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      {art.url ? (
                        <a
                          href={art.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group font-serif text-lg font-semibold leading-snug text-ink underline decoration-rule underline-offset-4 hover:text-cinnabar hover:decoration-cinnabar"
                        >
                          <span>{art.title}</span>
                          <span
                            aria-hidden="true"
                            className="ml-1.5 inline-block text-xs text-ink-3 group-hover:text-cinnabar"
                          >
                            ↗
                          </span>
                          <span className="sr-only">（外部链接）</span>
                        </a>
                      ) : (
                        <span className="font-serif text-lg font-semibold text-ink">
                          {art.title}
                        </span>
                      )}
                      <ReadToggle articleId={art.id} title={art.title} />
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-3">
                      <span className="font-mono-num">
                        {art.year || "年份不详"}
                      </span>
                      <span>·</span>
                      <span>{readingMinutes(art.char_count)}</span>
                      {hLabel ? (
                        <>
                          <span>·</span>
                          <span className="rounded-[1px] bg-paper-2 px-1.5 py-0.5 text-ink-2">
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
                      <p className="mt-2.5 text-sm leading-relaxed text-ink-2">
                        {art.summary}
                      </p>
                    ) : null}

                    {art.dilemmas.length ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {art.dilemmas.map((d) => (
                          <Link
                            key={`${art.id}-${d.id}`}
                            href={`/dilemmas/${d.id}/`}
                            className="rounded-[1px] border border-rule/80 px-2 py-0.5 text-[11px] text-ink-3 no-underline hover:border-control hover:text-ink"
                          >
                            {dilemmaNames[d.id] || d.id}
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
          <p className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
            RELATED THINKERS · 继续漫游
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">
            思想近邻与对照视角
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            同样回应这些困境、或能提供互补方法的其他委员。
          </p>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedCards.map(({ member, relation }) => (
              <MemberCard
                key={member.id}
                member={member}
                dilemmaNames={dilemmaNames}
                badge={relation}
              />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
