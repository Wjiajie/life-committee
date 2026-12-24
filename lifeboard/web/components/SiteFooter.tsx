import { BrandIcon, BrandWordmark } from "@/components/BrandIdentity";
import { SmartLink } from "@/components/SmartLink";

export function SiteFooter() {
  return (
    <footer className="site-footer mt-16 border-t border-border bg-bg pb-20">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-10 text-sm text-text-2 md:flex-row md:items-center md:justify-between">
        <SmartLink
          href="/"
          aria-label="LifeCommittee · 人生董事会"
          className="inline-flex items-center gap-2.5 no-underline"
        >
          <BrandIcon size={26} />
          <BrandWordmark variant="footer" />
        </SmartLink>

        <nav
          aria-label="页脚导航"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.86rem] text-text-2"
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
