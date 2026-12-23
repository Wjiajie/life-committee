import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const INK_SUFFIX = "-ink.png";

/**
 * 从 public/data/{authors,articles,tags,dilemmas}.json 生成精简压缩的客户端按需静态分包：
 * - public/data/client/members-index.json   （星图 + 委员会图谱 + 圆桌 + 托盘共享单包）
 * - public/data/client/articles-timeline.json（文章时间线 632 篇精简索引）
 * - public/data/client/preview-corpus.json   （单请求合并语料，去除 articles 冗余副本）
 * 同时扫描 public/avatars-opt/ 写出 lib/generated-avatar-manifest.ts，避免缺失 WebP 时 404。
 */
export function buildWebClientAssets(webRoot) {
  const publicDir = path.join(webRoot, "public");
  const dataDir = path.join(publicDir, "data");
  const clientDir = path.join(dataDir, "client");
  const avatarsDir = path.join(publicDir, "avatars");
  const avatarsOptDir = path.join(publicDir, "avatars-opt");
  const manifestPath = path.join(webRoot, "lib", "generated-avatar-manifest.ts");

  const authorsDoc = JSON.parse(
    fs.readFileSync(path.join(dataDir, "authors.json"), "utf8"),
  );
  const articlesDoc = JSON.parse(
    fs.readFileSync(path.join(dataDir, "articles.json"), "utf8"),
  );
  const tagsDoc = JSON.parse(
    fs.readFileSync(path.join(dataDir, "tags.json"), "utf8"),
  );
  const dilemmasDoc = JSON.parse(
    fs.readFileSync(path.join(dataDir, "dilemmas.json"), "utf8"),
  );

  const authors = authorsDoc.authors || [];
  const articles = articlesDoc.articles || [];
  const tags = tagsDoc.tags || [];
  const groups = dilemmasDoc.groups || [];

  const signatureIds = new Set(
    authors.map((a) => a.signature_article_id).filter(Boolean),
  );

  // 1. 统一精简委员索引（同时满足 AtlasMemberNode 与 MemberCardItem，零字段重复）
  const membersIndex = authors.map((a) => {
    const arts = a.articles || [];
    const sig =
      arts.find((x) => x.id === a.signature_article_id) ?? arts[0] ?? null;

    const tagSet = new Set();
    const allDilemmaSet = new Set(a.primary_dilemmas || []);
    let latestPublishedAt = null;
    for (const art of arts) {
      for (const tid of art.tags || []) tagSet.add(tid);
      for (const d of art.dilemmas || []) allDilemmaSet.add(d.id);
      if (
        !latestPublishedAt &&
        art.published_at &&
        art.date_status !== "undated"
      ) {
        latestPublishedAt = art.published_at;
      }
    }

    return {
      id: a.id,
      catalog_no: a.catalog_no,
      name: a.name,
      name_en: a.name_en,
      kind: a.kind,
      article_count: a.article_count,
      avatar: a.avatar ?? null,
      mark: a.mark,
      role: a.role,
      lens: a.lens || [],
      when_to_consult: a.when_to_consult || "",
      quote_hook: a.quote_hook || "",
      primary_dilemmas: a.primary_dilemmas || [],
      all_dilemmas: Array.from(allDilemmaSet),
      tags: Array.from(tagSet),
      latest_published_at: latestPublishedAt,
      featured: Boolean(a.featured),
      has_primary_site: Boolean(a.primary_site),
      signature_article: sig
        ? {
            id: sig.id,
            title: sig.title,
            url: sig.url ?? null,
            published_at: sig.published_at ?? null,
            date_status: sig.date_status ?? "undated",
            est_minutes: sig.est_minutes ?? null,
            mental_models: (sig.mental_models || []).slice(0, 3),
          }
        : null,
    };
  });

  // 2. 文章时间线精简索引（保持构建期严格日期倒序）
  const articlesTimeline = articles.map((art) => {
    const models = art.mental_models?.length
      ? art.mental_models
      : art.annotation?.mental_models || [];
    const scenarios = art.decision_scenarios?.length
      ? art.decision_scenarios
      : art.annotation?.decision_scenarios || [];
    const artTags = art.tags?.length ? art.tags : art.annotation?.tags || [];
    const dilemmaIds = (art.annotation?.dilemmas || []).map((d) => d.id);

    return {
      id: art.id,
      title: art.title,
      author_ids: art.author_ids || [],
      published_at: art.published_at ?? null,
      date_status: art.date_status ?? "undated",
      date_note: art.date_note ?? null,
      est_minutes: art.est_minutes ?? null,
      char_count: art.char_count ?? null,
      url: art.url ?? null,
      summary: art.summary || "",
      help: art.help ?? null,
      mental_models: models,
      decision_scenarios: scenarios,
      tags: artTags,
      dilemma_ids: dilemmaIds,
      is_signature: signatureIds.has(art.id),
    };
  });

  // 3. 单请求合并预览语料（authors 内已含全部 632 篇文章元数据，附 articleOrder 与多作者精确顺序）
  const multiAuthorIds = {};
  for (const art of articles) {
    if (Array.isArray(art.author_ids) && art.author_ids.length > 1) {
      multiAuthorIds[art.id] = art.author_ids;
    }
  }
  const previewCorpus = {
    version: 2,
    authors,
    tags,
    groups,
    articleOrder: articles.map((a) => a.id),
    multiAuthorIds,
  };

  fs.mkdirSync(clientDir, { recursive: true });
  const membersJson = JSON.stringify(membersIndex);
  const articlesJson = JSON.stringify(articlesTimeline);
  const corpusJson = JSON.stringify(previewCorpus);

  fs.writeFileSync(path.join(clientDir, "members-index.json"), membersJson);
  fs.writeFileSync(
    path.join(clientDir, "articles-timeline.json"),
    articlesJson,
  );
  fs.writeFileSync(path.join(clientDir, "preview-corpus.json"), corpusJson);

  // 4. 校验 WebP 派生物并生成安全清单，保证任何缺图都不会产生 404
  const hasOptDir = fs.existsSync(avatarsOptDir);
  const missingSlugs = [];
  let avatarCount = 0;

  if (fs.existsSync(avatarsDir)) {
    const entries = fs.readdirSync(avatarsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(INK_SUFFIX)) continue;
      avatarCount += 1;
      const slug = entry.name.slice(0, -INK_SUFFIX.length);
      if (!hasOptDir) {
        missingSlugs.push(slug);
        continue;
      }
      const p128 = path.join(avatarsOptDir, `${slug}-128.webp`);
      const p384 = path.join(avatarsOptDir, `${slug}-384.webp`);
      const ok128 = fs.existsSync(p128) && fs.statSync(p128).size > 0;
      const ok384 = fs.existsSync(p384) && fs.statSync(p384).size > 0;
      if (!ok128 || !ok384) {
        missingSlugs.push(slug);
      }
    }
  }
  missingSlugs.sort();

  const webpEnabled = hasOptDir && missingSlugs.length < avatarCount;
  const manifestLines = [
    "// 由 scripts/build-web-data.mjs 自动生成，请勿手工编辑",
    `export const WEBP_AVATARS_ENABLED = ${webpEnabled ? "true" : "false"};`,
    `export const WEBP_MISSING_SLUGS: ReadonlySet<string> = new Set(${JSON.stringify(missingSlugs)});`,
    "",
  ];
  const manifestText = manifestLines.join("\n");
  const prevManifest = fs.existsSync(manifestPath)
    ? fs.readFileSync(manifestPath, "utf8")
    : null;
  if (prevManifest !== manifestText) {
    fs.writeFileSync(manifestPath, manifestText, "utf8");
  }

  return {
    membersCount: membersIndex.length,
    articlesCount: articlesTimeline.length,
    membersIndexKB: +(Buffer.byteLength(membersJson) / 1024).toFixed(1),
    articlesTimelineKB: +(Buffer.byteLength(articlesJson) / 1024).toFixed(1),
    previewCorpusKB: +(Buffer.byteLength(corpusJson) / 1024).toFixed(1),
    avatarCount,
    webpReadyCount: avatarCount - missingSlugs.length,
    webpMissingCount: missingSlugs.length,
  };
}

const isDirectRun =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const webRoot = path.resolve(scriptDir, "..");
  const stats = buildWebClientAssets(webRoot);
  console.log(
    `[build-web-data] members=${stats.membersCount} (${stats.membersIndexKB}KB) ` +
      `articles=${stats.articlesCount} (${stats.articlesTimelineKB}KB) ` +
      `corpus=${stats.previewCorpusKB}KB ` +
      `webp=${stats.webpReadyCount}/${stats.avatarCount}`,
  );
}
