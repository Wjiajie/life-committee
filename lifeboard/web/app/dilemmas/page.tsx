import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/Mark";
import { loadAuthors, loadDilemmas } from "@/lib/data";
import { padIndex } from "@/lib/format";

export const metadata: Metadata = {
  title: "困境专题馆",
  description: "按十四种常见人生与工作困境浏览对应的委员会成员与首读长文。",
};

export default async function DilemmasPage() {
  const [{ groups }, authors] = await Promise.all([
    loadDilemmas(),
    loadAuthors(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-10">
      <header className="border-b border-border pb-6">
        <p className="font-mono-num text-[11px] tracking-[0.14em] text-text-3">
          EXHIBITION HALLS · 十四座困境专题馆
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-text sm:text-4xl">
          从你此刻的困惑出发
        </h1>
        <p className="prose-copy mt-2 text-sm text-text-2">
          不必先记住四百多位作者的名字。选一件最近卡住你的事，直接进入对应的专题馆，看看认真想过它的人都写下了什么。
        </p>
      </header>

      <div className="mt-12 space-y-14">
        {groups.map((group, gIdx) => (
          <section key={group.id}>
            <div className="mb-5 flex items-center gap-3">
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
                  <Link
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
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
