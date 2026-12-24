import type { Metadata } from "next";
import { MoonPhaseIcon } from "@/components/BrandIdentity";
import { Mark } from "@/components/Mark";
import { SmartLink } from "@/components/SmartLink";
import { loadAuthors, loadDilemmas } from "@/lib/data";
import { padIndex } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const { groups } = await loadDilemmas();
  const count = groups.reduce((sum, g) => sum + g.dilemmas.length, 0);
  return {
    title: "困境专题馆",
    description: `按 ${count} 项常见人生、职业、思维与 AI 时代核心困境浏览对应的委员会成员与首读长文。`,
  };
}

export default async function DilemmasPage() {
  const [{ groups }, authors] = await Promise.all([
    loadDilemmas(),
    loadAuthors(),
  ]);
  const dilemmaTotal = groups.reduce((sum, g) => sum + g.dilemmas.length, 0);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-10">
      <header className="border-b border-border pb-6">
        <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
          CONTESTED ZONES · {dilemmaTotal} 座交战区专题馆
        </p>
        <h1 className="font-serif-display mt-1.5 text-3xl font-bold tracking-[0.04em] text-text sm:text-4xl">
          交战区
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-text-2">
          按四相人生议题归档：从自我定位、工作组织到思维训练与 AI 时代重构，直达对应思想者与首读长文。
        </p>
      </header>

      <div className="mt-12 space-y-16">
        {groups.map((group, gIdx) => (
          <section key={group.id}>
            <div className="mb-6 flex items-center gap-3">
              <MoonPhaseIcon
                phase={(gIdx % 4) as 0 | 1 | 2 | 3}
                size={24}
                className="text-text"
              />
              <span className="font-mono-num text-xs text-text-3">
                {padIndex(gIdx + 1)}
              </span>
              <h2 className="font-serif-display text-xl font-semibold text-text">
                {group.name}
              </h2>
              <span className="h-px flex-1 bg-border" />
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {group.dilemmas.map((d) => {
                const matched = authors
                  .filter((a) => a.primary_dilemmas.includes(d.id))
                  .sort(
                    (x, y) =>
                      Number(y.featured) - Number(x.featured) ||
                      Number(Boolean(y.avatar)) - Number(Boolean(x.avatar)) ||
                      y.article_count - x.article_count,
                  );
                return (
                  <SmartLink
                    key={d.id}
                    href={`/dilemmas/${d.id}/`}
                    className="group flex flex-col justify-between rounded-[10px] border border-border bg-surface p-5 no-underline shadow-[0_6px_18px_-14px_rgba(58,47,39,0.2)] transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-accent/60 hover:bg-surface"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-serif-display text-lg font-semibold text-text transition-colors group-hover:text-accent">
                          {d.name}
                        </h3>
                        <span className="font-mono-num text-xs text-accent">
                          {matched.length} 位
                        </span>
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-text-2">
                        比如：{d.example}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-dashed border-border/80 pt-3">
                      <div className="flex -space-x-2">
                        {matched.slice(0, 4).map((m) => (
                          <Mark
                            key={m.id}
                            mark={m.mark}
                            avatar={m.avatar}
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
                  </SmartLink>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
