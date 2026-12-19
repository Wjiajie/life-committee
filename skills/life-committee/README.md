# 人生董事会（life-committee）Skill

这是一个面向 AI 客户端（Antigravity、Claude Code、Codex、Cursor 等）的标准化 Agent Skill，已直接托管于 GitHub 公开仓库，**无需用户手动下载仓库源码**。

它内置经全量审计与源站补充后的 **383 位委员会成员档案** 与 **576 篇高半衰期长文索引**（涵盖 **15 项人生与时代困境**、**30 个受控标签**，以及每篇文章提炼出的核心 **思维模型 `mental_models`**、**决策适用场景 `decision_scenarios`** 与严格倒序校验的发布日期），配备纯 Python 标准库检索脚本 `scripts/lookup.py`（零第三方依赖），帮助遇困者重新找到定位、锻炼独立思考能力并应对 AI 时代的能力重构。

## 公开地址

- **GitHub 目录**：https://github.com/Wjiajie/life-committee/tree/main/skills/life-committee
- **SKILL.md 直链（供 Agent 读取）**：https://raw.githubusercontent.com/Wjiajie/life-committee/main/skills/life-committee/SKILL.md

## 安装方式（无需手动克隆仓库）

### 方式一：发一句话给你的 AI 助手（最推荐）

直接复制下面这句话发给你的 AI 助手，它会按 `SKILL.md` 中的指引自动完成安装：

> 请访问 https://raw.githubusercontent.com/Wjiajie/life-committee/main/skills/life-committee/SKILL.md ，按其中「首次远程读取与自动安装」步骤把「人生董事会」Skill 安装到你的 skills 目录，无需我手动下载仓库。

### 方式二：使用 `skills` CLI 一键安装

```bash
npx skills add Wjiajie/life-committee --skill life-committee
```

常用可选参数：`-g` 全局安装、`-a claude-code` / `-a cursor` 指定客户端、`-y` 跳过交互确认。

### 方式三：本地仓库直接查阅与命令行检索

如果你已经在本地克隆了 `Wjiajie/life-committee` 仓库，Skill 位于 `skills/life-committee/`，结构如下：

```text
skills/life-committee/
├── SKILL.md                 # 远程自动安装指引、4 步顾问工作流与硬性约束
├── scripts/
│   └── lookup.py            # 确定性检索脚本（纯标准库 Python 3.8+，支持 --tag / --list-tags / --sort latest）
└── references/
    ├── dilemmas.json        # 15 项人生与时代困境 + 30 个受控标签词表
    └── members.json         # 383 位委员档案与 576 篇文章外链索引（严格按更新/发布日期倒序）
```

常用检索命令示例：

```bash
python skills/life-committee/scripts/lookup.py --list-dilemmas --format text
python skills/life-committee/scripts/lookup.py --list-tags --format text
python skills/life-committee/scripts/lookup.py --dilemma ai-shift --tag ai-verifiability --sort latest --limit 5
python skills/life-committee/scripts/lookup.py --dilemma deciding --query "第一性原理 取舍" --limit 5
```

## 示例提问

1. 「AI 写代码越来越快，我感觉过去积累的技术经验都在贬值，请人生董事会帮我重新找定位、梳理我该筑什么护城河。」
2. 「在大厂干了五年，越来越觉得工作没意义，但又看不懂上面的晋升逻辑，该留还是该走？」
3. 「每天看了很多文章和资讯却感觉原地踏步，怎样在信息过载时代守住独立思考能力？」
4. 「一直想辞职做一人公司，但对商业可行性和风险很不踏实，请人生董事会里不同视角的委员帮我拆解一下。」
