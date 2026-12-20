import { SmartLink } from "@/components/SmartLink";

export function SiteFooter() {
  return (
    <footer className="site-footer mt-20 border-t border-border bg-surface pb-16">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-7 text-xs text-text-3 md:flex-row md:items-center md:justify-between">
        <SmartLink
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
        </SmartLink>

        <nav
          aria-label="页脚导航"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-text-2"
        >
          <SmartLink href="/atlas/" className="no-underline hover:text-text">
            思想星图
          </SmartLink>
          <SmartLink href="/members/" className="no-underline hover:text-text">
            委员会图谱
          </SmartLink>
          <SmartLink href="/articles/" className="no-underline hover:text-text">
            文章时间线
          </SmartLink>
          <SmartLink href="/dilemmas/" className="no-underline hover:text-text">
            交战区
          </SmartLink>
          <SmartLink href="/board/" className="no-underline hover:text-text">
            董事会圆桌
          </SmartLink>
          <SmartLink href="/skill/" className="no-underline hover:text-text">
            Skill
          </SmartLink>
          <SmartLink href="/about/" className="no-underline hover:text-text">
            关于
          </SmartLink>
        </nav>
      </div>
    </footer>
  );
}
