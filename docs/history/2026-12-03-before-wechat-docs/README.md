> 历史快照：归档于 2026-12-03，不作为当前实施指令。当前版本见 [原文档入口](../../../README.md)。相对链接已按归档位置调整，Markdown 硬换行已规范化。

> **2026-11-30 当前决定覆盖下方历史规划**：首发为微信小游戏，单机本地存档，无业务服务器。现有 H5 为快速调试入口，新增共享 Canvas 界面与独立微信工程；不以 Unity / Google Play / Firebase 为首发依赖。当前 0.5.0 为工程候选，关卡 main-3 已扩至 1000 关（前 100 关冻结），AppID 尚未准备，未完成真实微信工具/真机/提审验收。实现、运行命令和发布门禁以 [wechat/README.md](../../../wechat/README.md) 为准。用户授权常规产品与开发取舍自主推进，禁止未授权 push；公司 Jackaroo/Unity 项目不在范围内。

<div align="center">

> 2026-11-30 · 当前可运行的 H5 版本入口为 [`web/`](../../../web/README.md)，在项目根目录运行 `npm start` 后打开 http://127.0.0.1:4173/ 。当前为 0.4.0，首版按单机本地存档运行，已接入配置关卡、签到任务、周活动、每日挑战、成就装扮、模拟排行榜、周结算、月度目标、应急补给和本机备份恢复，无需账号或业务服务器。当前实现、验证与未完成项见该目录说明及 [服务契约](../../H5关卡与游戏服务契约.md)。下方保留早期 Unity 产品规划，不代表当前已实现能力；本轮没有启动 Unity 或推送代码。


<img src="../../../design/icons/icon_v3_512.png" alt="Calm Tile Match logo" width="128" height="128" />

# Calm Tile Match

**Play at your own pace.**

一款面向海外中老年用户的禅意麻将连连看游戏

