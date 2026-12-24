import type { Metadata } from "next";
import Link from "next/link";
import { CopyBlock } from "@/components/CopyBlock";
import {
  loadArticles,
  loadAuthors,
  loadDilemmas,
  loadTags,
} from "@/lib/data";

export const metadata: Metadata = {
  title: "配套 AI Skill",
  description:
    "将「人生董事会」作为 Agent Skill 从 GitHub 公开仓库直接接入你的 AI 客户端，无需手动下载源码。",
};

const SKILL_REPO_URL =
  "https://github.com/Wjiajie/life-committee/tree/main/skills/life-committee";
const SKILL_RAW_URL =
  "https://raw.githubusercontent.com/Wjiajie/life-committee/main/skills/life-committee/SKILL.md";

const AGENT_PROMPT = `请访问 ${SKILL_RAW_URL}，按其中「首次远程读取与自动安装」步骤把「人生董事会」Skill 安装到你的 skills 目录，无需我手动下载仓库。`;

const CLI_CMD = `# 一键安装到当前项目
npx skills add Wjiajie/life-committee --skill life-committee

# 全局安装 / 指定客户端 / 跳过确认
npx skills add Wjiajie/life-committee --skill life-committee -g -a claude-code -y`;

const SAMPLE_PROMPTS = [
  "用人生董事会帮我看看：在大厂干了五年，绩效中规中矩，看不懂上面的晋升逻辑，越来越觉得工作没意义，但又不敢轻易裸辞。",
  "AI 工具越用越多，却感觉自己的基础技能在快速贬值。请人生董事会帮我重新定位护城河，推荐几篇高半衰期文章和思维模型。",
  `请参考 ${SKILL_RAW_URL} 帮我分析：一直想辞职做一人公司，但对收入很不踏实，请召集不同视角的委员给我一份可验证的行动路线。`,
];

export default async function SkillPage() {
  const [authors, articles, { groups }, tags] = await Promise.all([
    loadAuthors(),
    loadArticles(),
    loadDilemmas(),
    loadTags(),
  ]);
  const dilemmaCount = groups.reduce((sum, g) => sum + g.dilemmas.length, 0);

  return (
    <div className="mx-auto max-w-4xl px-5 pb-16 pt-10">
      <header className="grid items-center gap-6 border-b border-border pb-8 sm:grid-cols-[1fr_160px]">
        <div>
          <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
            AGENT SKILL
          </p>
          <h1 className="font-serif-display mt-1.5 text-3xl font-bold tracking-[0.04em] text-text sm:text-4xl">
            在 AI 客户端里召集董事会
          </h1>
          <p className="prose-copy mt-3 text-sm text-text-2">
            直接把公开仓库地址交给 Agent，自动拉取安装，无需手动克隆。
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={SKILL_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              在 GitHub 查看 Skill 目录 ↗
            </a>
            <a
              href={SKILL_RAW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost"
            >
              打开 SKILL.md 原文 ↗
            </a>
          </div>
        </div>
        <div className="hidden justify-self-end sm:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sky/planet.webp"
            alt=""
            width={160}
            height={75}
            className="hero-celestial-img h-auto w-[160px] opacity-90"
          />
        </div>
      </header>

      {/* 安装与使用：零手动下载 */}
      <section className="space-y-6 border-b border-border py-10">
        <div>
          <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
            INSTALLATION · 无需下载源码
          </p>
          <h2 className="font-serif-display mt-1 text-2xl font-semibold tracking-[0.03em] text-text">
            把地址交给 Agent，自动完成接入
          </h2>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-text">
            方式一（最推荐）：直接发一句话给你的 AI 助手
          </h3>
          <p className="prose-copy text-xs text-text-2">
            兼容 Antigravity、Claude Code、Codex、Cursor 等支持 Skills 的客户端。Agent 读取直链后会自动拉取所需的 4 个轻量文件，无需你手动操作 git。
          </p>
          <CopyBlock label="发给 AI 助手" content={AGENT_PROMPT} />
        </div>

        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-text">
            方式二：使用 skills CLI 一键安装
          </h3>
          <CopyBlock label="npx skills add" content={CLI_CMD} wrap={false} />
        </div>

        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-text">
            方式三：Skill 公开直链地址
          </h3>
          <p className="prose-copy text-xs text-text-2">
            如果你的 AI 工具支持直接读取网页 URL，也可以每次提问时直接附上这个地址：
          </p>
          <CopyBlock label="SKILL.md Raw URL" content={SKILL_RAW_URL} />
        </div>
      </section>

      {/* 四步工作流 */}
      <section className="border-b border-border py-10">
        <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
          HOW IT WORKS · 工作流
        </p>
        <h2 className="font-serif-display mt-1 text-2xl font-semibold tracking-[0.03em] text-text">
          Skill 如何帮你解决问题
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[
            {
              no: "01",
              title: "定焦真矛盾与定位偏差",
              body: "先帮你拆出表层焦虑背后的核心张力；描述清晰时直接进入组席，宽泛时最多追问一个聚焦问题。",
            },
            {
              no: "02",
              title: "检索真实档案与标签",
              body: `调用内置纯标准库脚本 lookup.py 按 ${dilemmaCount} 项困境与 ${tags.length} 个受控标签检索 ${authors.length} 位委员与 ${articles.length} 篇长文，严禁编造委员会外作者或假链接。`,
            },
            {
              no: "03",
              title: "提炼思维模型与互补席位",
              body: "挑选 3–5 位视角互补的委员（兼顾经典长文与 AI 时代新内容），明确提取所荐文章的核心思维模型与决策适用场景。",
            },
            {
              no: "04",
              title: "提出反问与破局推演",
              body: "给出本周可验证的 1–3 个具体动作，并留下 1–2 个帮助独立思考的反问/推演题，支持继续点名某位委员深度对话。",
            },
          ].map((s) => (
            <div
              key={s.no}
              className="rounded-[10px] border border-border bg-surface p-5 shadow-[0_6px_18px_-14px_rgba(58,47,39,0.18)]"
            >
              <span className="font-mono-num text-xs text-accent">{s.no}</span>
              <h3 className="mt-1.5 text-base font-semibold text-text">
                {s.title}
              </h3>
              <p className="prose-copy mt-2 text-sm text-text-2">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 示例提问 */}
      <section className="py-10">
        <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
          PROMPTS · 试试这样问
        </p>
        <h2 className="font-serif-display mt-1 text-2xl font-semibold tracking-[0.03em] text-text">
          三个真实困境示例
        </h2>
        <div className="mt-5 space-y-4">
          {SAMPLE_PROMPTS.map((prompt, i) => (
            <CopyBlock key={i} label={`示例 0${i + 1}`} content={prompt} />
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/members/" className="btn-primary">
            先去逛逛全部 {authors.length} 位委员
          </Link>
          <Link href="/dilemmas/" className="btn-ghost">
            按 {dilemmaCount} 项困境浏览 →
          </Link>
        </div>
      </section>
    </div>
  );
}
