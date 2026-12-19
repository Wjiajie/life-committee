"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Mark } from "@/components/Mark";
import {
  clearSavedMembers,
  decodeShareHash,
  encodeShareHash,
  isStorageAvailable,
  mergeSavedMemberIds,
  removeMemberSaved,
  replaceSavedMemberIds,
  restoreMemberSaved,
  updateSavedNote,
  useSavedStore,
} from "@/lib/saved-storage";
import { readingMinutes } from "@/lib/format";
import type { MemberCardItem, SavedMemberEntry } from "@/lib/types";

type Props = {
  authorsById: Record<string, MemberCardItem>;
  dilemmaNames: Record<string, string>;
};

const emptySubscribe = () => () => {};
const hashSubscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export function BoardClient({ authorsById, dilemmaNames }: Props) {
  const saved = useSavedStore();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const rawHash = useSyncExternalStore(
    hashSubscribe,
    () => window.location.hash,
    () => "",
  );
  const [dismissedHash, setDismissedHash] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [undoItem, setUndoItem] = useState<{
    entry: SavedMemberEntry;
    index: number;
    name: string;
  } | null>(null);

  const storageOk = mounted ? isStorageAvailable() : true;
  const parsedIds =
    mounted && rawHash && rawHash !== dismissedHash
      ? decodeShareHash(rawHash)
      : null;
  const validShared = parsedIds
    ? parsedIds.filter((id) => Boolean(authorsById[id]))
    : [];
  const sharedIds = validShared.length ? validShared : null;
  const skippedSharedCount = parsedIds ? parsedIds.length - validShared.length : 0;

  useEffect(() => {
    if (!undoItem) return;
    const timer = window.setTimeout(() => setUndoItem(null), 5000);
    return () => window.clearTimeout(timer);
  }, [undoItem]);

  async function handleCopyShare() {
    const ids = saved.members.map((m) => m.id);
    if (!ids.length) return;
    const hash = encodeShareHash(ids);
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedMsg("分享链接已复制（不含私密备忘）");
      window.setTimeout(() => setCopiedMsg(null), 3000);
    } catch {
      setCopiedMsg(`请手动复制：${url}`);
    }
  }

  function handleRemove(id: string) {
    const name = authorsById[id]?.name || id;
    const { removed, index } = removeMemberSaved(id);
    if (removed) setUndoItem({ entry: removed, index, name });
  }

  function dismissShared() {
    setDismissedHash(rawHash);
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }

  if (!mounted) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-20 text-center text-sm text-ink-3">
        正在读取本机收藏…
      </div>
    );
  }

  const validSaved = saved.members
    .map((entry) => ({ entry, member: authorsById[entry.id] }))
    .filter((x): x is { entry: SavedMemberEntry; member: MemberCardItem } =>
      Boolean(x.member),
    );

  return (
    <div className="mx-auto max-w-5xl px-5 pb-16 pt-10">
      <header className="border-b border-rule pb-6">
        <p className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
          LOCAL COLLECTION · 纯本地收藏
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">
              我的收藏
            </h1>
            <p className="mt-2 text-sm text-ink-2">
              已收藏{" "}
              <span className="font-mono-num font-medium text-ink">
                {validSaved.length}
              </span>{" "}
              位委员 · 已读文章{" "}
              <span className="font-mono-num font-medium text-moss">
                {saved.readArticles.length}
              </span>{" "}
              篇 · 数据仅存于当前浏览器本地。
            </p>
          </div>

          {validSaved.length ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShare}
                className="btn-ghost text-xs"
              >
                复制分享链接
              </button>
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="btn-ghost text-xs text-ink-3 hover:text-cinnabar"
                >
                  清空收藏
                </button>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-[2px] border border-cinnabar px-2.5 py-1 text-xs">
                  <span className="text-cinnabar">确认清空？</span>
                  <button
                    type="button"
                    onClick={() => {
                      clearSavedMembers();
                      setConfirmClear(false);
                    }}
                    className="font-medium text-cinnabar underline"
                  >
                    确认
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-ink-3"
                  >
                    取消
                  </button>
                </span>
              )}
            </div>
          ) : null}
        </div>
      </header>

      {!storageOk ? (
        <div
          role="status"
          className="mt-6 border border-cinnabar/50 bg-[var(--cinnabar-soft)] px-4 py-3 text-xs text-ink"
        >
          当前浏览器环境限制了本地存储（例如隐私模式），刷新后收藏可能丢失。建议使用「复制分享链接」自行留存。
        </div>
      ) : null}

      {copiedMsg ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 border border-moss/40 bg-[var(--moss-soft)] px-4 py-2.5 text-xs text-moss"
        >
          {copiedMsg}
        </div>
      ) : null}

      {undoItem ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 flex items-center justify-between border border-rule bg-paper-2 px-4 py-2.5 text-xs text-ink"
        >
          <span>已将「{undoItem.name}」移出收藏。</span>
          <button
            type="button"
            onClick={() => {
              restoreMemberSaved(undoItem.entry, undoItem.index);
              setUndoItem(null);
            }}
            className="font-medium text-cinnabar underline"
          >
            撤销
          </button>
        </div>
      ) : null}

      {/* 分享链接预览条 */}
      {sharedIds ? (
        <section className="mt-6 border border-cinnabar/60 bg-paper-2 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-serif text-base font-semibold text-ink">
                这是一份分享来的收藏名册（共 {sharedIds.length} 位）
              </p>
              {skippedSharedCount > 0 ? (
                <p className="mt-0.5 text-xs text-ink-3">
                  另有 {skippedSharedCount} 位链接中的旧标识已不在名单内，已自动跳过。
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  mergeSavedMemberIds(sharedIds);
                  dismissShared();
                }}
                className="btn-primary text-xs"
              >
                合并到我的收藏
              </button>
              <button
                type="button"
                onClick={() => {
                  replaceSavedMemberIds(sharedIds);
                  dismissShared();
                }}
                className="btn-ghost text-xs"
              >
                替换为这份
              </button>
              <button
                type="button"
                onClick={dismissShared}
                className="px-2 py-1 text-ink-3 hover:text-ink"
              >
                仅预览 / 关闭
              </button>
            </div>
          </div>

          <ul className="mt-4 flex flex-wrap gap-2">
            {sharedIds.map((id) => {
              const m = authorsById[id];
              if (!m) return null;
              return (
                <li key={id}>
                  <Link
                    href={`/members/${id}/`}
                    className="inline-flex items-center gap-2 rounded-[2px] border border-rule bg-paper px-2.5 py-1 text-xs text-ink no-underline hover:border-control"
                  >
                    <Mark
                      mark={m.mark}
                      avatar={m.avatar}
                      variant="circle"
                      size={20}
                    />
                    <span>{m.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* 收藏主体 */}
      {!validSaved.length ? (
        <div className="my-16 border border-rule bg-paper-2/40 px-6 py-16 text-center">
          <div
            aria-hidden="true"
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-control font-serif text-xl text-ink-3"
          >
            席
          </div>
          <h2 className="mt-5 font-serif text-2xl text-ink">
            你的收藏夹还空着
          </h2>
          <p className="mt-2 text-sm text-ink-2">
            在委员会全景或任意人物志页面点击「收藏」，把最打动你的思想者留在这里。
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/members/" className="btn-primary">
              去委员会漫游
            </Link>
            <Link href="/" className="btn-ghost">
              回首页随机翻阅
            </Link>
          </div>
        </div>
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {validSaved.map(({ member }) => {
            const sig = member.signature_article;
            const sigRead = sig ? saved.readArticles.includes(sig.id) : false;
            return (
              <li
                key={member.id}
                className="flex flex-col border border-rule bg-paper p-5"
              >
                <div className="flex items-start gap-3.5">
                  <Link
                    href={`/members/${member.id}/`}
                    className="shrink-0 no-underline"
                  >
                    <Mark
                      mark={member.mark}
                      avatar={member.avatar}
                      name={member.name}
                      saved
                      variant="square"
                      size={60}
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-serif text-lg font-semibold leading-snug text-ink">
                      <Link
                        href={`/members/${member.id}/`}
                        className="no-underline hover:underline"
                      >
                        {member.name}
                      </Link>
                    </h2>
                    <p className="mt-0.5 line-clamp-1 text-xs text-ink-3">
                      {member.role}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {member.primary_dilemmas.slice(0, 2).map((did) => (
                        <Link
                          key={did}
                          href={`/dilemmas/${did}/`}
                          className="rounded-[1px] bg-paper-2 px-1.5 py-0.5 text-[11px] text-ink-3 no-underline hover:text-ink"
                        >
                          {dilemmaNames[did] || did}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                {member.quote_hook ? (
                  <p className="mt-3.5 border-l-2 border-rule pl-2.5 text-xs leading-relaxed text-ink-2">
                    {member.quote_hook}
                  </p>
                ) : null}

                {sig ? (
                  <div className="mt-4 border-t border-rule/80 pt-3 text-xs">
                    <p className="text-ink-3">
                      代表篇目{sigRead ? " · 已读 ✓" : ""}
                    </p>
                    {sig.url ? (
                      <a
                        href={sig.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 block font-serif text-sm text-ink underline decoration-rule underline-offset-4 hover:text-cinnabar"
                      >
                        《{sig.title}》 ↗
                      </a>
                    ) : (
                      <span className="mt-1 block font-serif text-sm text-ink">
                        《{sig.title}》
                      </span>
                    )}
                    <p className="mt-1 text-[11px] text-ink-3">
                      {readingMinutes(sig.char_count)}
                    </p>
                  </div>
                ) : null}

                <div className="mt-auto flex items-center justify-between pt-4 text-xs">
                  <Link
                    href={`/members/${member.id}/`}
                    className="text-ink-2 no-underline hover:text-ink"
                  >
                    查看全部 {member.article_count} 篇 →
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleRemove(member.id)}
                    className="text-ink-3 hover:text-cinnabar"
                  >
                    移出
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* 本机私密备忘 */}
      <section className="mt-12 border-t border-rule pt-8">
        <label
          htmlFor="private-note"
          className="block font-serif text-base font-semibold text-ink"
        >
          此刻的备忘（仅保存在本机浏览器，永不进入分享链接）
        </label>
        <p className="mt-1 text-xs text-ink-3">
          可以随手记下你当下卡住的问题、读后感，或准备向哪位委员请教的切入点。
        </p>
        <textarea
          id="private-note"
          rows={4}
          value={saved.note}
          onChange={(e) => updateSavedNote(e.target.value)}
          placeholder="写下你此刻想厘清的一件事……"
          className="mt-3 w-full rounded-[2px] border border-rule bg-paper-2/60 p-3.5 text-sm leading-relaxed text-ink placeholder:text-ink-3 focus:border-control focus:outline-none"
        />
      </section>
    </div>
  );
}
