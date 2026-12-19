import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-rule bg-paper-2/50">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-xs text-ink-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <p className="font-serif text-sm text-ink">人生董事会 · Life Committee</p>
          <p>
            纯静态思想者索引与阅读指南。本站不托管任何文章正文，所有外链均指向公开原文出处。
          </p>
          <p>零后端 · 零登录 · 零统计追踪 · 你的收藏仅保存在当前浏览器本地。</p>
        </div>
        <div className="flex flex-wrap gap-5 text-ink-2">
          <Link href="/members/" className="no-underline hover:text-ink">
            全部委员
          </Link>
          <Link href="/dilemmas/" className="no-underline hover:text-ink">
            困境馆
          </Link>
          <Link href="/skill/" className="no-underline hover:text-ink">
            AI Skill
          </Link>
          <Link href="/board/" className="no-underline hover:text-ink">
            我的收藏
          </Link>
          <Link href="/about/" className="no-underline hover:text-ink">
            关于与版权
          </Link>
        </div>
      </div>
    </footer>
  );
}
