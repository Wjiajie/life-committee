import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { RoundtableSeatButton } from "@/components/RoundtableSeatButton";
import { SmartLink } from "@/components/SmartLink";
import { loadDilemmaMap, loadDilemmaMembers, loadDilemmas } from "@/lib/data";
import { formatArticleDate, helpLabel, readingMinutes } from "@/lib/format";

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  const { groups, aliases } = await loadDilemmas();
  const base = groups.flatMap((g) => g.dilemmas.map((d) => ({ id: d.id })));
  const aliasParams = aliases
    ? Object.keys(aliases).map((oldId) => ({ id: oldId }))
    : [];
  return [...base, ...aliasParams];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [{ aliases }, map] = await Promise.all([loadDilemmas(), loadDilemmaMap()]);
  const resolvedId = aliases?.[id] ?? id;
  const d = map[resolvedId];
  if (!d) return { title: "未找到困境" };
  return {
    title: `${d.name} · 困境馆`,
    description: `${d.name}：${d.example}。查看回应这一困境的委员会成员、核心思维模型与代表原文。`,
    ...(aliases?.[id]
      ? { alternates: { canonical: `/dilemmas/${resolvedId}/` } }
      : {}),
  };
}

export default async function DilemmaDetailPage({ params }: Props) {
  const { id } = await params;
  const [{ groups, aliases }, dilemmaMap] = await Promise.all([
    loadDilemmas(),
    loadDilemmaMap(),
  ]);

  const aliasTarget = aliases?.[id];
  if (aliasTarget && dilemmaMap[aliasTarget]) {
    const targetUrl = `/dilemmas/${aliasTarget}/`;
    return (
      <div className="mx-auto max-w-2xl px-5 py-20 text-center">
        <meta httpEquiv="refresh" content={`0; url=${targetUrl}`} />
        <p className="font-mono-num text-xs text-text-3">REDIRECT</p>
        <h1 className="mt-2 text-2xl font-semibold text-text">
          该困境已归并至「{dilemmaMap[aliasTarget].name}」
        </h1>
        <p className="mt-3 text-sm text-text-2">
          正在为你跳转至最新专题馆页面…
        </p>
        <Link href={targetUrl} className="btn-primary mt-6">
          立即前往 →
        </Link>
      </div>
    );
  }

  const current = dilemmaMap[id];
  if (!current) notFound();

  const { primary, secondary, topMentalModels } = await loadDilemmaMembers(id);

  const otherDilemmas = groups
    .flatMap((g) => g.dilemmas)
    .filter((d) => d.id !== id);

  return (
    <div className="mx-auto max-w-5xl px-5 pb-16 pt-10">
      <nav aria-label="面包屑" className="text-xs text-text-3">
        <Link href="/dilemmas/" className="no-underline hover:text-text">
          困境馆
        </Link>
        <span className="mx-2">/</span>
        <span>{current.groupName}</span>
        <span className="mx-2">/</span>
        <span className="text-text-2">{current.name}</span>
      </nav>

      <header className="mt-6 border-b border-border pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
              CONTESTED ZONE · {current.groupName} · 主命中 {primary.length} 位 · 延伸{" "}
              {secondary.length} 位
            </p>
            <h1 className="font-serif-display mt-2 text-3xl font-bold tracking-[0.04em] text-text sm:text-4xl">
              {current.name}
            </h1>
            <p className="prose-copy mt-3 text-base text-text-2">
              比如：{current.example}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/atlas/?zone=${encodeURIComponent(id)}`}
              className="btn-primary"
            >
              ◈ 在思想星图交战区点亮 →
            </Link>
            <Link
              href={`/articles/?dilemma=${encodeURIComponent(id)}`}
              className="btn-ghost"
            >
              浏览此困境文章时间线
            </Link>
          </div>
        </div>

        {/* 高频思维模型聚合胶囊条 */}
        {topMentalModels.length ? (
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <span className="font-mono-num text-xs tracking-[0.06em] text-text-3">
              CORE MENTAL MODELS · 高频思维模型：
            </span>
            {topMentalModels.map((item, idx) => (
              <PreviewTrigger
                key={item.model}
                target={{ kind: "model", id: item.model }}
                asChip
                className={
                  idx === 0
                    ? "!border-accent/50 !bg-[var(--accent-soft)] !font-medium !text-accent-soft-text"
                    : ""
                }
              >
                {item.model}
              </PreviewTrigger>
            ))}
          </div>
        ) : null}
      </header>

      {/* 主命中委员 */}
      <section className="py-10">
        <h2 className="font-serif-display text-2xl font-semibold tracking-[0.03em] text-text">
          主攻委员（{primary.length}）
        </h2>

        <ul className="mt-6 space-y-4">
          {primary.map((item, idx) => {
            const hLabel = helpLabel(item.help);
            const dateInfo = formatArticleDate(item.publishedAt, item.dateStatus);
            return (
              <li
                key={item.author.id}
                className={`${idx >= 4 ? "cv-row " : ""}rounded-[10px] border border-border bg-surface p-5 shadow-[0_6px_18px_-14px_rgba(58,47,39,0.18)] transition-colors hover:border-control`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <SmartLink
                      href={`/members/${item.author.id}/`}
                      className="shrink-0 no-underline"
                    >
                      <Mark
                        mark={item.author.mark}
                        avatar={item.author.avatar}
                        name={item.author.name}
                        variant="square"
                        size={56}
                        eager={idx < 3}
                      />
                    </SmartLink>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <PreviewTrigger
                          target={{ kind: "author", id: item.author.id }}
                          className="font-serif-display text-lg font-bold text-text"
                        >
                          {item.author.name}
                        </PreviewTrigger>
                        {item.author.name_en &&
                        item.author.name_en !== item.author.name ? (
                          <span className="text-xs text-text-3" lang="en">
                            {item.author.name_en}
                          </span>
                        ) : null}
                        {hLabel ? (
                          <span className="rounded-[5px] bg-[var(--accent-soft)] px-2 py-0.5 text-xs text-accent-soft-text">
                            {hLabel}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-text-3">
                        {item.author.role}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <RoundtableSeatButton
                      authorId={item.author.id}
                      authorName={item.author.name}
                      compact
                    />
                    <SmartLink
                      href={`/members/${item.author.id}/`}
                      className="px-2 text-xs text-text-3 no-underline hover:text-text"
                    >
                      人物志 →
                    </SmartLink>
                  </div>
                </div>

                <p className="prose-copy mt-3 text-sm text-text-2">
                  <strong className="font-medium text-text">切题原因：</strong>
                  {item.reason}
                </p>

                {item.articleTitle ? (
                  <div className="mt-4 rounded-[8px] border border-border bg-bg p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-2 text-sm font-medium text-text">
                        <span className="text-text-3">从这篇读起：</span>
                        {item.articleId ? (
                          <PreviewTrigger
                            target={{ kind: "article", id: item.articleId }}
                            className="font-serif-display font-bold text-text"
                          >
                            《{item.articleTitle}》
                          </PreviewTrigger>
                        ) : (
                          <span>《{item.articleTitle}》</span>
                        )}
                        {item.articleUrl ? (
                          <a
                            href={item.articleUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-[5px] border border-border bg-surface px-2 py-0.5 text-xs font-normal text-text-2 no-underline transition-colors hover:border-accent hover:text-accent"
                          >
                            原文 ↗
                          </a>
                        ) : null}
                      </div>
                      <span className="font-mono-num text-xs text-text-3">
                        {dateInfo.text} ·{" "}
                        {readingMinutes(item.estMinutes, item.charCount)}
                      </span>
                    </div>

                    {item.mentalModels.length ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {item.mentalModels.map((m) => (
                          <PreviewTrigger
                            key={m}
                            target={{
                              kind: "model",
                              id: m,
                              sourceArticleId: item.articleId ?? undefined,
                            }}
                            asChip
                          >
                            {m}
                          </PreviewTrigger>
                        ))}
                      </div>
                    ) : null}

                    {item.decisionScenarios.length ? (
                      <p className="mt-2.5 text-xs leading-relaxed text-text-2">
                        <span className="font-medium text-text">适用场景：</span>
                        {item.decisionScenarios[0]}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      {/* 延伸视角 */}
      {secondary.length ? (
        <section className="border-t border-border py-10">
          <h2 className="font-serif-display text-xl font-semibold tracking-[0.03em] text-text">
            延伸视角与补充阅读（{secondary.length} 位）
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {secondary.slice(0, 24).map((item) => (
              <div
                key={item.author.id}
                className="cv-row flex items-start justify-between gap-3 rounded-[10px] border border-border bg-surface p-4 shadow-[0_6px_18px_-14px_rgba(58,47,39,0.16)]"
              >
                <div className="min-w-0">
                  <PreviewTrigger
                    target={{ kind: "author", id: item.author.id }}
                    className="font-serif-display text-sm font-bold text-text"
                  >
                    {item.author.name}
                  </PreviewTrigger>
                  <p className="mt-0.5 line-clamp-1 text-xs text-text-3">
                    {item.author.role}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-text-2">
                    {item.reason}
                  </p>
                </div>
                <RoundtableSeatButton
                  authorId={item.author.id}
                  authorName={item.author.name}
                  compact
                  className="shrink-0"
                />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* 其他困境导航 */}
      <section className="border-t border-border pt-10">
        <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
          MORE DILEMMAS · 继续漫游
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {otherDilemmas.map((d) => (
            <SmartLink
              key={d.id}
              href={`/dilemmas/${d.id}/`}
              className="rounded-[6px] border border-border bg-surface px-3 py-1.5 text-xs text-text-2 no-underline transition-colors hover:border-control hover:text-text"
            >
              {d.name}
            </SmartLink>
          ))}
        </div>
      </section>
    </div>
  );
}