[![Stage](https://img.shields.io/badge/stage-0_(pre--dev)-7A9E7E)](../../../PROJECT_STATUS.md)
[![Engine](https://img.shields.io/badge/engine-Unity_6_LTS-2E3A2C)](#tech-stack)
[![Language](https://img.shields.io/badge/language-C%23-6B7567)](#tech-stack)
[![Backend](https://img.shields.io/badge/backend-Firebase_(free)-D9B98E)](#tech-stack)
[![Platform](https://img.shields.io/badge/platform-Android_(iOS_later)-C77B5B)](#tech-stack)

[📖 文档导航](#文档导航) · [🎮 试玩 Demo](#试玩-demo) · [🗺 开发路线图](#开发路线图) · [📊 当前进度](../../../PROJECT_STATUS.md)

</div>

---

## 为什么做这个

海外应用市场上的麻将连连看(Mahjong Solitaire)几乎都在比"谁的关卡多、谁的画面绚丽、谁的提示猛"。但目标用户里 35-70 岁的中老年群体真正需要的是 ——

**一个不催促、不评分、不打扰、能让心静下来的清晨 10 分钟**

Calm Tile Match 不和 Vita Mahjong 比谁更"游戏化",而是用**禅意美学 + 健康感 + 隐形 AI** 三条线,把这个老品类做成一个能陪伴用户每日 10 分钟的"放松仪式"。

---

## 核心差异化

| 维度 | 竞品(Vita Mahjong 等) | Calm Tile Match |
| :--- | :--- | :--- |
| 视觉 | 鲜艳传统中国风 | 禅意暖色 + 日式和风 |
| 节奏 | 计时 / 关卡评分 / 排行 | 默认无计时、无压力 |
| AI | 无 | **3 个本地 AI 玩法**(用户感受到但看不到"AI"字样) |
| 反思 | 静态成就 | **Weekly Garden** 周报 + 未来的月报 / 年报 |
| 老年友好 | 一般 | 极致(超大字号 / 高对比度 / 触控≥48dp) |
| 隐私 | 服务器收数据 | **完全离线**,数据只在本地 |

---

## 已实装的 AI 玩法(阶段 1 MVP,已在 Demo 中可体验)

**用户面"看不见"AI 字样,但能感受到的智能体验**:

1. **🎯 Adaptive Difficulty 自适应难度** —— 基于最近 20 关的表现,通过 SweetSpotScore 加权公式推荐下一关难度
2. **🌅 Personalized Daily Encouragement 每日鼓励** —— 根据时段 / 连续登录 / 昨日数据,从 8 个模板族中动态生成开场问候
3. **💡 Smart Hint with Reasoning 智能提示推理** —— 不只画出推荐牌对,还气泡说明推理("Pick these — they free 4 more tiles.")

**未来扩展(阶段 2+)**:🌿 Weekly Garden(已在 demo 实装) / 📅 Monthly Compass / 🎁 Personal Daily Challenge / 🌸 Style Insights / 📖 Yearly Story

---

## 🎮 试玩 Demo

**`design/prototypes/Demo.html`** —— 浏览器可玩的完整 Web Demo,无需安装。

特性:
- ✅ 14 个手工设计关卡(求解器验证 100% 可解)
- ✅ 全部 3 个 AI 玩法实装
- ✅ Weekly Garden 周报功能(可生成分享卡)
- ✅ 8 屏 UI 全功能(启动 / 主菜单 / 选关 / 游戏 / 暂停 / 通关 / Mind Stats / 设置)
- ✅ localStorage 持久化存档
- ✅ 深色模式 + 三档字号
- ⚠️ 不是 Unity,是 HTML/JS,作为产品验证 + 后续 AI 写 Unity 代码的视觉参考

**怎么玩**:双击 `design/prototypes/Demo.html` → 浏览器打开 → 开玩。

---

## 文档导航

文档按"读它的人是谁"组织:

### 📋 给项目所有人(每次切换 AI 工具前必读)

* **[CONTEXT.md](../../../CONTEXT.md)** —— 新 AI / agent 接手项目的第一入口,先读它再看详细文档
* **[PROJECT_STATUS.md](../../../PROJECT_STATUS.md)** —— 实时进度快照,**切换 AI 工具时第一份要喂的文档**
* **[HANDOFF.md](../../../HANDOFF.md)** —— 切换 AI 工具的标准开场白模板

### 🎯 业务规划

* **[docs/项目规划_v2.md](../../项目规划_v2.md)** —— 阶段切分 / 目标用户 / 健康感差异化 / Firebase 埋点 / 风险合规
* **[docs/外部准备执行清单.md](../../外部准备执行清单.md)** —— Google Play / Firebase / AdMob / Unity / Rider / 竞品试玩的阶段 0 执行清单
* **[docs/埋点事件清单.md](../../埋点事件清单.md)** —— 阶段 1-2 Firebase Analytics 事件、用户属性与 KPI 统一契约
* **[docs/AI玩法_鼓励文案库.md](../../AI玩法_%E9%BC%93%E5%8A%B1%E6%96%87%E6%A1%88%E5%BA%93.md)** —— 8 类每日鼓励模板库,给本地 AI 模板系统和本地化用
* **[docs/上架素材_ASO.md](../../%E4%B8%8A%E6%9E%B6%E7%B4%A0%E6%9D%90_ASO.md)** —— 关键词、商店描述、截图脚本、Feature Graphic prompt
* **[docs/测试矩阵.md](../../%E6%B5%8B%E8%AF%95%E7%9F%A9%E9%98%B5.md)** —— 亲友测试与 Closed Testing 的设备矩阵和自检清单
* **[docs/竞品分析模板.md](../../%E7%AB%9E%E5%93%81%E5%88%86%E6%9E%90%E6%A8%A1%E6%9D%BF.md)** —— Vita Mahjong 与其他竞品的结构化试玩模板
* **[docs/legal/隐私政策.md](../../legal/%E9%9A%90%E7%A7%81%E6%94%BF%E7%AD%96.md)** —— 上架前可继续细化的隐私政策草案
* **[docs/legal/使用条款.md](../../legal/%E4%BD%BF%E7%94%A8%E6%9D%A1%E6%AC%BE.md)** —— 上架前可继续细化的使用条款草案
* **[docs/AI协作开发指南.md](../../AI协作开发指南.md)** —— 9 个提示词模板 + Review 清单 + AI 红线 + 实战开发顺序

### ⚙️ 技术架构

* **[docs/架构纲要.md](../../架构纲要.md)** —— Unity 6 + C# 选型 / 目录结构 / 数据结构 / SDK 接入 / AI 玩法路线图 / 百万日活规模化
* **[docs/adr/](../../adr)** —— 关键技术/产品决策日志(ADR-001~006、ADR-008 已落地)

### 🎨 视觉与 UI

* **[docs/UI规格.md](../../UI规格.md)** —— 设计原则 / 组件库 / 8 屏详细规格 / 本地化文案
* **[docs/Onboarding设计.md](../../Onboarding设计.md)** —— 首次启动 3 屏流程(Welcome + Mini Tutorial + Comfort) + 用户细分 + 跳过逻辑 + 埋点
* **[docs/动效规格.md](../../动效规格.md)** —— 时长/缓动/距离 Token 体系 + DOTween 映射 + 牌交互/转场/呼吸动画详参 + Reduced Motion 降级表
* **[docs/设计Token索引.md](../../设计Token索引.md)** —— 颜色/字号/间距/圆角/触控/时长/缓动/层级统一命名 + Unity `Tokens.*` C# 实现骨架 + Light/Dark 主题映射
* **[docs/异常状态UI规格.md](../../异常状态UI规格.md)** —— 12 种异常/空状态/边界条件的视觉 + 文案 + 行动按钮 + 埋点契约 + Review 清单
* **[docs/本地化文案表.md](../../本地化文案表.md)** —— 187 条 EN+ZH 字符串(JA/ES/PT 预占)+ 命名规范 + Unity Localization 实装契约
* **[docs/可访问性自检报告.md](../../可访问性自检报告.md)** —— WCAG 2.1 AA 全条款审查 + Light/Dark 对比度实算 + 老年友好扩展 + PR Review 清单
* **[docs/视觉设计生成指南.md](../../视觉设计生成指南.md)** —— **专给图像 AI 模型(Midjourney / DALL-E / SD)的提示词指南**
* **[design/prototypes/UI原型.html](../../../design/prototypes/UI原型.html)** —— 可交互的 8 屏 UI 原型

---

## Tech Stack

| 层 | 选型 | 锁定 |
| :--- | :--- | :--- |
| 引擎 | Unity 6 LTS | 项目期内不升级大版本 |
| 语言 | C# / .NET Standard 2.1 | Unity 6 默认 |
| IDE | JetBrains Rider | 个人非商用免费 |
| 后端 | Firebase(Analytics + Crashlytics + Remote Config) | 完全免费档 |
| 云存档 / 成就 | Google Play Games Services | 完全免费 |
| 广告变现 | AdMob(激励视频 + 插屏) | 阶段 2 接入 |
| AI(本地推理) | 自研规则引擎 / 模板系统 | 零服务器,零 API key |
| AI(端侧增强,可选) | Gemini Nano(Android)/ Apple Intelligence(iOS) | 阶段 3+ |
| **不接** | 云端 LLM / 自建服务器 / 复杂账号系统 | MVP 不需要 |

---

## 开发路线图

```
┌─────────────────────────────────────────────────────────────────┐
│ 阶段 0  准备工作(0.5-1 周) 进行中                               │
│ 文档体系 + Web Demo + ADR 已就绪;外部账号/工具链待完成            │
├─────────────────────────────────────────────────────────────────┤
│ 阶段 1  内部可玩 MVP(4-6 周) ⬜ 外部准备完成后启动                │
│ Unity 项目 + 30 关 + 3 个本地 AI + Firebase 埋点 + 亲友测试      │
├─────────────────────────────────────────────────────────────────┤
│ 阶段 2  Closed Testing(4-6 周)                                  │
│ 100 关 + 广告 + 云存档 + Weekly Garden + Adaptive Ambient        │
├─────────────────────────────────────────────────────────────────┤
│ 阶段 3  公开上架(2-4 周)                                        │
│ ASO + 多语言 + 内购 + Monthly Compass + Personal Daily Challenge │
├─────────────────────────────────────────────────────────────────┤
│ 阶段 4+  规模化(可选,V1.0 上线后)                              │
│ Yearly Story + 端侧 LLM 文案 + Gift Mode + 后端轻量化             │
└─────────────────────────────────────────────────────────────────┘
```

**总周期估计**:3-4 个月到 MVP 公开上架

**长期目标**:向百万日活演进(架构已为该规模做好低成本扩展准备)

---

## 当前阶段:阶段 0 文档/Demo 完成,外部准备待完成

* ✅ 文档体系完整(含 `CONTEXT.md`、ADR、UI/Token/动效/本地化/异常/可访问性规格)
* ✅ Web Demo 完整可玩(14 关,3 个 AI 玩法,Weekly Garden)
* ✅ 图标设计稿就绪(SVG + 多尺寸 PNG)
* ✅ Midjourney prompt 就绪(可一键生成生产版图标)
* ✅ GitHub 仓库已上线并完成首批提交
* ⬜ 待完成:Google Play / Firebase / AdMob / Unity + Rider / 竞品试玩

详见 [PROJECT_STATUS.md](../../../PROJECT_STATUS.md)。

---

## 项目结构(当前)

```
Calm_Tile_Match/
├── .gitignore                                 ← Unity / Rider / macOS / 密钥 忽略规则
├── CONTEXT.md                                 ← AI / agent 接手项目的第一入口
├── README.md                                  ← 您正在看
├── PROJECT_STATUS.md                          ← 实时进度(完整文档清单见 §9)
├── HANDOFF.md                                 ← AI 工具切换指南
│
├── docs/                                      ← 所有规格文档(给开发者 / AI 工具读)
│   ├── 项目规划_v2.md                         ← 业务规划
│   ├── 架构纲要.md                            ← 技术架构
│   ├── AI协作开发指南.md                      ← AI 协作工作流
│   ├── UI规格.md / 设计Token索引.md / 动效规格.md / 异常状态UI规格.md
│   ├── Onboarding设计.md / 可访问性自检报告.md / 本地化文案表.md
│   ├── 视觉设计生成指南.md                    ← 图像 AI prompt 指南
│   ├── 埋点事件清单.md / 测试矩阵.md / 上架素材_ASO.md / 竞品分析模板.md
│   ├── AI玩法_鼓励文案库.md / 外部准备执行清单.md
│   ├── adr/                                   ← ADR-001~006、ADR-008
│   └── legal/                                 ← 隐私政策 / 使用条款 草案
│
├── design/                                    ← UX / 视觉资产
│   ├── prototypes/
│   │   ├── UI原型.html                        ← 8 屏静态原型
│   │   └── Demo.html                          ← 完整可玩 Web Demo
│   ├── icons/                                 ← App 品牌图标
│   │   ├── icon_concept_v3_forest_jade.svg    ← 矢量源文件
│   │   ├── icon_v3_*.png / .jpg               ← 1024 / 512 多尺寸位图
│   │   ├── icon_v3_midjourney_prompt.md       ← 图像 AI prompt
│   │   └── ui/                                ← UI 功能图标集(12 个 SVG + 预览页 + README)
│   ├── levels/                                ← 关卡数据
│   │   ├── level_template.json                ← LevelData JSON Schema 模板
│   │   ├── L0001.json / L0010.json / L0030.json  ← 3 个示例关卡
│   │   ├── preview.html                       ← 关卡布局可视化预览器(SVG 俯视图)
│   │   └── layouts/                           ← 13 种 LayoutType 标准坐标模板
│   ├── mockups/                               ← (未来)Figma 导出 / 屏幕设计稿
│   └── tokens/                                ← (未来)设计 token JSON 导出
│
└── Assets/                                    ← (阶段 1 才有)Unity 项目目录
```

阶段 1 启动后会增加 `Assets/`(Unity 项目代码);`docs/adr/`、`docs/legal/`、`design/levels/layouts/`、`design/icons/ui/` 均已建立,后续按类追加。

---

## 设计原则

1. **默认零压力** —— 没有计时器、没有失败惩罚、没有评分排行
2. **完全离线** —— 核心玩法不需要网络
3. **隐形 AI** —— App 内永远不出现 "AI" 字样,用户通过体验感受
4. **健康感而非健康声明** —— 严守 FTC 红线,**禁用** "improve cognitive"、"prevent dementia"、"clinically proven" 等
5. **极致老年友好** —— 最小字号 16sp,触控区 ≥48dp,WCAG AA 对比度
6. **成本上限纪律** —— 任何月度 > $50 的功能必须有明确 ROI

---

## 我们不做什么

* ❌ AI 语音陪伴(成本高,价值未验证)
* ❌ AI 对话陪伴(月成本爆炸,无可持续收入支撑)
* ❌ AI 自定义图像主题(图像生成质量不可控)
* ❌ 云端 LLM 对全部用户开放(违背免费产品定位)
* ❌ 任何医学声明(法律红线)
* ❌ 自建复杂后端(MVP 完全用 Firebase + GPGS 免费档)

---

## License

待定。建议:Proprietary(私有)直到上架,或 MIT(若希望开源协作)。

---

## 致谢与参考

* **对标产品**:[Vita Mahjong](https://vita-mahjong.app) —— 我们尊重你的成就,但我们想做不一样的东西
* **设计灵感**:Hasui Kawase 的日式版画 / Studio Ghibli 的治愈手绘 / wabi-sabi 美学
* **AI 协作**:架构纲要、Demo、视觉设计都通过 Anthropic Claude 协作产出

---

<div align="center">

**Made with 🍵 for everyone who needs 10 quiet minutes.**

</div>
