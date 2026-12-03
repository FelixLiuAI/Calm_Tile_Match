> 历史快照：归档于 2026-12-03，不作为当前实施指令。当前版本见 [原文档入口](../../../HANDOFF.md)。相对链接已按归档位置调整，Markdown 硬换行已规范化。

> **2026-11-30 当前决定覆盖下方历史规划**：首发为微信小游戏，单机本地存档，无业务服务器。现有 H5 为快速调试入口，新增共享 Canvas 界面与独立微信工程；不以 Unity / Google Play / Firebase 为首发依赖。当前 0.5.0 为工程候选，关卡 main-3 已扩至 1000 关（前 100 关冻结），AppID 尚未准备，未完成真实微信工具/真机/提审验收。实现、运行命令和发布门禁以 [wechat/README.md](../../../wechat/README.md) 为准。用户授权常规产品与开发取舍自主推进，禁止未授权 push；公司 Jackaroo/Unity 项目不在范围内。

# HANDOFF.md · 切换 AI 工具的标准开场白

**用途**:当您换用新的 AI 工具(Cursor / Claude Code / Windsurf / 新对话窗口)继续这个项目时,**第一句话就用这个模板**。

> ⚡ **TL;DR** — 把下面"标准开场白"整段复制粘贴到新 AI 对话里,新 AI 5 秒内就能接上项目状态,无需任何额外解释。

---

## 一、标准开场白(整段复制)

```
我在做 Calm Tile Match — 一款面向海外中老年用户的禅意麻将连连看游戏。
当前阶段:阶段 0 → 阶段 1 过渡(文档 + Demo + 视觉资产已就绪,即将开始
Unity MVP 开发)。

仓库:https://github.com/FelixLiuAI/Calm_Tile_Match
本地路径:/Users/liudefu/workspace_plaud/Calm_Tile_Match/

请先读这两份文件(它们是项目的"实时状态"和"工作手册"):
1. PROJECT_STATUS.md — 当前进度、待办、关键决策
2. README.md — 项目门面 + 文档索引

然后根据我接下来的具体任务,再读对应章节:
- 写代码 → 架构纲要 + AI协作开发指南第三章(提示词模板)
- 改 UI → UI规格 + 架构纲要第十二章(可访问性)
- 改 demo → design/prototypes/Demo.html
- 生成图标/视觉 → 视觉设计生成指南
- 改文档体系 → 对应文档 + 更新 PROJECT_STATUS.md

工作约束(重要):
- App 内永远不出现"AI"字样(用户面隐形)
- 严守医学声明红线(不写 "improve cognitive"、"prevent dementia" 等)
- 文档颗粒度:写到"规格+契约+伪代码"为止,不写逐行 C# 代码
- 所有 AI 玩法本地实现,零服务器、零 API key
- 命名空间用 FelixLiu.CalmTileMatch.*(C# 代码)

我现在要做的具体任务:[在这里填写]
```

---

## 二、按任务类型,补充喂哪些文档

复制上面开场白后,**根据本次任务**额外把这些文档片段贴给 AI(或上传):

### A. 写 Unity 代码(阶段 1 启动时)
* **必读**:架构纲要 §1-§5(技术栈、目录结构、数据结构、模块划分)
* **必读**:架构纲要 §14(命名与代码规范)
* **必读**:AI协作开发指南 §3(提示词模板)
* **必读**:AI协作开发指南 §4(Review 检查清单)
* **必读**:AI协作开发指南 §5(防止 AI 自由发挥的红线)

