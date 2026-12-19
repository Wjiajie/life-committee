import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mark } from "@/components/Mark";
import { SaveButton } from "@/components/SaveButton";
import {
  loadDilemmaMap,
  loadDilemmaMembers,
  loadDilemmas,
} from "@/lib/data";
import { helpLabel, readingMinutes } from "@/lib/format";

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  const { groups } = await loadDilemmas();
  return groups.flatMap((g) => g.dilemmas.map((d) => ({ id: d.id })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const map = await loadDilemmaMap();
  const d = map[id];
  if (!d) return { title: "未找到困境" };
  return {
    title: `${d.name} · 困境馆`,
    description: `${d.name}：${d.example}。查看回应这一困境的委员会成员与代表原文。`,
  };
}

export default async function DilemmaDetailPage({ params }: Props) {
  const { id } = await params;
  const [dilemmaMap, { groups }, { primary, secondary }] = await Promise.all([
    loadDilemmaMap(),
    loadDilemmas(),
    loadDilemmaMembers(id),
  ]);
  const current = dilemmaMap[id];
  if (!current) notFound();

  const otherDilemmas = groups
    .flatMap((g) => g.dilemmas)
    .filter((d) => d.id !== id);

  return (
    <div className="mx-auto max-w-5xl px-5 pb-16 pt-10">
      <nav aria-label="面包屑" className="text-xs text-ink-3">
        <Link href="/dilemmas/" className="no-underline hover:text-ink">
          困境馆
        </Link>
        <span className="mx-2">/</span>
        <span>{current.groupName}</span>
        <span className="mx-2">/</span>
        <span className="text-ink-2">{current.name}</span>
      </nav>

      <header className="mt-6 border-b border-rule pb-8">
        <p className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
          {current.groupName} · 主命中 {primary.length} 位 · 延伸 {secondary.length} 位
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
          {current.name}
        </h1>
        <p className="mt-3 text-base text-ink-2">比如：{current.example}</p>
        <div className="mt-5 flex flex-wrap gap-3 text-xs">
          <Link href="/skill/" className="text-cinnabar underline underline-offset-4">
            想针对具体情况深度问诊？使用配套 AI Skill →
          </Link>
        </div>
      </header>

      {/* 主命中委员 */}
      <section className="py-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          优先推荐阅读（{primary.length} 位）
        </h2>
        <p className="mt-1 text-sm text-ink-2">
          以下委员的代表长文直接切入「{current.name}」的核心问题。
        </p>

        <ul className="mt-6 space-y-4">
          {primary.map((item) => {
            const hLabel = helpLabel(item.help);
            return (
              <li
                key={item.author.id}
                className="border border-rule bg-paper p-5 transition-colors hover:border-control"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-4">
                    <Link
                      href={`/members/${item.author.id}/`}
                      className="shrink-0 no-underline"
                    >
                      <Mark
                        mark={item.author.mark}
                        avatar={item.author.avatar}
                        name={item.author.name}
                        variant="square"
                        size={64}
                      />
                    </Link>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <Link
                          href={`/members/${item.author.id}/`}
                          className="font-serif text-lg font-semibold text-ink no-underline hover:underline"
                        >
                          {item.author.name}
                        </Link>
                        {item.author.name_en &&
                        item.author.name_en !== item.author.name ? (
                          <span className="text-xs text-ink-3" lang="en">
                            {item.author.name_en}
                          </span>
                        ) : null}
                        {hLabel ? (
                          <span className="rounded-[1px] bg-paper-2 px-1.5 py-0.5 text-[11px] text-ink-2">
                            {hLabel}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-ink-3">
                        {item.author.role}
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-ink-2">
                        {item.reason}
                      </p>
                      {item.articleTitle ? (
                        <p className="mt-2.5 text-xs text-ink">
                          <span className="text-ink-3">从这篇读起：</span>
                          {item.articleUrl ? (
                            <a
                              href={item.articleUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline decoration-rule underline-offset-4 hover:text-cinnabar hover:decoration-cinnabar"
                            >
                              《{item.articleTitle}》 ↗
                            </a>
                          ) : (
                            <span>《{item.articleTitle}》</span>
                          )}
                          <span className="text-ink-3">
                            {" "}
                            · {readingMinutes(item.charCount)}
                          </span>
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                    <SaveButton
                      authorId={item.author.id}
                      authorName={item.author.name}
                      compact
                    />
                    <Link
                      href={`/members/${item.author.id}/`}
                      className="text-xs text-ink-3 no-underline hover:text-ink"
                    >
                      人物志 →
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 延伸视角 */}
      {secondary.length ? (
        <section className="border-t border-rule py-10">
          <h2 className="font-serif text-xl font-semibold text-ink">
            延伸视角与补充阅读（{secondary.length} 位）
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {secondary.slice(0, 24).map((item) => (
              <div
                key={item.author.id}
                className="flex items-start justify-between gap-3 border border-rule bg-paper-2/50 p-4"
              >
                <div className="min-w-0">
                  <Link
                    href={`/members/${item.author.id}/`}
                    className="font-serif text-base font-semibold text-ink no-underline hover:underline"
                  >
                    {item.author.name}
                  </Link>
                  <p className="mt-0.5 line-clamp-1 text-xs text-ink-3">
                    {item.author.role}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-2">
                    {item.reason}
                  </p>
                </div>
                <SaveButton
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
      <section className="border-t border-rule pt-10">
        <p className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
          MORE DILEMMAS · 继续漫游
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {otherDilemmas.map((d) => (
            <Link
              key={d.id}
              href={`/dilemmas/${d.id}/`}
              className="rounded-[2px] border border-rule bg-paper px-3 py-1.5 text-xs text-ink-2 no-underline transition-colors hover:border-control hover:text-ink"
            >
              {d.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
