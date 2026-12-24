import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

// 让 Node 26 原生 TS 执行器支持 Next.js 风格的无扩展名相对导入（如 "./cache-core"）
module.registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !/\.[a-z0-9]+$/i.test(specifier) &&
      context.parentURL
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const tsPath = path.resolve(parentDir, `${specifier}.ts`);
      if (fs.existsSync(tsPath)) {
        return { url: pathToFileURL(tsPath).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

const cacheCore = await import("../lib/cache-core.ts");
const promptMod = await import("../lib/roundtable-prompt.ts");
const atlasMod = await import("../lib/atlas-graph.ts");
const avatarSourcesMod = await import("../lib/avatar-sources.ts");
const previewCorpusMod = await import("../lib/preview-corpus.ts");
const homeShowcaseMod = await import("../lib/home-showcase.ts");
const atlasPaletteMod = await import("../components/atlas/palette.ts");
const webDataBuildMod = await import("../scripts/build-web-data.mjs");
const exportFixMod = await import("../scripts/fix-export-segments.mjs");

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(webRoot, "public", "data");

describe("cache-core: 7 席圆桌上限与迁移规则", () => {
  it("严格限制董事会圆桌最多 7 位委员，拒绝第 8 位并防重复", () => {
    let state = cacheCore.normalizeUserCache(null, "2026-12-20T00:00:00.000Z");
    for (let i = 1; i <= 7; i++) {
      const res = cacheCore.addRoundtableSeat(
        state,
        `member-${i}`,
        "2026-12-20T00:00:00.000Z",
      );
      assert.equal(res.status, "added");
      assert.equal(res.seatCount, i);
      state = res.state;
    }

    const dup = cacheCore.addRoundtableSeat(state, "member-3");
    assert.equal(dup.status, "already_seated");
    assert.equal(dup.seatCount, 7);

    const eighth = cacheCore.addRoundtableSeat(state, "member-8");
    assert.equal(eighth.status, "full");
    assert.equal(eighth.seatCount, 7);
    assert.equal(eighth.state.data.roundtableSeats.length, 7);
  });

  it("支持席位上下调序并安全处理边界", () => {
    let state = cacheCore.normalizeUserCache(null);
    state = cacheCore.addRoundtableSeat(state, "a").state;
    state = cacheCore.addRoundtableSeat(state, "b").state;
    state = cacheCore.addRoundtableSeat(state, "c").state;

    // 边界不动
    assert.equal(cacheCore.moveRoundtableSeat(state, "a", "up"), state);
    assert.equal(cacheCore.moveRoundtableSeat(state, "c", "down"), state);

    state = cacheCore.moveRoundtableSeat(state, "b", "up");
    assert.deepEqual(
      state.data.roundtableSeats.map((s) => s.id),
      ["b", "a", "c"],
    );
  });

  it("旧版 v2 迁移：保留全部收藏，前 7 位同步入席圆桌", () => {
    const members = Array.from({ length: 9 }, (_, i) => ({
      id: `m-${i + 1}`,
      savedAt: "2026-01-01T00:00:00.000Z",
    }));
    const migrated = cacheCore.migrateFromLegacySavedV2(
      {
        version: 2,
        members,
        readArticles: ["art-1"],
        note: "我的旧笔记",
      },
      "dark",
    );
    assert.equal(migrated.schemaVersion, 3);
    assert.equal(migrated.preferences.theme, "dark");
    assert.equal(migrated.data.roundtableSeats.length, 7);
    assert.equal(migrated.data.savedMembers.length, 9);
    assert.deepEqual(migrated.data.readArticles, ["art-1"]);
    assert.equal(migrated.data.note, "我的旧笔记");
  });

  it("标记已读时自动移出待读队列", () => {
    let state = cacheCore.normalizeUserCache(null);
    state = cacheCore.toggleWantToReadInState(state, "art-42").state;
    assert.deepEqual(state.data.wantToReadArticles, ["art-42"]);

    const res = cacheCore.toggleReadArticleInState(state, "art-42");
    assert.equal(res.isRead, true);
    assert.deepEqual(res.state.data.readArticles, ["art-42"]);
    assert.deepEqual(res.state.data.wantToReadArticles, []);
  });

  it("取消收藏或清空已入席委员时同步维护 roundtableSeats ⊆ savedMembers 不变量（防刷新复活）", () => {
    let state = cacheCore.normalizeUserCache(null);
    state = cacheCore.addRoundtableSeat(state, "ethan-mollick").state;
    assert.deepEqual(
      state.data.roundtableSeats.map((s) => s.id),
      ["ethan-mollick"],
    );
    assert.deepEqual(
      state.data.savedMembers.map((m) => m.id),
      ["ethan-mollick"],
    );

    const toggled = cacheCore.toggleSavedMemberInState(state, "ethan-mollick");
    assert.equal(toggled.isSaved, false);
    assert.equal(toggled.alsoRemovedFromSeat, true);
    assert.equal(toggled.state.data.roundtableSeats.length, 0);
    assert.equal(toggled.state.data.savedMembers.length, 0);

    // 模拟刷新重新 normalize：绝不会僵尸复活
    const afterReload = cacheCore.normalizeUserCache(toggled.state);
    assert.equal(afterReload.data.roundtableSeats.length, 0);
    assert.equal(afterReload.data.savedMembers.length, 0);

    // 批量入席严守 7 席上限
    const batch = cacheCore.addRoundtableSeatsBatchInState(afterReload, [
      "a",
      "b",
      "c",
      "d",
      "e",
      "f",
      "g",
      "h",
      "i",
    ]);
    assert.equal(batch.addedIds.length, 7);
    assert.equal(batch.skippedFull, 2);
    assert.equal(batch.seatCount, 7);

    const cleared = cacheCore.clearSavedMembersInState(batch.state);
    assert.equal(cleared.data.savedMembers.length, 0);
    assert.equal(cleared.data.roundtableSeats.length, 0);
  });
});

describe("cache-core: 本地 JSON 备份导出、严格校验与合并/覆盖恢复", () => {
  it("完整往返（export -> JSON -> parse -> replace restore）零信息丢失", () => {
    let state = cacheCore.normalizeUserCache(null, "2026-12-20T01:00:00.000Z");
    state = cacheCore.addRoundtableSeat(state, "charlie-munger").state;
    state = cacheCore.addRoundtableSeat(state, "ethan-mollick").state;
    state = cacheCore.toggleWantToReadInState(state, "art-100").state;
    state = cacheCore.toggleReadArticleInState(state, "art-200").state;
    state = {
      ...state,
      preferences: {
        ...state.preferences,
        theme: "dark",
        atlasMode: "zones",
        hoverPreview: false,
        debateStyle: "socratic",
      },
      data: {
        ...state.data,
        debateTopic: "AI 时代我的护城河在哪里？",
        note: "只保存在本地的私密反思",
      },
    };

    const envelope = cacheCore.buildBackupPayload(state, "2026-12-20T02:00:00.000Z");
    assert.equal(envelope.format, "life-committee-backup");
    assert.equal(envelope.summary.roundtableSeatCount, 2);
    assert.equal(envelope.summary.wantToReadCount, 1);

    const parsed = cacheCore.parseBackupPayload(
      JSON.stringify(envelope),
      new Set(["charlie-munger", "ethan-mollick"]),
    );
    assert.equal(parsed.ok, true);
    assert.equal(parsed.warnings.length, 0);

    const restored = cacheCore.applyBackupRestore(
      cacheCore.normalizeUserCache(null),
      parsed.state,
      "replace",
    );
    assert.equal(restored.state.preferences.theme, "dark");
    assert.equal(restored.state.preferences.atlasMode, "zones");
    assert.equal(restored.state.preferences.hoverPreview, false);
    assert.equal(restored.state.preferences.debateStyle, "socratic");
    assert.deepEqual(
      restored.state.data.roundtableSeats.map((s) => s.id),
      ["charlie-munger", "ethan-mollick"],
    );
    assert.equal(restored.state.data.debateTopic, "AI 时代我的护城河在哪里？");
    assert.equal(restored.state.data.note, "只保存在本地的私密反思");
  });

  it("合并恢复超出 7 席时准确截断至 7 席并将溢出保留在收藏库", () => {
    let local = cacheCore.normalizeUserCache(null);
    for (const id of ["a", "b", "c", "d", "e"]) {
      local = cacheCore.addRoundtableSeat(local, id).state;
    }
    let incoming = cacheCore.normalizeUserCache(null);
    for (const id of ["e", "f", "g", "h", "i"]) {
      incoming = cacheCore.addRoundtableSeat(incoming, id).state;
    }
    const merged = cacheCore.applyBackupRestore(local, incoming, "merge");
    assert.equal(merged.truncatedSeats, 2);
    assert.deepEqual(
      merged.state.data.roundtableSeats.map((s) => s.id),
      ["a", "b", "c", "d", "e", "f", "g"],
    );
    assert.equal(merged.state.data.savedMembers.length, 9);
  });

  it("拒绝损坏 JSON、数组、无关对象与超体积文件，且过滤已淘汰 ID 并提示", () => {
    assert.equal(cacheCore.parseBackupPayload("").ok, false);
    assert.equal(cacheCore.parseBackupPayload("{bad json").ok, false);
    assert.equal(cacheCore.parseBackupPayload("[]").ok, false);
    assert.equal(cacheCore.parseBackupPayload('{"hello":"world"}').ok, false);
    assert.equal(
      cacheCore.parseBackupPayload("x".repeat(cacheCore.MAX_BACKUP_FILE_BYTES + 10))
        .ok,
      false,
    );

    const payloadWithRetired = cacheCore.buildBackupPayload(
      cacheCore.addRoundtableSeat(
        cacheCore.addRoundtableSeat(cacheCore.normalizeUserCache(null), "valid-1")
          .state,
        "retired-999",
      ).state,
    );
    const parsed = cacheCore.parseBackupPayload(
      JSON.stringify(payloadWithRetired),
      new Set(["valid-1"]),
    );
    assert.equal(parsed.ok, true);
    assert.deepEqual(
      parsed.state.data.roundtableSeats.map((s) => s.id),
      ["valid-1"],
    );
    assert.ok(parsed.warnings.length > 0);
  });

  it("解析超 7 席 v3 备份时不丢失溢出席位、校验 prismPair，且合并旧版 v2 保留本机偏好与备忘长度限制", () => {
    // 构造 9 席但 savedMembers 为空的 v3 备份：第 8、9 席必须被保留进 savedMembers
    const nineSeatsPayload = JSON.stringify({
      app: "life-committee",
      format: "life-committee-backup",
      schemaVersion: 3,
      preferences: { theme: "light" },
      data: {
        roundtableSeats: Array.from({ length: 9 }, (_, i) => ({
          id: `m-${i + 1}`,
          savedAt: "2026-01-01T00:00:00.000Z",
        })),
        savedMembers: [],
        prismPair: ["retired-x", "m-2"],
      },
    });
    const validIds = new Set(Array.from({ length: 9 }, (_, i) => `m-${i + 1}`));
    const parsed9 = cacheCore.parseBackupPayload(nineSeatsPayload, validIds);
    assert.equal(parsed9.ok, true);
    assert.equal(parsed9.state.data.roundtableSeats.length, 7);
    assert.equal(parsed9.state.data.savedMembers.length, 9);
    assert.ok(validIds.has(parsed9.state.data.prismPair[0]));
    assert.equal(parsed9.state.data.prismPair[1], "m-2");

    // 合并旧版 v2 备份时保留本机偏好，且超长备忘不突破 20000 字符
    let local = cacheCore.normalizeUserCache(null);
    local = {
      ...local,
      preferences: {
        ...local.preferences,
        theme: "dark",
        atlasTheme: "archival",
        hoverPreview: false,
      },
      data: {
        ...local.data,
        note: "A".repeat(15000),
      },
    };
    const v2Parsed = cacheCore.parseBackupPayload(
      JSON.stringify({
        version: 2,
        members: [{ id: "m-1", savedAt: "2026-01-01T00:00:00.000Z" }],
        readArticles: [],
        note: "B".repeat(15000),
      }),
    );
    assert.equal(v2Parsed.ok, true);
    const merged = cacheCore.applyBackupRestore(local, v2Parsed.state, "merge");
    assert.equal(merged.state.preferences.theme, "dark");
    assert.equal(merged.state.preferences.atlasTheme, "archival");
    assert.equal(merged.state.preferences.hoverPreview, false);
    assert.ok(merged.state.data.note.length <= 20000);
  });
});

describe("roundtable-prompt: 动态阵营圆桌辩论 Prompt 生成", () => {
  const sampleSeats = Array.from({ length: 9 }, (_, i) => ({
    id: `m-${i + 1}`,
    catalog_no: i + 1,
    name: `委员${i + 1}`,
    name_en: `Member ${i + 1}`,
    role: "思想者",
    lens: ["透镜A", "透镜B"],
    when_to_consult: "遇到复杂决策时",
    quote_hook: "保持清醒判断",
    articles: [
      {
        title: `代表作 ${i + 1}`,
        published_at: i === 0 ? null : "2026-01-10",
        date_status: i === 0 ? "undated" : "verified",
        mental_models: ["第一性原理"],
        summary: "原创导读摘要",
        url: `https://example.com/${i + 1}`,
      },
    ],
  }));

  it("0 席时给出清晰提示而非崩溃", () => {
    const out = promptMod.buildRoundtableDebatePrompt({
      topic: "测试议题",
      seats: [],
    });
    assert.match(out, /尚未召集圆桌委员/);
    assert.match(out, /测试议题/);
  });

  it("超过 7 席传入时严格截断为 7 席并写入 1–7 阵营自主划分指令", () => {
    const out = promptMod.buildRoundtableDebatePrompt({
      topic: "要不要离开大厂做独立产品？",
      seats: sampleSeats,
      style: "sharp",
      includeArticleBriefs: true,
      includeNote: false,
      userNote: "绝不应泄露的私密笔记",
    });
    assert.match(out, /共 7 \/ 7 席/);
    assert.match(out, /最少 1 个阵营 ～ 最多 7 个阵营/);
    assert.match(out, /源站未标日期/);
    assert.match(out, /代表作 7/);
    assert.doesNotMatch(out, /代表作 8/);
    assert.doesNotMatch(out, /绝不应泄露的私密笔记/);
  });

  it("开启 includeNote 时正确注入补充背景", () => {
    const out = promptMod.buildRoundtableDebatePrompt({
      topic: "测试",
      seats: sampleSeats.slice(0, 3),
      includeNote: true,
      userNote: "这是我的补充背景",
    });
    assert.match(out, /最少 1 个阵营 ～ 最多 3 个阵营/);
    assert.match(out, /这是我的补充背景/);
  });

  it("1 席与 2 席 Prompt 不出现数学矛盾/空区间，且 lookup 命令使用真实 --id 参数", () => {
    const one = promptMod.buildRoundtableDebatePrompt({
      topic: "单席压力测试",
      seats: sampleSeats.slice(0, 1),
    });
    assert.doesNotMatch(one, /2 ≤ M < 1/);
    assert.match(one, /外部反方审计员/);

    const two = promptMod.buildRoundtableDebatePrompt({
      topic: "双席对撞测试",
      seats: sampleSeats.slice(0, 2),
    });
    assert.doesNotMatch(two, /2 ≤ M < 2/);
    assert.match(two, /最少 1 个阵营 ～ 最多 2 个阵营/);

    const cmd = promptMod.buildSkillLookupCommand(["charlie-munger", "ethan-mollick"]);
    assert.equal(
      cmd,
      "python skills/life-committee/scripts/lookup.py --id charlie-munger,ethan-mollick",
    );
    assert.doesNotMatch(cmd, /--member/);
    assert.doesNotMatch(cmd, /&&/);
  });
});

describe("atlas-graph: 基于真实 382 委员数据的【星域】与【交战区】拓扑计算", () => {
  const rawAuthors = JSON.parse(
    fs.readFileSync(path.join(dataDir, "authors.json"), "utf8"),
  ).authors;
  const rawDilemmas = JSON.parse(
    fs.readFileSync(path.join(dataDir, "dilemmas.json"), "utf8"),
  ).groups;
  const rawTags = JSON.parse(
    fs.readFileSync(path.join(dataDir, "tags.json"), "utf8"),
  ).tags;

  const atlasMembers = rawAuthors.map((a) => {
    const sig =
      a.articles.find((x) => x.id === a.signature_article_id) ??
      a.articles[0] ??
      null;
    const tagSet = new Set();
    const dilSet = new Set(a.primary_dilemmas);
    for (const art of a.articles) {
      for (const t of art.tags || []) tagSet.add(t);
      for (const d of art.dilemmas || []) dilSet.add(d.id);
    }
    return {
      id: a.id,
      catalog_no: a.catalog_no,
      name: a.name,
      name_en: a.name_en,
      role: a.role,
      mark: a.mark,
      avatar: a.avatar ?? null,
      featured: a.featured,
      article_count: a.article_count,
      primary_dilemmas: a.primary_dilemmas,
      all_dilemmas: Array.from(dilSet),
      tags: Array.from(tagSet),
      lens: a.lens,
      when_to_consult: a.when_to_consult,
      quote_hook: a.quote_hook,
      sig_id: sig?.id ?? null,
      sig_title: sig?.title ?? null,
      sig_url: sig?.url ?? null,
      sig_date: sig?.published_at ?? null,
      sig_status: sig?.date_status ?? "undated",
      sig_minutes: sig?.est_minutes ?? null,
      sig_models: (sig?.mental_models || []).slice(0, 3),
    };
  });

  const { sectors, zones, memberSectorMap } = atlasMod.buildAtlasTopology(
    atlasMembers,
    rawDilemmas,
    rawTags,
  );

  it("固定银河 382 颗星坐标安全、严格避开内环核心、低重叠且绝对确定", () => {
    assert.equal(atlasMembers.length, 382);
    assert.equal(sectors.length, 6);
    assert.equal(zones.length, 15);
    for (const s of sectors) {
      assert.ok(s.memberIds.length > 0, `星域 ${s.name} 应有关联委员`);
    }
    for (const z of zones) {
      assert.ok(z.primaryMemberIds.length >= 6, `交战区 ${z.name} 应有主攻委员`);
    }

    const starsA = atlasMod.buildFullStarfield(
      atlasMembers,
      sectors,
      memberSectorMap,
    );
    const starsB = atlasMod.buildFullStarfield(
      atlasMembers,
      sectors,
      memberSectorMap,
    );
    assert.equal(starsA.length, 382);
    assert.deepEqual(starsA, starsB, "两次计算结果必须逐位一致");

    for (const st of starsA) {
      assert.ok(Number.isFinite(st.x) && Number.isFinite(st.y));
      assert.equal(st.x, Math.round(st.x * 10) / 10);
      assert.equal(st.y, Math.round(st.y * 10) / 10);
      assert.ok(
        st.x >= 58 && st.x <= 942 && st.y >= 48 && st.y <= 672,
        `恒星 ${st.id} 坐标越界: (${st.x}, ${st.y})`,
      );
      const innerNorm =
        ((st.x - 500) / 220) ** 2 + ((st.y - 360) / 186) ** 2;
      assert.ok(
        innerNorm >= 0.98,
        `恒星 ${st.id} 侵入内环禁区: (${st.x}, ${st.y}) norm=${innerNorm.toFixed(3)}`,
      );
    }

    let minPairDist = Infinity;
    const nearestDists = [];
    for (let i = 0; i < starsA.length; i++) {
      let nearest = Infinity;
      for (let j = 0; j < starsA.length; j++) {
        if (i === j) continue;
        const d = Math.hypot(starsA[i].x - starsA[j].x, starsA[i].y - starsA[j].y);
        if (d < nearest) nearest = d;
        if (j > i && d < minPairDist) minPairDist = d;
      }
      nearestDists.push(nearest);
    }
    nearestDists.sort((a, b) => a - b);
    const medianNearest = nearestDists[Math.floor(nearestDists.length / 2)];
    assert.ok(
      minPairDist >= 14,
      `两两最小间距过小: ${minPairDist.toFixed(2)}px（要求 >= 14px）`,
    );
    assert.ok(
      medianNearest >= 20,
      `中位最近邻间距过小: ${medianNearest.toFixed(2)}px（要求 >= 20px）`,
    );
  });

  it("filterAndSortAtlasMembers: 全量返回无截断，支持星域子标、交战区角色与排序模式", () => {
    const allMembers = atlasMod.filterAndSortAtlasMembers({
      mode: "sectors",
      focus: null,
      members: atlasMembers,
      sectors,
      zones,
      memberSectorMap,
      seatedIds: [],
    });
    assert.equal(allMembers.length, 382);

    const aiSector = sectors.find((s) => s.id === "sector-ai");
    assert.ok(aiSector);
    const byTag = atlasMod.filterAndSortAtlasMembers({
      mode: "sectors",
      focus: { type: "sector", id: aiSector.id, tagId: "human-ai-workflow" },
      members: atlasMembers,
      sectors,
      zones,
      memberSectorMap,
      seatedIds: [],
    });
    assert.ok(byTag.length > 0);
    for (const m of byTag) assert.ok(m.tags.includes("human-ai-workflow"));

    const zonePrim = atlasMod.filterAndSortAtlasMembers({
      mode: "zones",
      focus: { type: "zone", id: "ai-shift" },
      members: atlasMembers,
      sectors,
      zones,
      memberSectorMap,
      seatedIds: [],
      zoneRoleFilter: "primary",
    });
    assert.ok(zonePrim.length > 0);
    for (const m of zonePrim) assert.ok(m.primary_dilemmas.includes("ai-shift"));

    const zoneSec = atlasMod.filterAndSortAtlasMembers({
      mode: "zones",
      focus: { type: "zone", id: "ai-shift" },
      members: atlasMembers,
      sectors,
      zones,
      memberSectorMap,
      seatedIds: [],
      zoneRoleFilter: "secondary",
    });
    for (const m of zoneSec) assert.ok(!m.primary_dilemmas.includes("ai-shift"));

    const byArticles = atlasMod.filterAndSortAtlasMembers({
      mode: "sectors",
      focus: null,
      members: atlasMembers,
      sectors,
      zones,
      memberSectorMap,
      seatedIds: [],
      sortMode: "articles",
    });
    for (let i = 1; i < byArticles.length; i++) {
      assert.ok(byArticles[i - 1].article_count >= byArticles[i].article_count);
    }

    const byLatest = atlasMod.filterAndSortAtlasMembers({
      mode: "sectors",
      focus: null,
      members: atlasMembers,
      sectors,
      zones,
      memberSectorMap,
      seatedIds: [],
      sortMode: "latest",
    });
    const dateKey = (m) => (!m.sig_date || m.sig_status === "undated" ? "" : m.sig_date);
    for (let i = 1; i < byLatest.length; i++) {
      assert.ok(dateKey(byLatest[i - 1]) >= dateKey(byLatest[i]));
    }

    const tailMember = atlasMembers[atlasMembers.length - 1];
    const memberLocked = atlasMod.filterAndSortAtlasMembers({
      mode: "sectors",
      focus: { type: "member", id: tailMember.id },
      members: atlasMembers,
      sectors,
      zones,
      memberSectorMap,
      seatedIds: [],
    });
    assert.equal(memberLocked[0].id, tailMember.id);
  });

  it("computeVirtualWindow: 正确处理空集、首屏、中段、触底、超大视口截断与预热不重叠", () => {
    const empty = atlasMod.computeVirtualWindow({
      scrollTop: 0,
      viewportHeight: 600,
      itemHeight: 112,
      totalCount: 0,
    });
    assert.equal(empty.visibleEnd, -1);
    assert.deepEqual(empty.prewarmIndices, []);

    const top = atlasMod.computeVirtualWindow({
      scrollTop: 0,
      viewportHeight: 620,
      itemHeight: 112,
      totalCount: 198,
    });
    assert.equal(top.visibleStart, 0);
    assert.ok(top.visibleEnd >= 4 && top.visibleEnd <= 5);
    assert.equal(top.primaryIndex, 0);
    assert.ok(top.prewarmIndices.every((idx) => idx > top.visibleEnd));

    const mid = atlasMod.computeVirtualWindow({
      scrollTop: 60 * 112,
      viewportHeight: 620,
      itemHeight: 112,
      totalCount: 198,
    });
    assert.equal(mid.visibleStart, 60);
    assert.ok(mid.visibleEnd <= 65);
    assert.ok(
      mid.prewarmIndices.every(
        (idx) => idx < mid.visibleStart || idx > mid.visibleEnd,
      ),
    );

    const end = atlasMod.computeVirtualWindow({
      scrollTop: 99999,
      viewportHeight: 620,
      itemHeight: 112,
      totalCount: 198,
    });
    assert.equal(end.visibleEnd, 197);

    const huge = atlasMod.computeVirtualWindow({
      scrollTop: 0,
      viewportHeight: 2400,
      itemHeight: 112,
      totalCount: 198,
      maxVisibleStars: 6,
    });
    assert.equal(huge.visibleEnd - huge.visibleStart + 1, 6);
  });

  it("resolveActiveLabelPositions: 6 颗紧密相邻同象限与边缘恒星标签零越界零重叠", () => {
    const crowded = [
      { id: "a", x: 860, y: 180, label: "Scott Alexander" },
      { id: "b", x: 870, y: 190, label: "Paul Graham" },
      { id: "c", x: 855, y: 202, label: "Andy Matuschak" },
      { id: "d", x: 865, y: 212, label: "Gwern Branwen" },
      { id: "e", x: 848, y: 222, label: "Derek Sivers" },
      { id: "f", x: 872, y: 230, label: "Naval Ravikant" },
    ];
    const resolved = atlasMod.resolveActiveLabelPositions(crowded);
    assert.equal(resolved.length, 6);

    const estimateW = (t) => {
      let w = 0;
      for (let i = 0; i < t.length; i++) w += t.charCodeAt(i) > 127 ? 11.2 : 6.6;
      return Math.max(28, w + 12);
    };
    const boxes = resolved.map((p, idx) => {
      const w = estimateW(crowded[idx].label);
      const left =
        p.anchor === "start" ? p.lx : p.anchor === "end" ? p.lx - w : p.lx - w / 2;
      return {
        id: p.id,
        left,
        right: left + w,
        top: p.ly - 9,
        bottom: p.ly + 9,
      };
    });
    for (const b of boxes) {
      assert.ok(b.left >= 15 && b.right <= 985, `标签 ${b.id} 水平越界`);
      assert.ok(b.top >= 12 && b.bottom <= 710, `标签 ${b.id} 垂直越界`);
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        assert.ok(
          !(overlapX > 0 && overlapY > 0),
          `标签 ${a.id} 与 ${b.id} 发生重叠: (${overlapX.toFixed(1)}, ${overlapY.toFixed(1)})`,
        );
      }
    }
  });

  it("computeGalaxyFrame: 全部 6 大星域与 15 项交战区首/中/末三窗口激活星均零断链", () => {
    const starfield = atlasMod.buildFullStarfield(
      atlasMembers,
      sectors,
      memberSectorMap,
    );
    const starById = new Map(starfield.map((st) => [st.id, st]));
    const sectorInners = atlasMod.buildInnerNodes("sectors", sectors, zones);
    const zoneInners = atlasMod.buildInnerNodes("zones", sectors, zones);

    for (const node of sectorInners) {
      assert.equal(node.x, Math.round(node.x * 10) / 10);
      assert.equal(node.y, Math.round(node.y * 10) / 10);
      assert.match(node.archivalHex, /^#[0-9A-F]{6}$/i);
      assert.notEqual(node.archivalHex, node.accentHex);
    }
    for (const node of zoneInners) {
      assert.equal(node.x, Math.round(node.x * 10) / 10);
      assert.equal(node.y, Math.round(node.y * 10) / 10);
      assert.match(node.archivalHex, /^#[0-9A-F]{6}$/i);
    }

    for (const s of sectors) {
      const matched = atlasMod.filterAndSortAtlasMembers({
        mode: "sectors",
        focus: { type: "sector", id: s.id },
        members: atlasMembers,
        sectors,
        zones,
        memberSectorMap,
        seatedIds: [],
      });
      const sampleStarts = [0, Math.floor(matched.length / 2), Math.max(0, matched.length - 6)];
      for (const startIdx of sampleStarts) {
        const win = atlasMod.computeVirtualWindow({
          scrollTop: startIdx * 112,
          viewportHeight: 620,
          itemHeight: 112,
          totalCount: matched.length,
        });
        const frame = atlasMod.computeGalaxyFrame({
          mode: "sectors",
          focus: { type: "sector", id: s.id },
          innerNodes: sectorInners,
          starById,
          matchedMembers: matched,
          window: win,
          spotlightMemberId: null,
          memberSectorMap,
          seatedSet: new Set(),
        });
        const linked = new Set(
          frame.edges
            .filter((e) => e.sourceId === s.id && e.tier !== "prewarm")
            .map((e) => e.targetId),
        );
        for (const st of frame.activeStars) {
          assert.ok(
            linked.has(st.member.id),
            `星域 ${s.id} 窗口 @${startIdx} 遗漏 ${st.member.id} 主航线`,
          );
        }
      }
    }

    for (const z of zones) {
      const matched = atlasMod.filterAndSortAtlasMembers({
        mode: "zones",
        focus: { type: "zone", id: z.id },
        members: atlasMembers,
        sectors,
        zones,
        memberSectorMap,
        seatedIds: [],
      });
      const sampleStarts = [0, Math.floor(matched.length / 2), Math.max(0, matched.length - 6)];
      for (const startIdx of sampleStarts) {
        const win = atlasMod.computeVirtualWindow({
          scrollTop: startIdx * 112,
          viewportHeight: 620,
          itemHeight: 112,
          totalCount: matched.length,
        });
        const frame = atlasMod.computeGalaxyFrame({
          mode: "zones",
          focus: { type: "zone", id: z.id },
          innerNodes: zoneInners,
          starById,
          matchedMembers: matched,
          window: win,
          spotlightMemberId: null,
          memberSectorMap,
          seatedSet: new Set(),
        });
        const linked = new Set(
          frame.edges
            .filter((e) => e.sourceId === z.id && e.tier !== "prewarm")
            .map((e) => e.targetId),
        );
        for (const st of frame.activeStars) {
          assert.ok(
            linked.has(st.member.id),
            `交战区 ${z.id} 窗口 @${startIdx} 遗漏 ${st.member.id} 航线`,
          );
        }
      }
    }
  });
});

describe("fix-export-segments: 扁平化 Windows 静态导出异常 RSC 目录", () => {
  it("将单层与多层动态 __next.* 目录还原为点分平面文件，保护 _next/ 且幂等", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lifeboard-export-fix-"));
    try {
      // 模拟 Windows 下 Next.js 16.4.6 错误输出的目录结构
      fs.mkdirSync(path.join(tmp, "_next", "static", "chunks"), { recursive: true });
      fs.writeFileSync(path.join(tmp, "_next", "static", "chunks", "app.js"), "ok");

      fs.mkdirSync(path.join(tmp, "board", "__next.board"), { recursive: true });
      fs.writeFileSync(
        path.join(tmp, "board", "__next.board", "__PAGE__.txt"),
        "board-rsc",
      );

      fs.mkdirSync(path.join(tmp, "dilemmas", "office", "__next.dilemmas", "$d$id"), {
        recursive: true,
      });
      fs.writeFileSync(
        path.join(tmp, "dilemmas", "office", "__next.dilemmas", "$d$id", "__PAGE__.txt"),
        "office-rsc",
      );

      const first = exportFixMod.flattenBrokenStaticSegmentDirs(tmp);
      assert.equal(first.flattenedDirs, 2);
      assert.equal(first.movedFiles, 2);

      assert.equal(
        fs.readFileSync(path.join(tmp, "board", "__next.board.__PAGE__.txt"), "utf8"),
        "board-rsc",
      );
      assert.equal(
        fs.readFileSync(
          path.join(tmp, "dilemmas", "office", "__next.dilemmas.$d$id.__PAGE__.txt"),
          "utf8",
        ),
        "office-rsc",
      );
      assert.equal(fs.existsSync(path.join(tmp, "board", "__next.board")), false);
      assert.equal(
        fs.existsSync(path.join(tmp, "dilemmas", "office", "__next.dilemmas")),
        false,
      );
      assert.equal(
        fs.readFileSync(path.join(tmp, "_next", "static", "chunks", "app.js"), "utf8"),
        "ok",
      );

      // 幂等二次运行：不报错且无额外改动
      const second = exportFixMod.flattenBrokenStaticSegmentDirs(tmp);
      assert.equal(second.flattenedDirs, 0);
      assert.equal(second.movedFiles, 0);

      // 目录不存在时明确报错
      assert.throws(() =>
        exportFixMod.flattenBrokenStaticSegmentDirs(path.join(tmp, "missing-dir")),
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe("performance assets: WebP 头像映射、预计算星图与客户端数据分包一致性", () => {
  it("avatar-sources: 正确解析站内水墨 PNG 并在缺失/禁用/外链场景安全回退", () => {
    const ok = avatarSourcesMod.resolveAvatarWebp("/avatars/paul-graham-ink.png", {
      enabled: true,
      missingSlugs: new Set(),
    });
    assert.deepEqual(ok, {
      slug: "paul-graham",
      src128: "/avatars-opt/paul-graham-128.webp",
      src384: "/avatars-opt/paul-graham-384.webp",
      srcSet:
        "/avatars-opt/paul-graham-128.webp 128w, /avatars-opt/paul-graham-384.webp 384w",
    });

    assert.equal(
      avatarSourcesMod.resolveAvatarWebp("/avatars/paul-graham-ink.png", {
        enabled: true,
        missingSlugs: new Set(["paul-graham"]),
      }),
      null,
    );
    assert.equal(
      avatarSourcesMod.resolveAvatarWebp("/avatars/paul-graham-ink.png", {
        enabled: false,
        missingSlugs: new Set(),
      }),
      null,
    );
    assert.equal(
      avatarSourcesMod.resolveAvatarWebp("https://example.com/a-ink.png", {
        enabled: true,
        missingSlugs: new Set(),
      }),
      null,
    );
    assert.equal(avatarSourcesMod.resolveAvatarWebp(null), null);
    assert.equal(avatarSourcesMod.resolveAvatarWebp(""), null);
  });

  it("build-web-data + reconstructArticlesFromAuthors: 完整复原 632 篇文章且顺序与多作者 ID 零丢失", () => {
    const stats = webDataBuildMod.buildWebClientAssets(webRoot);
    assert.equal(stats.membersCount, 382);
    assert.equal(stats.articlesCount, 632);
    assert.equal(stats.webpMissingCount, 0);
    assert.equal(stats.webpReadyCount, stats.avatarCount);

    const corpusDoc = JSON.parse(
      fs.readFileSync(
        path.join(dataDir, "client", "preview-corpus.json"),
        "utf8",
      ),
    );
    const origArticles = JSON.parse(
      fs.readFileSync(path.join(dataDir, "articles.json"), "utf8"),
    ).articles;

    const { articles, articleById } =
      previewCorpusMod.reconstructArticlesFromAuthors(
        corpusDoc.authors,
        corpusDoc.articleOrder,
        corpusDoc.multiAuthorIds,
      );

    assert.equal(articles.length, origArticles.length);
    assert.deepEqual(
      articles.map((a) => a.id),
      origArticles.map((a) => a.id),
      "复原文章顺序必须与 articles.json 严格一致",
    );

    for (const orig of origArticles) {
      const rec = articleById[orig.id];
      assert.ok(rec, `缺失复原文章 ${orig.id}`);
      assert.deepEqual(
        rec.author_ids,
        orig.author_ids,
        `文章 ${orig.id} 多作者 author_ids 顺序与成员必须精确一致`,
      );
    }
  });

  it("computeGalaxyFrame: 传入 precomputed 索引与全量扫描输出完全一致", () => {
    const rawAuthors = JSON.parse(
      fs.readFileSync(path.join(dataDir, "authors.json"), "utf8"),
    ).authors;
    const rawDilemmas = JSON.parse(
      fs.readFileSync(path.join(dataDir, "dilemmas.json"), "utf8"),
    ).groups;
    const rawTags = JSON.parse(
      fs.readFileSync(path.join(dataDir, "tags.json"), "utf8"),
    ).tags;
    const clientMembers = JSON.parse(
      fs.readFileSync(
        path.join(dataDir, "client", "members-index.json"),
        "utf8",
      ),
    );
    assert.equal(clientMembers.length, rawAuthors.length);

    const atlasMembers = clientMembers.map((item) => ({
      id: item.id,
      catalog_no: item.catalog_no,
      name: item.name,
      name_en: item.name_en,
      role: item.role,
      mark: item.mark,
      avatar: item.avatar ?? null,
      featured: item.featured,
      article_count: item.article_count,
      primary_dilemmas: item.primary_dilemmas,
      all_dilemmas: item.all_dilemmas,
      tags: item.tags,
      lens: item.lens,
      when_to_consult: item.when_to_consult,
      quote_hook: item.quote_hook,
      sig_id: item.signature_article?.id ?? null,
      sig_title: item.signature_article?.title ?? null,
      sig_url: item.signature_article?.url ?? null,
      sig_date: item.signature_article?.published_at ?? null,
      sig_status: item.signature_article?.date_status ?? "undated",
      sig_minutes: item.signature_article?.est_minutes ?? null,
      sig_models: (item.signature_article?.mental_models || []).slice(0, 3),
    }));

    const { sectors, zones, memberSectorMap } = atlasMod.buildAtlasTopology(
      atlasMembers,
      rawDilemmas,
      rawTags,
    );
    const starfield = atlasMod.buildFullStarfield(
      atlasMembers,
      sectors,
      memberSectorMap,
    );
    const starById = new Map(starfield.map((st) => [st.id, st]));
    const inners = atlasMod.buildInnerNodes("zones", sectors, zones);
    const focus = { type: "zone", id: "ai-shift" };
    const matched = atlasMod.filterAndSortAtlasMembers({
      mode: "zones",
      focus,
      members: atlasMembers,
      sectors,
      zones,
      memberSectorMap,
      seatedIds: ["paul-graham"],
    });
    const win = atlasMod.computeVirtualWindow({
      scrollTop: 5 * 112,
      viewportHeight: 580,
      itemHeight: 112,
      totalCount: matched.length,
    });
    const seatedSet = new Set(["paul-graham"]);
    const baseFrame = atlasMod.computeGalaxyFrame({
      mode: "zones",
      focus,
      innerNodes: inners,
      starById,
      matchedMembers: matched,
      window: win,
      spotlightMemberId: null,
      memberSectorMap,
      seatedSet,
    });
    const fastFrame = atlasMod.computeGalaxyFrame({
      mode: "zones",
      focus,
      innerNodes: inners,
      starById,
      matchedMembers: matched,
      window: win,
      spotlightMemberId: null,
      memberSectorMap,
      seatedSet,
      precomputed: {
        innerMap: new Map(inners.map((n) => [n.id, n])),
        matchedIdSet: new Set(matched.map((m) => m.id)),
        primaryZoneMemberSet: new Set(
          matched
            .filter((m) => m.primary_dilemmas.includes("ai-shift"))
            .map((m) => m.id),
        ),
      },
    });
    assert.deepEqual(fastFrame, baseFrame);
  });

  it("buildFullStarfield: 同 members 引用但 sectors/memberSectorMap 变化时不会命中过期缓存", () => {
    const rawDilemmas = JSON.parse(
      fs.readFileSync(path.join(dataDir, "dilemmas.json"), "utf8"),
    ).groups;
    const rawTags = JSON.parse(
      fs.readFileSync(path.join(dataDir, "tags.json"), "utf8"),
    ).tags;
    const clientMembers = JSON.parse(
      fs.readFileSync(
        path.join(dataDir, "client", "members-index.json"),
        "utf8",
      ),
    );
    const atlasMembers = clientMembers.slice(0, 20).map((item) => ({
      id: item.id,
      catalog_no: item.catalog_no,
      name: item.name,
      name_en: item.name_en,
      role: item.role,
      mark: item.mark,
      avatar: item.avatar ?? null,
      featured: item.featured,
      article_count: item.article_count,
      primary_dilemmas: item.primary_dilemmas,
      all_dilemmas: item.all_dilemmas,
      tags: item.tags,
      lens: item.lens,
      when_to_consult: item.when_to_consult,
      quote_hook: item.quote_hook,
      sig_id: item.signature_article?.id ?? null,
      sig_title: item.signature_article?.title ?? null,
      sig_url: item.signature_article?.url ?? null,
      sig_date: item.signature_article?.published_at ?? null,
      sig_status: item.signature_article?.date_status ?? "undated",
      sig_minutes: item.signature_article?.est_minutes ?? null,
      sig_models: (item.signature_article?.mental_models || []).slice(0, 3),
    }));

    const { sectors, memberSectorMap } = atlasMod.buildAtlasTopology(
      atlasMembers,
      rawDilemmas,
      rawTags,
    );
    const first = atlasMod.buildFullStarfield(
      atlasMembers,
      sectors,
      memberSectorMap,
    );
    const sameRef = atlasMod.buildFullStarfield(
      atlasMembers,
      sectors,
      memberSectorMap,
    );
    assert.equal(sameRef, first, "完全相同输入引用应命中 WeakMap 缓存");

    const reversedSectors = [...sectors].reverse();
    const shiftedMap = Object.fromEntries(
      atlasMembers.map((m) => [m.id, [reversedSectors[0].id]]),
    );
    const updated = atlasMod.buildFullStarfield(
      atlasMembers,
      reversedSectors,
      shiftedMap,
    );
    assert.notEqual(updated, first, "sectors/memberSectorMap 变化不得返回旧缓存引用");
    assert.ok(
      updated.every((pt) => pt.sectorId === reversedSectors[0].id),
      "所有星点应映射到更新后的主星域",
    );
  });
});

describe("home-showcase: 首页 5 幕产品叙事数据与真实委员引用校验", () => {
  it("从真实 JSON 构建 5 个情景预设、背景星幕、肖像画廊带与 15 项交战区", () => {
    const authors = JSON.parse(
      fs.readFileSync(path.join(dataDir, "authors.json"), "utf8"),
    ).authors;
    const articles = JSON.parse(
      fs.readFileSync(path.join(dataDir, "articles.json"), "utf8"),
    ).articles;
    const groups = JSON.parse(
      fs.readFileSync(path.join(dataDir, "dilemmas.json"), "utf8"),
    ).groups;
    const tags = JSON.parse(
      fs.readFileSync(path.join(dataDir, "tags.json"), "utf8"),
    ).tags;

    const showcase = homeShowcaseMod.buildHomeShowcaseData({
      authors,
      groups,
      articleCount: articles.length,
      tagCount: tags.length,
    });

    assert.equal(showcase.scenarios.length, 5);
    const authorById = new Map(authors.map((a) => [a.id, a]));
    const dilemmaIds = new Set(groups.flatMap((g) => g.dilemmas.map((d) => d.id)));

    for (const s of showcase.scenarios) {
      assert.ok(dilemmaIds.has(s.dilemmaId), `情景困境 ID 必须真实存在: ${s.dilemmaId}`);
      assert.equal(s.seats.length, 5, `${s.id} 必须恰好包含 5 个席位`);
      const seatIdSet = new Set(s.seats.map((m) => m.id));
      assert.equal(seatIdSet.size, 5, `${s.id} 席位不得重复`);
      for (const m of s.seats) {
        const raw = authorById.get(m.id);
        assert.ok(raw, `委员必须存在于 authors.json: ${m.id}`);
        assert.ok(m.name && m.name.trim().length > 0, `${m.id} 姓名不得为空`);
        assert.ok(Boolean(m.avatar), `${m.id} 应具备 verified 头像`);
        assert.ok(m.quote_hook && m.quote_hook.trim().length > 0, `${m.id} quote_hook 不得为空`);
      }
      assert.ok(seatIdSet.has(s.campA.member.id), `${s.id} campA 必须在席位中`);
      assert.ok(seatIdSet.has(s.campB.member.id), `${s.id} campB 必须在席位中`);
      assert.notEqual(s.campA.member.id, s.campB.member.id, `${s.id} 两派代表不应为同一人`);
    }

    assert.equal(showcase.heroBackdropMembers.length, 10);
    assert.equal(new Set(showcase.heroBackdropMembers.map((m) => m.id)).size, 10);

    assert.equal(showcase.highlightPortraitSamples.length, 8);
    assert.equal(new Set(showcase.highlightPortraitSamples.map((m) => m.id)).size, 8);

    assert.equal(showcase.portraitRibbonMembers.length, 18);
    assert.equal(new Set(showcase.portraitRibbonMembers.map((m) => m.id)).size, 18);
    assert.ok(showcase.portraitRibbonMembers.every((m) => Boolean(m.avatar)));

    assert.equal(showcase.dilemmaGroups.length, 4);
    assert.equal(
      showcase.dilemmaGroups.reduce((sum, g) => sum + g.dilemmas.length, 0),
      15,
    );
    assert.equal(showcase.stats.authorCount, authors.length);
    assert.equal(showcase.stats.articleCount, articles.length);
    assert.equal(showcase.stats.tagCount, tags.length);

    assert.equal(showcase.driftMembers.length, 36);
    assert.equal(new Set(showcase.driftMembers.map((m) => m.id)).size, 36);
    assert.ok(showcase.driftMembers.every((m) => Boolean(m.avatar)));

    assert.equal(showcase.marqueeMembers.length, 48);
    assert.equal(new Set(showcase.marqueeMembers.map((m) => m.id)).size, 48);
    assert.ok(showcase.marqueeMembers.every((m) => Boolean(m.avatar)));
  });

  it("buildPlanisphereData: 生成与全幅星图同源的 6 大星域、382 颗星盘坐标与星座连线", () => {
    const rawAuthors = JSON.parse(
      fs.readFileSync(path.join(dataDir, "authors.json"), "utf8"),
    ).authors;
    const rawDilemmas = JSON.parse(
      fs.readFileSync(path.join(dataDir, "dilemmas.json"), "utf8"),
    ).groups;
    const rawTags = JSON.parse(
      fs.readFileSync(path.join(dataDir, "tags.json"), "utf8"),
    ).tags;

    const atlasMembers = rawAuthors.map((a) => {
      const tagSet = new Set();
      const dilSet = new Set(a.primary_dilemmas);
      for (const art of a.articles) {
        for (const t of art.tags || []) tagSet.add(t);
        for (const d of art.dilemmas || []) dilSet.add(d.id);
      }
      return {
        id: a.id,
        catalog_no: a.catalog_no,
        name: a.name,
        name_en: a.name_en,
        role: a.role,
        mark: a.mark,
        avatar: a.avatar ?? null,
        featured: a.featured,
        article_count: a.article_count,
        primary_dilemmas: a.primary_dilemmas,
        all_dilemmas: Array.from(dilSet),
        tags: Array.from(tagSet),
        lens: a.lens,
        when_to_consult: a.when_to_consult,
        quote_hook: a.quote_hook,
        sig_id: null,
        sig_title: null,
        sig_url: null,
        sig_date: null,
        sig_status: "undated",
        sig_minutes: null,
        sig_models: [],
      };
    });

    const p1 = atlasMod.buildPlanisphereData(atlasMembers, rawDilemmas, rawTags);
    const p2 = atlasMod.buildPlanisphereData(atlasMembers, rawDilemmas, rawTags);
    assert.deepEqual(p1, p2, "星盘计算必须完全确定（防 SSR hydration 偏差）");
    assert.equal(p1.sectors.length, 6);
    assert.equal(p1.stars.length, 382);
    assert.ok(p1.constellations.length >= 24, "每个星域应包含星座连线");
    assert.equal(p1.brightestAll.length, 8);

    for (const st of p1.stars) {
      const dist = Math.hypot(st.x - 500, st.y - 500);
      assert.ok(dist >= 80 && dist <= 430, `星点 ${st.id} 半径越界: ${dist}`);
    }
    for (const sec of p1.sectors) {
      assert.ok(
        p1.brightestBySector[sec.id]?.length > 0,
        `星域 ${sec.id} 应有最亮的星列表`,
      );
    }
  });

  it("buildLandingStickyNotes: 生成仿真便利贴纸色、微倾角与胶带样式且保持确定性", () => {
    const authors = JSON.parse(
      fs.readFileSync(path.join(dataDir, "authors.json"), "utf8"),
    ).authors;
    const rawArticles = JSON.parse(
      fs.readFileSync(path.join(dataDir, "articles.json"), "utf8"),
    ).articles;
    const groups = JSON.parse(
      fs.readFileSync(path.join(dataDir, "dilemmas.json"), "utf8"),
    ).groups;
    const timeline = rawArticles.slice(0, 40).map((a) => ({
      id: a.id,
      title: a.title,
      author_ids: a.author_ids,
      published_at: a.published_at,
      date_status: a.date_status,
      date_note: a.date_note,
      est_minutes: a.est_minutes,
      char_count: a.char_count,
      url: a.url,
      summary: a.summary,
      help: a.help,
      mental_models: a.mental_models || [],
      decision_scenarios: a.decision_scenarios || [],
      tags: a.tags || [],
      dilemma_ids: (a.annotation?.dilemmas || []).map((d) => d.id),
      is_signature: false,
    }));

    const notesA = homeShowcaseMod.buildLandingStickyNotes({
      articles: timeline,
      authors,
      groups,
      limit: 24,
    });
    const notesB = homeShowcaseMod.buildLandingStickyNotes({
      articles: timeline,
      authors,
      groups,
      limit: 24,
    });
    assert.deepEqual(notesA, notesB);
    assert.equal(notesA.length, 24);
    for (const n of notesA) {
      assert.ok(Math.abs(n.tiltDeg) <= 1.25, `便签倾角应克制: ${n.tiltDeg}`);
      assert.ok(["cream", "apricot", "sage", "rose", "butter"].includes(n.tone));
      assert.ok(["washi-center", "washi-left", "washi-right", "pin"].includes(n.tapeStyle));
      assert.ok(n.author_name.length > 0);
    }
  });

  it("atlas palette: 宣纸星盘全部使用 CSS 变量自动适配昼夜双主题且 72 刻度严格在视口内", () => {
    const archivalSectors = atlasPaletteMod.getAtlasPalette(false, "sectors");
    for (const key of [
      "grid",
      "gridStrong",
      "edgeBase",
      "edgePrimary",
      "edgeSecondary",
      "flowLine",
      "nodeBg",
      "nodeText",
      "nodeMuted",
      "textHalo",
      "starDust",
      "seatedGold",
    ]) {
      assert.match(
        archivalSectors[key],
        /^var\(--atlas-/,
        `宣纸星盘配色 ${key} 必须经由 CSS 变量响应昼/夜主题`,
      );
    }

    for (const hex of [
      "#0E5A8A",
      "#8C5A08",
      "#1B6B50",
      "#6339A6",
      "#A64412",
      "#9E2955",
      "#9A5B06",
      "#A62646",
    ]) {
      assert.match(
        atlasPaletteMod.resolveArchivalAccent(hex),
        /^var\(--atlas-/,
        `星域/交战区原色 ${hex} 必须映射至昼夜响应式 CSS 变量`,
      );
    }

    assert.equal(atlasPaletteMod.COMPASS_TICKS.length, 72);
    for (const t of atlasPaletteMod.COMPASS_TICKS) {
      for (const x of [Number(t.x1), Number(t.x2)]) {
        assert.ok(x >= 0 && x <= atlasPaletteMod.VIEW_W, `刻度 X 越界: ${x}`);
      }
      for (const y of [Number(t.y1), Number(t.y2)]) {
        assert.ok(y >= 0 && y <= atlasPaletteMod.VIEW_H, `刻度 Y 越界: ${y}`);
      }
    }

    // 深空夜盘主色保持暖古铜天文台色系，不回落旧版冷蓝灰
    const cosmicSectors = atlasPaletteMod.getAtlasPalette(true, "sectors");
    const cosmicZones = atlasPaletteMod.getAtlasPalette(true, "zones");
    assert.equal(cosmicSectors.edgePrimary, "#D8A679");
    assert.equal(cosmicZones.edgePrimary, "#E59866");
    assert.equal(cosmicSectors.nodeBg, "#191512");
  });

  it("atlas geometry: SECTOR_SPOKES 对齐星域扇区边界，绝不穿过 6 星域行星核或 15 交战区中心", () => {
    const rawAuthors = JSON.parse(
      fs.readFileSync(path.join(dataDir, "authors.json"), "utf8"),
    ).authors;
    const rawDilemmas = JSON.parse(
      fs.readFileSync(path.join(dataDir, "dilemmas.json"), "utf8"),
    ).groups;
    const rawTags = JSON.parse(
      fs.readFileSync(path.join(dataDir, "tags.json"), "utf8"),
    ).tags;

    const atlasMembers = rawAuthors.map((a) => {
      const tagSet = new Set();
      const dilSet = new Set(a.primary_dilemmas);
      for (const art of a.articles) {
        for (const t of art.tags || []) tagSet.add(t);
        for (const d of art.dilemmas || []) dilSet.add(d.id);
      }
      return {
        id: a.id,
        catalog_no: a.catalog_no,
        name: a.name,
        name_en: a.name_en,
        role: a.role,
        mark: a.mark,
        avatar: a.avatar ?? null,
        featured: a.featured,
        article_count: a.article_count,
        primary_dilemmas: a.primary_dilemmas,
        all_dilemmas: Array.from(dilSet),
        tags: Array.from(tagSet),
        lens: a.lens,
        when_to_consult: a.when_to_consult,
        quote_hook: a.quote_hook,
        sig_id: null,
        sig_title: null,
        sig_url: null,
        sig_date: null,
        sig_status: "undated",
        sig_minutes: null,
        sig_models: [],
      };
    });

    const { sectors, zones, memberSectorMap } = atlasMod.buildAtlasTopology(
      atlasMembers,
      rawDilemmas,
      rawTags,
    );
    const sectorNodes = atlasMod.buildInnerNodes("sectors", sectors, zones);
    const zoneNodes = atlasMod.buildInnerNodes("zones", sectors, zones);
    const starfield = atlasMod.buildFullStarfield(
      atlasMembers,
      sectors,
      memberSectorMap,
    );

    const spokes = atlasPaletteMod.SECTOR_SPOKES;
    const ticksByDeg = new Map(
      atlasPaletteMod.COMPASS_TICKS.map((t) => [t.deg, t]),
    );
    const { CX, CY, VIEW_W, VIEW_H, SPOKE_INNER_RADIUS } = atlasPaletteMod;

    assert.deepEqual(
      spokes.map((s) => s.deg),
      [30, 90, 150, 210, 270, 330],
      "6 条星域边界经线必须位于相邻 60° 星域之间",
    );

    const pointToSegmentDist = (px, py, x1, y1, x2, y2) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      const t =
        lenSq > 0
          ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq))
          : 0;
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    };

    for (const sp of spokes) {
      const x1 = Number(sp.x1);
      const y1 = Number(sp.y1);
      const x2 = Number(sp.x2);
      const y2 = Number(sp.y2);

      // 内端位于中心 r=50 罗盘圆环外缘，外端精准咬合对应 30° 主刻度
      const innerR = Math.hypot(x1 - CX, y1 - CY);
      assert.ok(
        Math.abs(innerR - SPOKE_INNER_RADIUS) < 0.2,
        `经线 ${sp.deg}° 内端半径偏离 ${SPOKE_INNER_RADIUS}: ${innerR.toFixed(2)}`,
      );
      assert.ok(x2 >= 0 && x2 <= VIEW_W && y2 >= 0 && y2 <= VIEW_H);

      const tick = ticksByDeg.get(sp.deg);
      assert.ok(tick, `缺少与经线 ${sp.deg}° 对应的主刻度`);
      assert.equal(sp.x2, tick.x1, `经线 ${sp.deg}° 外端 X 应精确咬合主刻度`);
      assert.equal(sp.y2, tick.y1, `经线 ${sp.deg}° 外端 Y 应精确咬合主刻度`);

      // 经线射线严格经过星盘中心 (CX, CY)
      const ux = (x2 - CX) / Math.hypot(x2 - CX, y2 - CY);
      const uy = (y2 - CY) / Math.hypot(x2 - CX, y2 - CY);
      const crossErr = Math.abs((x1 - CX) * uy - (y1 - CY) * ux);
      assert.ok(
        crossErr < 0.25,
        `经线 ${sp.deg}° 未与中心共线，偏差 ${crossErr.toFixed(3)}px`,
      );

      // 与 6 个星域行星核圆盘（半径 31px + 聚焦环 41px）保持充分安全间距
      for (const node of sectorNodes) {
        const d = pointToSegmentDist(node.x, node.y, x1, y1, x2, y2);
        assert.ok(
          d > 55,
          `经线 ${sp.deg}° 逼近或穿过星域节点 ${node.id}: 距离=${d.toFixed(1)}px`,
        );
      }
    }

    // 交战区模式使用外环边界经线 ZONE_OUTER_SPOKES，严格起笔于外环内界椭圆并避开全部 15 座交战区菱标
    const zoneSpokes = atlasPaletteMod.ZONE_OUTER_SPOKES;
    assert.deepEqual(
      zoneSpokes.map((s) => s.deg),
      [30, 90, 150, 210, 270, 330],
    );
    for (const sp of zoneSpokes) {
      const x1 = Number(sp.x1);
      const y1 = Number(sp.y1);
      const x2 = Number(sp.x2);
      const y2 = Number(sp.y2);
      const ellipseNorm = Math.hypot(
        (x1 - CX) / atlasPaletteMod.OUTER_BELT_INNER_RX,
        (y1 - CY) / atlasPaletteMod.OUTER_BELT_INNER_RY,
      );
      assert.ok(
        Math.abs(ellipseNorm - 1) < 0.01,
        `交战区外环经线 ${sp.deg}° 内端未贴合内界椭圆: norm=${ellipseNorm.toFixed(3)}`,
      );
      for (const node of zoneNodes) {
        const d = pointToSegmentDist(node.x, node.y, x1, y1, x2, y2);
        assert.ok(
          d > 35,
          `交战区外环经线 ${sp.deg}° 逼近交战区节点 ${node.id}: 距离=${d.toFixed(1)}px`,
        );
      }
    }

    // 外环各星域星群质心应落在对应星域中心方向（偏离边界经线至少 15°）
    const normDeg = (d) => ((d % 360) + 360) % 360;
    const angDiff = (a, b) => {
      const diff = Math.abs(normDeg(a) - normDeg(b));
      return Math.min(diff, 360 - diff);
    };
    for (let sIdx = 0; sIdx < sectors.length; sIdx++) {
      const pts = starfield.filter((p) => p.sectorIdx === sIdx);
      assert.ok(pts.length > 0);
      let sx = 0;
      let sy = 0;
      for (const p of pts) {
        // 还原椭圆缩放以计算参数极角
        const nx = (p.x - CX) / 442;
        const ny = (p.y - CY) / 312;
        const len = Math.hypot(nx, ny) || 1;
        sx += nx / len;
        sy += ny / len;
      }
      const meanDegFromNorth = normDeg((Math.atan2(sy, sx) * 180) / Math.PI + 90);
      const expectedCenterDeg = sIdx * 60;
      assert.ok(
        angDiff(meanDegFromNorth, expectedCenterDeg) < 15,
        `星域 ${sectors[sIdx].id} 星群质心角 ${meanDegFromNorth.toFixed(1)}° 偏离中心 ${expectedCenterDeg}°`,
      );
      for (const sp of spokes) {
        assert.ok(
          angDiff(meanDegFromNorth, sp.deg) > 15,
          `星域 ${sectors[sIdx].id} 星群质心角 ${meanDegFromNorth.toFixed(1)}° 不应落在边界经线 ${sp.deg}° 附近`,
        );
      }
    }
  });

  it("computeDriftItemFrame: 严格过滤不可见/过小漂浮节点并在窗口缩放时按比例重定位", () => {
    const degenerate = homeShowcaseMod.computeDriftItemFrame({
      kind: "member",
      size: 72,
      heightRatio: 1.25,
      angle: 0.5,
      t: 0.5,
      stageWidth: 0,
      stageHeight: 0,
    });
    assert.equal(degenerate.visible, false);
    assert.equal(degenerate.interactive, false);
    assert.ok(Number.isFinite(degenerate.translateX));

    // 初生过小节点（t 极小）不可交互
    const tiny = homeShowcaseMod.computeDriftItemFrame({
      kind: "member",
      size: 56,
      heightRatio: 1.25,
      angle: 0.4,
      t: 0.02,
      stageWidth: 1440,
      stageHeight: 860,
    });
    assert.equal(tiny.interactive, false);

    // 边缘淡出节点（t 接近 1）不可交互
    const edgeOut = homeShowcaseMod.computeDriftItemFrame({
      kind: "member",
      size: 72,
      heightRatio: 1.25,
      angle: 0.2,
      t: 0.99,
      stageWidth: 1440,
      stageHeight: 860,
    });
    assert.equal(edgeOut.interactive, false);

    // 清晰可见的中段委员节点应可交互，而天体节点永远不进入键盘交互
    const midMember = homeShowcaseMod.computeDriftItemFrame({
      kind: "member",
      size: 76,
      heightRatio: 1.25,
      angle: 0.6,
      t: 0.48,
      stageWidth: 1440,
      stageHeight: 860,
    });
    assert.equal(midMember.visible, true);
    assert.equal(midMember.interactive, true);

    const midCelestial = homeShowcaseMod.computeDriftItemFrame({
      kind: "celestial",
      size: 96,
      heightRatio: 0.8,
      angle: 0.6,
      t: 0.48,
      stageWidth: 1440,
      stageHeight: 860,
    });
    assert.equal(midCelestial.visible, true);
    assert.equal(midCelestial.interactive, false);

    // 减少动效静态模式下窗口从桌面缩窄至移动端时，同一 t 必须按新视口重新定位
    const mobileResized = homeShowcaseMod.computeDriftItemFrame({
      kind: "member",
      size: 76,
      heightRatio: 1.25,
      angle: 0.6,
      t: 0.48,
      stageWidth: 390,
      stageHeight: 700,
    });
    assert.notEqual(
      Math.round(mobileResized.cx),
      Math.round(midMember.cx),
      "窗口缩放后静态节点中心 X 坐标必须随视口更新",
    );
    assert.ok(
      mobileResized.cx < midMember.cx,
      "移动端窄屏下右侧节点应向新中心收缩而非滞留在桌面像素坐标",
    );

    // 聚焦保护：当聚焦节点因窗口缩放淡出（opacity=0），聚焦期间须保持高可见度且钳位在舞台内；失焦后立即隐藏并移出 Tab 序
    const focusedOffscreen = homeShowcaseMod.resolveDriftNodePresentation({
      kind: "member",
      frame: edgeOut,
      isFocused: true,
      size: 72,
      heightRatio: 1.25,
      stageWidth: 390,
      stageHeight: 700,
    });
    assert.equal(focusedOffscreen.visible, true);
    assert.equal(focusedOffscreen.canInteract, true);
    assert.equal(focusedOffscreen.tabIndex, 0);
    assert.equal(focusedOffscreen.ariaHidden, false);
    assert.ok(
      focusedOffscreen.opacity >= 0.92,
      `聚焦节点绝不能隐形（opacity=0）: ${focusedOffscreen.opacity}`,
    );
    assert.ok(
      focusedOffscreen.translateX >= 12 &&
        focusedOffscreen.translateX <= 390 - 72 - 12,
      `聚焦节点 X 应钳位在舞台内: ${focusedOffscreen.translateX}`,
    );

    const blurredOffscreen = homeShowcaseMod.resolveDriftNodePresentation({
      kind: "member",
      frame: edgeOut,
      isFocused: false,
      size: 72,
      heightRatio: 1.25,
      stageWidth: 390,
      stageHeight: 700,
    });
    assert.equal(blurredOffscreen.canInteract, false);
    assert.equal(blurredOffscreen.tabIndex, -1);
    assert.equal(blurredOffscreen.ariaHidden, true);
  });
});
