import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="font-mono-num text-xs tracking-[0.2em] text-text-3">404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-text">
        这页不在名册之中
      </h1>
      <p className="mt-3 text-sm text-text-2">
        你要找的委员或页面可能已更名或不存在。不如回到首页重新漫游。
      </p>
      <div className="mt-8 flex justify-center gap-3">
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
