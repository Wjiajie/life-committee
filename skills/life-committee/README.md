# 人生董事会（life-committee）Skill

这是一个面向 AI 客户端（Antigravity、Claude Code、Codex、Cursor 等）的标准化 Agent Skill，已直接托管于 GitHub 公开仓库，**无需用户手动下载仓库源码**。

它内置 **438 位委员会成员的结构化档案** 与 **591 篇精选长文的外链索引**，配备纯 Python 标准库检索脚本 `scripts/lookup.py`（零第三方依赖），能够根据你的真实处境澄清核心矛盾、选出 3–5 位视角互补的委员，并给出具体的阅读顺序与行动指引。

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

### 方式三：本地仓库直接查阅

如果你已经在本地克隆了 `Wjiajie/life-committee` 仓库，Skill 位于 `skills/life-committee/`，结构如下：

```text
skills/life-committee/
├── SKILL.md                 # 远程自动安装指引、顾问工作流与硬性约束
├── scripts/
│   └── lookup.py            # 确定性检索脚本（纯标准库 Python 3.8+）
└── references/
    ├── dilemmas.json        # 14 项人生困境体系
    └── members.json         # 438 位委员档案与 591 篇文章外链索引
```

## 示例提问

1. 「用人生董事会帮我看看：在大厂干了五年，越来越觉得工作没意义，但又看不懂上面的晋升逻辑，该留还是该走？」
2. 「我三十岁了，学了很多东西却感觉原地踏步，每天被信息淹没，帮我召集几位委员给我出出主意。」
3. 「一直想辞职做一人公司，但对收入很不踏实，请人生董事会里不同视角的委员帮我拆解一下。」
