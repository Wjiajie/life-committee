import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-24 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/sky/armillary.webp"
        alt=""
        width={120}
        height={167}
        className="hero-celestial-img mb-6 h-auto w-[112px] opacity-85"
      />
      <p className="font-mono-num text-xs tracking-[0.2em] text-accent">404</p>
      <h1 className="font-serif-display mt-2 text-3xl font-bold tracking-[0.04em] text-text">
        这页不在星盘名册之中
      </h1>
      <p className="mt-3 text-sm text-text-2">
        你要找的委员或页面可能已更名或不存在。不如回到首页重新校准坐标。
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary">
          回到首页
        </Link>
        <Link href="/members/" className="btn-ghost">
          浏览全部委员
        </Link>
      </div>
    </div>
  );
}
