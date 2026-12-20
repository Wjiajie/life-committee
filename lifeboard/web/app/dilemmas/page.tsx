import type { Metadata } from "next";
import { IconDilemmaGroup } from "@/components/Icons";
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
      <header className="border-b border-border pb-5">
        <p className="font-mono-num text-xs tracking-[0.14em] text-text-3">
          CONTESTED ZONES · {dilemmaTotal}
        </p>
        <h1 className="font-serif-display mt-1.5 text-3xl font-bold tracking-tight text-text sm:text-4xl">
          交战区
        </h1>
      </header>

      <div className="mt-12 space-y-14">
        {groups.map((group, gIdx) => (
          <section key={group.id}>
            <div className="mb-5 flex items-center gap-2.5">
              <IconDilemmaGroup
                groupId={group.id}
                size={16}
                className="text-accent"
              />
              <span className="font-mono-num text-xs text-text-3">
                {padIndex(gIdx + 1)}
              </span>
              <h2 className="text-lg font-semibold text-text">{group.name}</h2>
              <span className="h-px flex-1 bg-border" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                    className="group flex flex-col justify-between rounded-[3px] border border-border bg-surface p-5 no-underline transition-colors hover:border-control"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-lg font-semibold text-text transition-colors group-hover:text-accent">
                          {d.name}
                        </h3>
                        <span className="font-mono-num text-xs text-text-3">
                          {matched.length} 位
                        </span>
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-text-2">
                        比如：{d.example}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-border/80 pt-3">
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
