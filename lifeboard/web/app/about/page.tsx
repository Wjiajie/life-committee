import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "关于与版权",
  description: "关于「人生董事会」的愿景、双端架构、数据策展方法与版权底线。",
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-2xl px-5 pb-16 pt-10">
      <p className="font-mono-num text-[11px] tracking-[0.14em] text-text-3">
        ABOUT · 关于本站
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-text sm:text-4xl">
        关于人生董事会
      </h1>

      <div className="prose-copy mt-8 space-y-6 text-[0.98rem] text-text">
        <p>
          「人生董事会」源于一个简单的愿望：把散落在互联网角落、真正认真探讨过「如何思考、工作、决策与生活」的四百余位作者与近六百篇长文，整理成一座安静、现代、可漫游的思想索引。昼为策展画廊，夜为思想沙龙。
        </p>

        <h2 className="pt-2 text-xl font-semibold text-text">
          为什么是「纯静态网站 + Agent Skill」？
        </h2>
        <p className="text-text-2">
          本站刻意不引入账号系统、云端数据库、广告或站内聊天框。静态网站专注于策展、视觉节奏与自由探索，终点永远是让你点击外链、去读作者的原文；当你需要结合自身具体处境寻找建议时，可以通过配套的{" "}
          <Link
            href="/skill/"
            className="text-text underline underline-offset-4 hover:text-accent"
          >
            life-committee Skill
          </Link>
          ，在你自己的 AI 客户端里直接从公开仓库拉取这份真实档案并展开深度问诊。
        </p>

        <h2 className="pt-2 text-xl font-semibold text-text">
          数据来源与版权底线
        </h2>
        <p className="text-text-2">
          本站不发布、不托管任何文章正文，仅展示公开的作者姓名、我们原创撰写的简介与一句话导读，以及指向公开原文出处与作者主站点的外部链接。所有外链文章的版权归原作者及原发布方所有。
        </p>

        <h2 className="pt-2 text-xl font-semibold text-text">
          隐私说明
        </h2>
        <p className="text-text-2">
          本站不收集任何个人信息，不加载第三方统计脚本，不发起任何后端存储请求。你在{" "}
          <Link
            href="/board/"
            className="text-text underline underline-offset-4 hover:text-accent"
          >
            我的收藏
          </Link>{" "}
          中保存的委员、已读记录、私密备忘以及昼/夜主题偏好，均仅保存在你当前设备的浏览器本地。
        </p>
      </div>
    </article>
  );
}
