"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { loadSearchIndex } from "@/lib/search-index";
import { OPEN_BACKUP_EVENT, OPEN_SEARCH_EVENT } from "@/lib/user-cache";

const LazyCommandSearch = dynamic(
  () => import("@/components/CommandSearch").then((m) => m.CommandSearch),
  { ssr: false },
);

const LazyBackupCenterDialog = dynamic(
  () =>
    import("@/components/BackupCenterDialog").then((m) => m.BackupCenterDialog),
  { ssr: false },
);

type Props = {
  memberCount: number;
  articleCount: number;
  dilemmaCount: number;
  tagCount: number;
};

/**
 * 全局轻量弹窗挂载器：
 * 仅注册极轻量的快捷键与自定义事件监听，把 ⌘K 检索与本地备份对话框（共约 1000 行）
 * 拆出所有静态页面的首屏 JS 包，在首次触发时按需加载并立即打开。
 */
export function GlobalOverlays({
  memberCount,
  articleCount,
  dilemmaCount,
  tagCount,
}: Props) {
  const [searchMounted, setSearchMounted] = useState(false);
  const [searchReady, setSearchReady] = useState(false);
  const [backupMounted, setBackupMounted] = useState(false);

  const handleSearchReady = useCallback(() => {
    setSearchReady(true);
  }, []);

  useEffect(() => {
    if (searchReady) return;
    const triggerSearch = () => {
      void loadSearchIndex().catch(() => {});
      setSearchMounted(true);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        triggerSearch();
        return;
      }
      if (
        !inEditable &&
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      ) {
        e.preventDefault();
        triggerSearch();
      }
    };
    window.addEventListener(OPEN_SEARCH_EVENT, triggerSearch);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener(OPEN_SEARCH_EVENT, triggerSearch);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [searchReady]);

  useEffect(() => {
    if (backupMounted) return;
    const mountBackup = () => setBackupMounted(true);
    window.addEventListener(OPEN_BACKUP_EVENT, mountBackup);
    return () => window.removeEventListener(OPEN_BACKUP_EVENT, mountBackup);
  }, [backupMounted]);

  return (
    <>
      {searchMounted ? (
        <LazyCommandSearch
          memberCount={memberCount}
          articleCount={articleCount}
          dilemmaCount={dilemmaCount}
          tagCount={tagCount}
          openOnMount
          onReady={handleSearchReady}
        />
      ) : null}
      {backupMounted ? <LazyBackupCenterDialog openOnMount /> : null}
    </>
  );
}
