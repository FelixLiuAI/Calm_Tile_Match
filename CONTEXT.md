> **2026-11-30 当前决定覆盖下方历史规划**：首发为微信小游戏，单机本地存档，无业务服务器。现有 H5 为快速调试入口，新增共享 Canvas 界面与独立微信工程；不以 Unity / Google Play / Firebase 为首发依赖。当前 0.5.0 为工程候选，关卡 main-3 已扩至 1000 关（前 100 关冻结），AppID 尚未准备，未完成真实微信工具/真机/提审验收。实现、运行命令和发布门禁以 [wechat/README.md](wechat/README.md) 为准。用户授权常规产品与开发取舍自主推进，禁止未授权 push；公司 Jackaroo/Unity 项目不在范围内。

# Calm Tile Match · AI 上下文入口

**最后更新**: 2026-05-28  
**用途**: 新 AI / 新 agent / 新会话接手项目前先读本文,再按任务阅读对应详细文档。  
**当前状态**: 阶段 0 文档与 Web Demo 已完成;GitHub 仓库已上线并有首批提交;账号、Unity 工具链、Firebase/AdMob 等外部准备仍未完成;尚未开始 Unity C# 项目代码。

---

## 1. 项目一句话

Calm Tile Match 是一款面向海外 35-70 岁用户的禅意麻将连连看游戏,核心差异化是 **AI 结合休闲玩法**:自适应难度、智能提示推理、每日鼓励与 Weekly Garden 周报,目标是在不增加压力的前提下让用户感到"这款游戏懂我的节奏"。

---

## 2. 当前阶段

当前处于 **阶段 0 → 阶段 1 过渡**:

- 已完成:产品规划、架构纲要、AI 协作指南、UI 规格、动效、设计 Token、本地化、异常状态、可访问性自检、视觉生成指南、可玩 Web Demo、GitHub 仓库初始化与首批 push。
- 未完成:Google Play 开发者账号、Firebase 项目、AdMob、Unity Hub + Unity 6 LTS、Rider、竞品试玩笔记。
- 还没有 Unity `Assets/` 目录,也没有 C# 源码。

**不要直接假设可以开始写 Unity 业务代码**。如果用户要进入 Unity 开发,先确认工具链和项目骨架是否已创建。

---

## 3. 当前最重要的项目约束

1. 引擎与语言锁定为 Unity 6 LTS + C#。
2. 阶段 1 MVP 不自建服务器,使用 Firebase + Google Play Games Services 免费档。
3. AI 玩法优先本地实现,零 API key、零云端 LLM 成本;云端 LLM 只作为阶段 4+ 可选扩展。
4. 严禁医学声明:不要写 improve cognitive、prevent dementia、clinically proven、brain training 等。
5. 产品方向允许把 AI 作为差异化能力讨论,但用户面表达需要克制、收益导向,避免夸大。
6. C# 命名空间暂用 `FelixLiu.CalmTileMatch.*`;阶段 2 末 / 阶段 3 初首次上传 Play Store 前必须决定最终品牌/工作室名。
7. 文档写到"规格 + 契约 + 伪代码"为止,不要在 `.md` 中写完整可编译 C# 实现。

---

## 4. 关键入口文档

每次新会话推荐阅读顺序:

1. `CONTEXT.md` — 本文件,快速理解项目。
2. `PROJECT_STATUS.md` — 实时进度、待办、下次从哪里开始。
3. `README.md` — 项目门面与文档导航。
4. `HANDOFF.md` — 切换 AI 工具时的标准开场白和任务-文档映射。

按任务追加阅读:

- 写 Unity 架构/代码: `docs/架构纲要.md` + `docs/AI协作开发指南.md`
- 改 UI/交互: `docs/UI规格.md` + `docs/设计Token索引.md` + `docs/动效规格.md`
- 做可访问性: `docs/可访问性自检报告.md` + `docs/架构纲要.md` §12
- 做本地化: `docs/本地化文案表.md`
- 做异常状态: `docs/异常状态UI规格.md`
- 做视觉资产: `docs/视觉设计生成指南.md`
- 改 Demo: `design/prototypes/Demo.html`
- 查关键决策: `docs/adr/`

---

## 5. 已落地的关键决策

ADR 文件已放在 `docs/adr/`:

- `ADR-001-unity-6-lts.md` — 选择 Unity 6 LTS + C#
- `ADR-002-local-ai-no-cloud-llm-mvp.md` — MVP AI 玩法本地实现,不接云端 LLM
- `ADR-003-firebase-gpgs-no-custom-backend.md` — 不自建复杂后端,使用 Firebase + GPGS
- `ADR-004-savedata-no-encryption-mvp.md` — MVP 本地存档不加密
- `ADR-005-health-feel-not-medical-claims.md` — 走健康感路线,不做医学声明
- `ADR-006-unity-over-godot-cocos-native.md` — 引擎选型 Unity 而非 Godot / Cocos / 原生
- `ADR-008-a11y-plugin-selection.md` — a11y 插件选型:Unity 官方包优先,UAP 备选

待定:

- `ADR-007` 主力 AI 协作工具选型

---

## 6. 下一步建议

如果用户没有指定任务,优先做这些:

1. 继续完成 `PROJECT_STATUS.md` §5.5 中未完成的并行任务:B 关卡设计、C AI 玩法算法深化、E Firebase 埋点清单。
2. 完成外部准备:Google Play、Firebase、AdMob、Unity/Rider。
3. 外部准备完成后,再按 `docs/AI协作开发指南.md` §7.1 创建 Unity 项目骨架与 `.asmdef`。

---

## 7. 给 AI/Agent 的工作方式

- 先读文件再改,不要凭印象批量重写。
- 保持小步修改,每次只解决一个明确问题。
- 修改文档后同步 `PROJECT_STATUS.md` 的已完成清单、待办和交接指引。
- 不要自主提交、push 或改 git 配置,除非用户明确要求。
- 遇到产品方向冲突时先问用户,不要把既有 AI 差异化路线擅自删掉。
