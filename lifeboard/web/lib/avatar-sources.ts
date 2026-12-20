import {
  WEBP_AVATARS_ENABLED,
  WEBP_MISSING_SLUGS,
} from "./generated-avatar-manifest";

const INK_AVATAR_RE = /^\/avatars\/([a-z0-9-]+)-ink\.png$/;

export type ResolvedAvatarWebp = {
  slug: string;
  src128: string;
  src384: string;
  srcSet: string;
};

/**
 * 将标准站内水墨 PNG 头像路径映射为响应式的 128w / 384w WebP 派生物。
 * 仅对构建期确认存在派生物的头像返回 WebP 源，避免任何情况下产生 404。
 */
export function resolveAvatarWebp(
  avatar: string | null | undefined,
  options?: {
    enabled?: boolean;
    missingSlugs?: ReadonlySet<string>;
  },
): ResolvedAvatarWebp | null {
  if (!avatar) return null;
  const enabled = options?.enabled ?? WEBP_AVATARS_ENABLED;
  if (!enabled) return null;

  const match = INK_AVATAR_RE.exec(avatar);
  if (!match) return null;
  const slug = match[1];
  const missing = options?.missingSlugs ?? WEBP_MISSING_SLUGS;
  if (missing.has(slug)) return null;

  const src128 = `/avatars-opt/${slug}-128.webp`;
  const src384 = `/avatars-opt/${slug}-384.webp`;
  return {
    slug,
    src128,
    src384,
    srcSet: `${src128} 128w, ${src384} 384w`,
  };
}
