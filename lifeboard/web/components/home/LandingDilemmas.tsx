import Link from "next/link";
import { MoonPhaseIcon } from "@/components/BrandIdentity";
import { SmartLink } from "@/components/SmartLink";
import type { HomeDilemmaGroupShowcase } from "@/lib/home-showcase";

type Props = {
  groups: HomeDilemmaGroupShowcase[];
};

export function LandingDilemmas({ groups }: Props) {
  const totalDilemmas = groups.reduce((sum, g) => sum + g.dilemmas.length, 0);

  return (
    <section
      id="dilemmas"
      className="reveal-on-scroll mx-auto max-w-[1200px] border-t border-border px-5 py-20 sm:px-10 sm:py-28"
    >
      <div className="mb-12 flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="font-serif-display text-2xl font-semibold tracking-[0.06em] text-text sm:text-[2rem]">
          {totalDilemmas} 座交战区专题馆
        </h2>
        <Link
          href="/dilemmas/"
          className="border-b border-border pb-0.5 text-sm text-text-2 no-underline transition-colors hover:border-text hover:text-text"
        >
          查看全部 {totalDilemmas} 座困境馆 →
        </Link>
      </div>

      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        {groups.map((group, idx) => (
          <div key={group.id}>
            <div className="mb-4 text-text">
              <MoonPhaseIcon phase={(idx % 4) as 0 | 1 | 2 | 3} size={28} />
            </div>
            <h3 className="mb-2 flex items-baseline justify-between border-b border-text pb-3 text-[0.94rem] font-semibold text-text">
              <span>{group.name}</span>
              <span className="font-mono-num text-xs font-normal text-text-2">
                {group.dilemmas.length}
              </span>
            </h3>
            <ul>
              {group.dilemmas.map((d) => (
                <li
                  key={d.id}
                  className="border-b border-border/85 last:border-b-0"
                >
                  <SmartLink
                    href={`/dilemmas/${d.id}/`}
                    className="group grid gap-1.5 rounded-[4px] py-4 pr-2 no-underline transition-[padding,background-color] duration-200 hover:bg-[color-mix(in_oklab,var(--rose)_16%,transparent)] hover:pl-3"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <b className="font-serif-display text-[1.12rem] font-semibold text-text transition-colors group-hover:text-accent">
                        {d.name}
                      </b>
                      <em className="font-mono-num shrink-0 text-xs not-italic text-accent">
                        {d.count} 位委员
                      </em>
                    </div>
                    <p className="text-[13.5px] leading-[1.75] text-text-2">
                      {d.example}
                    </p>
                  </SmartLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
