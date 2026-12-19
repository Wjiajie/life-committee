import Link from "next/link";
import { HomeGalleryTabs } from "@/components/HomeGalleryTabs";
import { Mark } from "@/components/Mark";
import { SerendipityCard } from "@/components/SerendipityCard";
import {
  loadArticles,
  loadAuthors,
  loadDilemmaMap,
  loadDilemmas,
  toMemberCard,
} from "@/lib/data";
import { padIndex } from "@/lib/format";

export default async function HomePage() {
  const [{ groups }, authors, articles, dilemmaMap] = await Promise.all([
    loadDilemmas(),
    loadAuthors(),
    loadArticles(),
    loadDilemmaMap(),
  ]);

  const dilemmaNames = Object.fromEntries(
    Object.entries(dilemmaMap).map(([id, d]) => [id, d.name]),
  );

  // 统计每个困境的命中委员及前 3 位微型预览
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

  const oneEssayGems = authors
    .filter((a) => a.article_count === 1 && a.avatar && a.quote_hook)
    .sort((a, b) => a.id.localeCompare(b.id))
    .slice(0, 8)
    .map(toMemberCard);

  // 随机翻阅池：精选有肖像者排最前，保证首屏默认稳重，其余全部 438 位可被抽到
  const serendipityPool = [
    ...authors.filter((a) => a.featured && a.avatar),
    ...authors.filter((a) => !(a.featured && a.avatar)),
  ].map(toMemberCard);

  return (
    <div className="mx-auto max-w-6xl px-5">
      {/* Hero 12 栏编辑对页 */}
      <section className="grid gap-10 border-b border-rule py-12 lg:grid-cols-12 lg:items-center lg:py-16">
        <div className="lg:col-span-7">
          <p className="font-mono-num text-[11px] tracking-[0.2em] text-ink-3">
            {authors.length} 位思想者 · {articles.length} 篇长文索引 · 纯静态馆藏
          </p>
          <h1 className="mt-4 font-serif text-4xl font-semibold leading-[1.2] tracking-tight text-ink sm:text-5xl">
            在喧嚣之外，
            <br />
            组建你的思想内阁。
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-2">
            这里整理了四百余位认真写过「思考、工作、决策与人生」的作者档案与原文出处。你可以像逛一座安静的书阁一样自由翻阅、本地收藏，也可以用配套的
            AI Skill，让自己的助手带着你的具体困境为你选席指路。
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/members/" className="btn-primary">
              漫游全部委员
            </Link>
            <Link href="/skill/" className="btn-ghost">
              了解配套 AI Skill →
            </Link>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-rule pt-6">
            <div>
              <dt className="text-xs text-ink-3">委员会成员</dt>
              <dd className="font-mono-num mt-1 font-serif text-2xl text-ink">
                {authors.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">精选长文外链</dt>
              <dd className="font-mono-num mt-1 font-serif text-2xl text-ink">
                {articles.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">人生困境专题</dt>
              <dd className="font-mono-num mt-1 font-serif text-2xl text-ink">
                14
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-5">
          <SerendipityCard pool={serendipityPool} dilemmaNames={dilemmaNames} />
        </div>
      </section>

      {/* 01 四大困境馆 */}
      <section className="py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
          <div>
            <p className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
              01 / 按此刻的困惑漫游
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl">
              十四座困境专题馆
            </h2>
          </div>
          <Link
            href="/dilemmas/"
            className="text-xs text-ink-2 no-underline hover:text-cinnabar"
          >
            查看全部困境总览 →
          </Link>
        </div>

        <div className="mt-8 space-y-10">
          {groups.map((group, gIdx) => (
            <div key={group.id}>
              <div className="mb-4 flex items-center gap-3">
                <span className="font-mono-num text-xs text-ink-3">
                  {padIndex(gIdx + 1)}
                </span>
                <h3 className="font-serif text-base font-semibold text-ink">
                  {group.name}
                </h3>
                <span className="h-px flex-1 bg-rule" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {group.dilemmas.map((d) => {
                  const info = dilemmaPreview.get(d.id);
                  return (
                    <Link
                      key={d.id}
                      href={`/dilemmas/${d.id}/`}
                      className="group flex flex-col justify-between border border-rule bg-paper p-4 no-underline transition-colors hover:border-control hover:bg-paper-2/60"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-serif text-lg font-semibold text-ink group-hover:text-cinnabar">
                            {d.name}
                          </span>
                          <span className="font-mono-num text-xs text-ink-3">
                            {info?.count ?? 0} 位
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-ink-2">
                          {d.example}
                        </p>
                      </div>

                      {info?.samples.length ? (
                        <div className="mt-4 flex items-center justify-between border-t border-rule/70 pt-3">
                          <div className="flex -space-x-2">
                            {info.samples.map((s) => (
                              <Mark
                                key={s.id}
                                mark={s.mark}
                                avatar={s.avatar}
                                variant="circle"
                                size={26}
                                className="ring-2 ring-paper"
                              />
                            ))}
                          </div>
                          <span className="text-[11px] text-ink-3 group-hover:text-ink">
                            进入专题 →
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

      {/* 02 精选人物卷宗 */}
      <section className="border-t border-rule py-16">
        <HomeGalleryTabs
          featured={featured}
          oneEssayGems={oneEssayGems}
          dilemmaNames={dilemmaNames}
        />
        <div className="mt-10 text-center">
          <Link href="/members/" className="btn-ghost">
            探索全部 {authors.length} 位委员会成员 →
          </Link>
        </div>
      </section>

      {/* 03 配套 AI Skill 联动 */}
      <section className="border-t border-rule py-16">
        <div className="border border-rule bg-paper-2/70 p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="font-mono-num text-[11px] tracking-[0.18em] text-cinnabar">
                03 / AGENT SKILL · 双端协同
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-ink sm:text-3xl">
                带着具体困境来？
                <br />
                把「人生董事会」装进你的 AI 助手。
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-2">
                网站负责安静地浏览与收藏，不设登录，也不在网页里塞聊天框。当你遇到真实的人生或职场难题时，安装配套的
                <code className="mx-1 rounded-[2px] bg-paper px-1.5 py-0.5 font-mono text-xs text-ink">
                  life-committee
                </code>
                Skill，你的 AI 客户端会直接从公开仓库拉取 438 位委员的真实档案，无需你手动下载代码，即可选出 3–5 位视角互补的委员并给出行动指引。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/skill/" className="btn-primary">
                  查看 Skill 使用指南
                </Link>
                <Link href="/board/" className="btn-ghost">
                  打开我的本地收藏
                </Link>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-5">
              {[
                {
                  step: "01",
                  title: "说出你的真实处境",
                  desc: "不用填问卷。像对一位清醒的朋友那样描述卡住你的事。",
                },
                {
                  step: "02",
                  title: "检索真实委员档案",
                  desc: "本地脚本确定性召回候选，严禁编造委员会外的作者或假链接。",
                },
                {
                  step: "03",
                  title: "得到破局路径与原文",
                  desc: "组合视角、方法与榜样，给出先读哪篇、本周做什么的具体建议。",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="flex gap-4 border border-rule bg-paper p-4"
                >
                  <span className="font-mono-num text-xs font-medium text-cinnabar">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="font-serif text-sm font-semibold text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-2">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
