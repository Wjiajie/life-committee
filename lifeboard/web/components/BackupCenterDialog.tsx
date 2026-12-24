"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  MAX_BACKUP_FILE_BYTES,
  MAX_ROUNDTABLE_SEATS,
  type BackupParseSuccess,
} from "@/lib/cache-core";
import { loadPreviewCorpus } from "@/lib/preview-corpus";
import type { AtlasMode, AtlasTheme, DebateStyle, ThemePreference } from "@/lib/types";
import {
  canUseBrowserStorage,
  downloadLocalBackup,
  OPEN_BACKUP_EVENT,
  resetEntireLocalCache,
  restoreFromBackupState,
  updateUserPreferences,
  useUserCache,
  validateLocalBackupText,
} from "@/lib/user-cache";

type Props = {
  /** 作为页面内嵌面板渲染，而非弹窗 */
  embedded?: boolean;
};

function formatIsoTime(iso: string | null): string {
  if (!iso) return "尚未下载备份";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

const emptySubscribe = () => () => {};

export function BackupCenterPanel({ embedded = false }: Props) {
  const cache = useUserCache();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [pendingBackup, setPendingBackup] = useState<{
    filename: string;
    parsed: BackupParseSuccess;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const storageAvailable = useSyncExternalStore(
    emptySubscribe,
    canUseBrowserStorage,
    () => true,
  );

  const processFile = useCallback(async (file: File) => {
    setParseError(null);
    setPendingBackup(null);
    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setParseError("所选文件超过 2 MB 限制，请确认选择正确的备份 JSON 文件。");
      return;
    }
    try {
      const text = await file.text();
      let validIds: Set<string> | undefined;
      try {
        const corpus = await loadPreviewCorpus();
        validIds = corpus.authorIdSet;
      } catch {
        // 离线或索引暂不可用时仍允许导入
      }
      const res = validateLocalBackupText(text, validIds);
      if (!res.ok) {
        setParseError(res.error);
        return;
      }
      setPendingBackup({ filename: file.name, parsed: res });
    } catch {
      setParseError("读取本地文件失败，请重试。");
    }
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
    e.target.value = "";
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  }

  function applyRestore(mode: "merge" | "replace") {
    if (!pendingBackup) return;
    restoreFromBackupState(pendingBackup.parsed.state, mode);
    setPendingBackup(null);
    setParseError(null);
  }

  const prefs = cache.preferences;

  return (
    <div className={embedded ? "space-y-6" : "space-y-5"}>
      {!storageAvailable ? (
        <div
          role="status"
          className="rounded-[8px] border border-accent/50 bg-[var(--accent-soft)] px-4 py-3 text-xs text-text"
        >
          当前浏览器限制了本地缓存（如隐私无痕模式），关闭标签页后数据可能丢失。请务必使用下方「下载到本地设备」保存 JSON 备份文件。
        </div>
      ) : null}

      {/* 当前浏览器缓存盘点 */}
      <div className="rounded-[10px] border border-border bg-bg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
          <div>
            <p className="font-mono-num text-[11px] tracking-[0.1em] text-text-3">
              BROWSER CACHE · SCHEMA V{cache.schemaVersion}
            </p>
            <h3 className="font-serif-display mt-0.5 text-base font-semibold text-text">
              当前浏览器缓存快照
            </h3>
          </div>
          <span className="font-mono-num text-xs text-text-3">
            上次备份：{formatIsoTime(cache.lastBackupAt)}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            {
              label: "圆桌席位",
              value: `${cache.data.roundtableSeats.length} / ${MAX_ROUNDTABLE_SEATS}`,
              accent: true,
            },
            {
              label: "收藏委员",
              value: `${cache.data.savedMembers.length} 位`,
              accent: false,
            },
            {
              label: "已读文章",
              value: `${cache.data.readArticles.length} 篇`,
              accent: false,
            },
            {
              label: "待读队列",
              value: `${cache.data.wantToReadArticles.length} 篇`,
              accent: false,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-[6px] border border-border bg-surface px-3 py-2"
            >
              <div
                className={`font-mono-num text-base font-semibold ${
                  stat.accent ? "text-accent" : "text-text"
                }`}
              >
                {stat.value}
              </div>
              <div className="text-[11px] text-text-3">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* 下载与导入主动作区 */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadLocalBackup()}
            className="btn-primary text-xs"
          >
            <span>⬇ 下载本地备份 (.json)</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-ghost text-xs"
          >
            <span>⬆ 从本地加载备份</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="选择本地 JSON 备份文件"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="ml-auto text-xs text-text-3 underline underline-offset-4 hover:text-accent"
            >
              重置全部缓存
            </button>
          ) : (
            <span className="ml-auto inline-flex items-center gap-2 rounded-[6px] border border-accent px-2.5 py-1 text-xs">
              <span className="text-accent">确认清空？</span>
              <button
                type="button"
                onClick={() => {
                  resetEntireLocalCache();
                  setConfirmReset(false);
                }}
                className="font-semibold text-accent underline"
              >
                确认
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-text-3"
              >
                取消
              </button>
            </span>
          )}
        </div>

        {/* 拖拽上传区 */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`mt-3 rounded-[8px] border border-dashed px-4 py-3 text-center text-xs transition-colors ${
            dragActive
              ? "border-accent bg-[var(--accent-soft)] text-accent-soft-text"
              : "border-border bg-surface/60 text-text-3"
          }`}
        >
          拖入{" "}
          <code className="font-mono-num text-text-2">.json</code> 备份文件即可导入
        </div>

        {parseError ? (
          <div
            role="alert"
            className="mt-3 rounded-[8px] border border-accent/60 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs text-accent-soft-text"
          >
            {parseError}
          </div>
        ) : null}

        {pendingBackup ? (
          <div className="mt-3 rounded-[8px] border border-read/60 bg-[var(--read-soft)] p-4 text-xs">
            <p className="font-semibold text-text">
              已解析本地备份：{pendingBackup.filename}（Schema v
              {pendingBackup.parsed.sourceVersion}）
            </p>
            <p className="mt-1 text-text-2">
              包含圆桌席位{" "}
              <strong className="font-mono-num text-text">
                {pendingBackup.parsed.state.data.roundtableSeats.length}
              </strong>{" "}
              席 · 收藏委员{" "}
              <strong className="font-mono-num text-text">
                {pendingBackup.parsed.state.data.savedMembers.length}
              </strong>{" "}
              位 · 已读{" "}
              <strong className="font-mono-num text-text">
                {pendingBackup.parsed.state.data.readArticles.length}
              </strong>{" "}
              篇 · 待读{" "}
              <strong className="font-mono-num text-text">
                {pendingBackup.parsed.state.data.wantToReadArticles.length}
              </strong>{" "}
              篇
              {pendingBackup.parsed.exportedAt
                ? ` · 导出于 ${formatIsoTime(pendingBackup.parsed.exportedAt)}`
                : ""}
            </p>
            {pendingBackup.parsed.warnings.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1 pl-4 text-accent-soft-text">
                {pendingBackup.parsed.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyRestore("merge")}
                className="btn-primary text-xs"
              >
                合并数据（保留本机偏好）
              </button>
              <button
                type="button"
                onClick={() => applyRestore("replace")}
                className="btn-ghost bg-surface text-xs"
              >
                完全覆盖恢复（含偏好）
              </button>
              <button
                type="button"
                onClick={() => setPendingBackup(null)}
                className="px-2.5 py-1 text-text-2 hover:text-text"
              >
                取消
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* 用户偏好设置（同步存入浏览器缓存与本地备份） */}
      <div className="rounded-[10px] border border-border bg-bg p-4">
        <p className="font-mono-num text-[11px] tracking-[0.1em] text-text-3">
          PREFERENCES · 个人偏好（随备份一并导出）
        </p>

        <div className="mt-3 grid gap-3.5 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-medium text-text">昼夜主题</span>
            <div className="mt-1.5 inline-flex rounded-[6px] border border-border bg-surface-2 p-0.5 text-xs">
              {(
                [
                  { id: "system", label: "跟随系统" },
                  { id: "light", label: "昼·书阁" },
                  { id: "dark", label: "夜·天文" },
                ] as Array<{ id: ThemePreference; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={prefs.theme === opt.id}
                  onClick={() => updateUserPreferences({ theme: opt.id })}
                  className={`min-h-7 rounded-[5px] px-2.5 transition-colors ${
                    prefs.theme === opt.id
                      ? "bg-surface font-medium text-text"
                      : "text-text-2 hover:text-text"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-text">
              星图默认视角
            </span>
            <div className="mt-1.5 inline-flex rounded-[6px] border border-border bg-surface-2 p-0.5 text-xs">
              {(
                [
                  { id: "sectors", label: "星域（标签）" },
                  { id: "zones", label: "交战区（问题）" },
                ] as Array<{ id: AtlasMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={prefs.atlasMode === opt.id}
                  onClick={() => updateUserPreferences({ atlasMode: opt.id })}
                  className={`min-h-7 rounded-[5px] px-2.5 transition-colors ${
                    prefs.atlasMode === opt.id
                      ? "bg-surface font-medium text-text"
                      : "text-text-2 hover:text-text"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-text">
              星图视口风格
            </span>
            <div className="mt-1.5 inline-flex rounded-[6px] border border-border bg-surface-2 p-0.5 text-xs">
              {(
                [
                  { id: "archival", label: "宣纸星盘" },
                  { id: "cosmic", label: "深空夜盘" },
                ] as Array<{ id: AtlasTheme; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={prefs.atlasTheme === opt.id}
                  onClick={() => updateUserPreferences({ atlasTheme: opt.id })}
                  className={`min-h-7 rounded-[5px] px-2.5 transition-colors ${
                    prefs.atlasTheme === opt.id
                      ? "bg-surface font-medium text-text"
                      : "text-text-2 hover:text-text"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-text">
              圆桌辩论默认风格
            </span>
            <div className="mt-1.5 inline-flex rounded-[6px] border border-border bg-surface-2 p-0.5 text-xs">
              {(
                [
                  { id: "sharp", label: "深度交锋" },
                  { id: "balanced", label: "平衡建构" },
                  { id: "socratic", label: "苏格拉底反问" },
                ] as Array<{ id: DebateStyle; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={prefs.debateStyle === opt.id}
                  onClick={() => updateUserPreferences({ debateStyle: opt.id })}
                  className={`min-h-7 rounded-[5px] px-2 transition-colors ${
                    prefs.debateStyle === opt.id
                      ? "bg-surface font-medium text-text"
                      : "text-text-2 hover:text-text"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-2.5 border-t border-border pt-3 text-xs text-text-2">
          <input
            type="checkbox"
            checked={prefs.hoverPreview}
            onChange={(e) =>
              updateUserPreferences({ hoverPreview: e.target.checked })
            }
            className="h-4 w-4"
          />
          <span>
            桌面端悬停文章标题或委员名时自动弹出递归预览（关闭后仅点击「预览」触发）
          </span>
        </label>
      </div>
    </div>
  );
}

export function BackupCenterDialog({
  openOnMount = false,
}: {
  openOnMount?: boolean;
} = {}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const openDialog = () => {
      const dlg = dialogRef.current;
      if (dlg && !dlg.open) dlg.showModal();
    };
    let rafId: number | null = null;
    if (openOnMount) {
      rafId = window.requestAnimationFrame(openDialog);
    }
    window.addEventListener(OPEN_BACKUP_EVENT, openDialog);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener(OPEN_BACKUP_EVENT, openDialog);
    };
  }, [openOnMount]);

  // Safari 等暂不支持 <dialog closedby="any"> 的点击遮罩轻关闭兜底
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg || "closedBy" in HTMLDialogElement.prototype) return;
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dlg.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dlg.close();
    };
    dlg.addEventListener("pointerdown", onDown);
    dlg.addEventListener("pointerup", onUp);
    return () => {
      dlg.removeEventListener("pointerdown", onDown);
      dlg.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="cmd-dialog"
      aria-labelledby="backup-dialog-title"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border bg-surface px-5 py-3.5">
        <div>
          <p className="font-mono-num text-[11px] tracking-[0.12em] text-text-3">
            LOCAL CACHE & BACKUP · 零后端纯本地存储
          </p>
          <h2
            id="backup-dialog-title"
            className="font-serif-display text-lg font-semibold text-text"
          >
            浏览器缓存与本地数据备份
          </h2>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="rounded-[6px] border border-border px-2.5 py-1 font-mono text-xs text-text-3 transition-colors hover:border-control hover:text-text"
        >
          Esc
        </button>
      </div>

      <div className="max-h-[72vh] overflow-y-auto p-5">
        <BackupCenterPanel />
      </div>
    </dialog>
  );
}
