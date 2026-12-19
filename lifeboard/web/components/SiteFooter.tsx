import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer mt-20 border-t border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-xs text-text-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-text">
            人生董事会 · Life Committee
          </p>
          <p className="prose-copy">
            昼为策展画廊，夜为思想沙龙。纯静态认知校准档案库，本站不托管任何文章正文，所有外链均指向公开原文出处。
          </p>
          <p>零后端 · 零登录 · 零统计追踪 · 收藏与主题偏好仅保存在当前浏览器本地。</p>
        </div>
        <div className="flex flex-wrap gap-5 text-text-2">
          <Link href="/articles/" className="no-underline hover:text-text">
            文章时间线
          </Link>
          <Link href="/members/" className="no-underline hover:text-text">
            全部委员
          </Link>
          <Link href="/dilemmas/" className="no-underline hover:text-text">
            困境馆
          </Link>
          <Link href="/skill/" className="no-underline hover:text-text">
            AI Skill
          </Link>
          <Link href="/board/" className="no-underline hover:text-text">
            我的收藏
          </Link>
          <Link href="/about/" className="no-underline hover:text-text">
            关于与版权
          </Link>
        </div>
      </div>
    </footer>
  );
}
