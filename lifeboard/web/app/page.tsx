import { LandingArchiveMarquee } from "@/components/home/LandingArchiveMarquee";
import { LandingDilemmas } from "@/components/home/LandingDilemmas";
import { LandingHeroDrift } from "@/components/home/LandingHeroDrift";
import { LandingPlanisphere } from "@/components/home/LandingPlanisphere";
import { LandingRoundtable } from "@/components/home/LandingRoundtable";
import { LandingStickyNotes } from "@/components/home/LandingStickyNotes";
import { buildPlanisphereData } from "@/lib/atlas-graph";
import {
  loadArticleTimelineItems,
  loadAuthors,
  loadDilemmas,
  loadTags,
  toAtlasMemberNode,
} from "@/lib/data";
import {
  buildHomeShowcaseData,
  buildLandingStickyNotes,
} from "@/lib/home-showcase";

const CLI_INSTALL =
  "npx skills add Wjiajie/life-committee --skill life-committee";

export default async function HomePage() {
  const [{ groups }, authors, articles, tags] = await Promise.all([
    loadDilemmas(),
    loadAuthors(),
    loadArticleTimelineItems(),
    loadTags(),
  ]);

  const showcase = buildHomeShowcaseData({
    authors,
    groups,
    articleCount: articles.length,
    tagCount: tags.length,
  });

  const atlasNodes = authors.map(toAtlasMemberNode);
  const planisphere = buildPlanisphereData(atlasNodes, groups, tags);

  const stickyNotes = buildLandingStickyNotes({
    articles,
    authors,
    groups,
    limit: 36,
  });

  const groupTabs = groups.map((g) => ({ id: g.id, name: g.name }));

  return (
    <div>
      {/* 1. 随机漂浮委员肖像与古典天体开幕星海 + 典藏统计带 */}
      <LandingHeroDrift
        driftMembers={showcase.driftMembers}
        stats={showcase.stats}
      />

      {/* 2. 古典天文星盘（与 /atlas/ 全幅星图同源） */}
      <LandingPlanisphere
        planisphere={planisphere}
        dilemmaCount={showcase.stats.dilemmaCount}
      />

      {/* 3. 圆桌议题预演 */}
      <LandingRoundtable scenarios={showcase.scenarios} />

      {/* 4. 15 座交战区专题馆（四月相书目排布） */}
      <LandingDilemmas groups={showcase.dilemmaGroups} />

      {/* 5. 最新收录 · 仿真书桌便利贴瀑布墙 */}
      <LandingStickyNotes
        notes={stickyNotes}
        groups={groupTabs}
        totalArticleCount={articles.length}
      />

      {/* 6. 横向滚动肖像长廊 + LifeCommittee 艺术字 + AI Skill 接入 */}
      <LandingArchiveMarquee
        members={showcase.marqueeMembers}
        totalCount={showcase.stats.authorCount}
        cliInstall={CLI_INSTALL}
      />
    </div>
  );
}