### B. 写 Core 层(纯逻辑,不依赖 Unity)
* 上面 A 全部 +
* 架构纲要 §4(核心数据结构)
* 架构纲要 §10(C# 模式与反模式)

### C. 写 Services 层(AdMob/Firebase/GPGS)
* 上面 A 全部 +
* 架构纲要 §5.2(对应接口契约)
* 架构纲要 §6(SDK 接入规范)
* 架构纲要 §11(错误处理)

### D. 写 AI 模块(3 个 MVP AI 玩法 / Weekly Garden 等)
* 上面 A 全部 +
* 架构纲要 §7(AI 玩法架构,含完整伪代码)
* 架构纲要 §4.3(PlayerSkillProfile 数据结构)

### E. 写 UI 层
* 上面 A 全部 +
* UI规格 全文(8 屏 + 组件库)
* **Onboarding设计 全文**(首次启动的 3 屏:Welcome / Mini Tutorial / Comfort)
* **动效规格 全文**(Token / DOTween / 牌交互 / 转场 / Reduced Motion 降级表)
* **设计Token索引 全文**(颜色/字体/间距/圆角/触控/时长/缓动统一命名 + Unity C# 实现骨架)
* **异常状态UI规格 全文**(12 种异常/空状态/边界条件的文案 + 行动按钮 + 埋点)
* **本地化文案表 全文**(所有 EN/ZH 字符串 key,Unity Localization 数据源)
* **可访问性自检报告 全文**(WCAG AA 已发现的修复项 + PR Review 清单)
* 架构纲要 §9(EventBus)
* 架构纲要 §12(可访问性)
* 架构纲要 §13(本地化)

### F. 调试 / 修 Bug
* PROJECT_STATUS.md +
* 架构纲要 §11(错误处理)
* **异常状态UI规格**(对照出错时用户面应该看到什么)
* AI协作开发指南 §3.6(修 Bug 提示词模板)
* 出问题模块对应的源代码(您贴给 AI)

### G. 写 / 调 demo HTML
* PROJECT_STATUS.md +
* design/prototypes/Demo.html(整个文件)
* UI规格(对应屏)

### H. 生成视觉资产(图标 / 背景 / UI 元素)
* 视觉设计生成指南 全文
* (不需要读其他文档)
* 推荐工具:Midjourney v6+ / DALL-E 3 / SD XL

### I. 写 / 改业务规划 / 商店素材
* 项目规划 v2(全文)
* PROJECT_STATUS.md
* (不需要读架构纲要)

---

## 三、新 AI 容易踩的 6 个坑(提前告诉它)

如果新 AI 不熟悉这个项目,以下错误大概率会犯。**最好在开场白里就说清楚**:

### 坑 1:在 App 内显式标注 "AI"
* ❌ "AI 推荐的关卡" / 显示 AI ✦ 徽章
* ✅ 用极淡呼吸光晕暗示;主菜单显示"For You Today"而非"AI 推荐"

### 坑 2:写出健康声明触发法律风险
* ❌ "improve cognitive function" / "prevent dementia"
* ✅ "mindful minutes" / "play at your own pace"

### 坑 3:把架构文档当成代码副本
* ❌ 在 markdown 里写完整的 C# 类实现
* ✅ 写到"方法签名 + 伪代码"即止,实现去源代码

### 坑 4:引入 Unity 之外的重型框架
* ❌ 上来就推荐 Zenject / VContainer / DOTS / ECS
* ✅ 用简单的 ServiceLocator + 单例 + 直接 C# 代码

### 坑 5:用云端 LLM 处理 AI 玩法
* ❌ 调 OpenAI / Claude / Gemini API 做难度推荐或鼓励文案
* ✅ 全部本地规则引擎 / 模板 / 简单统计

### 坑 6:在用户面暴露技术细节
* ❌ 错误消息显示 NullReferenceException
* ✅ 显示"Couldn't load this level. Try again, or pick another."

---

## 四、新 AI 必读的"约束语句"(粘贴到系统提示或开场白)

```
项目约束(必读,违反任一项视为失败):

1. 引擎语言已锁定 Unity 6 LTS + C#,不要建议其他引擎或语言
2. 后端策略已锁定 Firebase + Google Play Games Services 免费档,
   阶段 4 前不接任何云端 LLM API,不自建服务器
3. AI 玩法策略已锁定 4 阶段路线图(见架构纲要 §7.10),
   永不做清单:AI 语音陪伴 / 对话陪伴 / 图像主题生成 / 云端 LLM 对全员开放
4. App 内绝对不出现 "AI" 字样,改用隐形体验式呈现
5. 医学声明红线:禁用 "improve/prevent/treat + cognitive/dementia/disease"
6. 命名空间用 FelixLiu.CalmTileMatch.*,private 字段用 _camelCase,
   async 方法接 CancellationToken
7. 不允许在 Update 中做对象查找 / 字符串拼接 / new 对象
8. 单方法 ≤ 50 行,单类 ≤ 400 行
9. 文档颗粒度:写到"规格 + 契约 + 伪代码"即止,不下沉到 C# 代码
10. 任何月度成本 > $50 的功能必须有明确 ROI(见架构纲要 §8.7)
```

---

## 五、当新 AI 偏离了怎么办

跨次对话中,新 AI 可能在 10+ 轮后开始遗忘约束。**预警信号**:

* 它开始写完整的 C# 类实现到文档里
* 它建议引入未在架构里定义的库
* 它给出的代码命名规范不一致
* 它建议接入云端 LLM 做某个功能

**处理**:
1. 立刻重申:"提醒,本项目约束 N。请重看 PROJECT_STATUS.md 和 HANDOFF.md。"
2. 如果仍然偏离 → **开新对话**,重新喂上下文。不要在偏离的对话里继续。

---

## 六、常用 AI 工具的特殊提示

### Cursor / Claude Code(IDE 集成)
- 在项目根目录建 `.cursorrules` 或 `.claude/CLAUDE.md`,把"四、约束语句"贴进去
- 让 AI 默认读取这份约束

### Anthropic Claude(网页/API)
- 把"四、约束语句"贴进 System Prompt
- 每次对话开始喂 PROJECT_STATUS.md + HANDOFF.md

### ChatGPT / GPT-5 / 其他
- 同上,把约束作为系统消息或对话开头

### GitHub Copilot
- 不适合需要长上下文的任务;只用它做局部补全
- 不要让它做架构决策

---

## 七、本文档自身的更新规则

每次发生这些事件时,**更新这份 HANDOFF.md**:

* 完成一个阶段(0/1/2/3) → 更新"当前阶段"描述
* 加入或砍掉一个 AI 玩法 → 更新"坑 5"或"约束 3"
* 改变后端策略 → 更新"约束 2"
* 仓库结构变化(增加 Assets/ 等)→ 更新引用路径

---

## 八、版本历史

| 版本 | 日期 | 变更 |
| :--- | :--- | :--- |
| v1.0 | 2026-05-26 | 初版:标准开场白 + 任务-文档映射表 + 6 个常见坑 + 10 条硬约束 + 工具特殊提示 |

---

**这份文档是您"项目的瑞士军刀"**——任何时候迷路、任何时候换工具、任何时候疑惑下一步,先打开它。

如果用了几次发现还有别的"新 AI 容易犯的错",随时回来加一条到第三节"6 个坑"里。
