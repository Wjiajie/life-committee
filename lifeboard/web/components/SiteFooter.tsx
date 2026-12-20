import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer mt-20 border-t border-border bg-surface pb-16">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-7 text-xs text-text-3 md:flex-row md:items-center md:justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 no-underline"
        >
          <span
            aria-hidden="true"
            className="font-serif-display flex h-6 w-6 items-center justify-center rounded-[2px] bg-accent text-[11px] font-bold leading-none text-accent-fg"
          >
            董
          </span>
          <span className="font-serif-display text-sm font-bold text-text">
            人生董事会
          </span>
        </Link>

        <nav
          aria-label="页脚导航"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-text-2"
        >
          <Link href="/atlas/" className="no-underline hover:text-text">
            思想星图
          </Link>
          <Link href="/members/" className="no-underline hover:text-text">
            委员会图谱
          </Link>
          <Link href="/articles/" className="no-underline hover:text-text">
            文章时间线
          </Link>
          <Link href="/dilemmas/" className="no-underline hover:text-text">
            交战区
          </Link>
          <Link href="/board/" className="no-underline hover:text-text">
            董事会圆桌
          </Link>
          <Link href="/skill/" className="no-underline hover:text-text">
            Skill
          </Link>
          <Link href="/about/" className="no-underline hover:text-text">
            关于
          </Link>
        </nav>
      </div>
    </footer>
  );
}
