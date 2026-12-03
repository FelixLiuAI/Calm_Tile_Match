> 历史快照：归档于 2026-12-03，不作为当前实施指令。当前版本见 [原文档入口](../../../AI协作开发指南.md)。相对链接已按归档位置调整，Markdown 硬换行已规范化。

# Calm Tile Match · AI 协作开发指南

**版本**：v1.0
**编写日期**：2026-05-26
**适用阶段**：阶段 1 - 阶段 3
**关联文档**：《Calm Tile Match 项目规划 v2》、《Calm Tile Match 架构纲要 v2.0》
**性质**：实战操作手册 + 提示词模板库 + Review 检查清单
**主要受众**：本项目开发者本人
**核心问题**：在"几乎全部由 AI 写代码"的工作流下，如何保证产出的代码符合架构、可维护、可扩展

---

## 前言：为什么需要这份指南

AI 写代码的能力越来越强，但它有一个根本性的局限：**AI 没有长期记忆，每次新对话都是从零开始**。这意味着：

* AI 不知道您之前做过哪些架构决策
* AI 不知道您项目里 `IAdService` 接口长什么样
* AI 不知道您命名规范要求 private 字段用 `_camelCase`
* AI 不知道您不允许在 Update 中调用 `GameObject.Find`

如果每次都靠"AI 自由发挥 + 您手动改"的方式工作，代码很快就会变得风格混乱、架构漂移、Bug 频出。当代码量超过 5000 行时，您将完全失去对项目的整体控制。

**这份指南的目的，就是给您一个"AI 协作工作流"**，让 AI 在严格的约束下高质量产出代码，而您只需要做架构决策、Review 关键改动、修复偶发问题，而不是当 AI 的人肉调试器。

---

## 一、AI 协作的核心原则

### 1.1 五条总原则

1. **每次对话先喂上下文，不要假设 AI 记得任何东西**
2. **让 AI 做窄任务，不要让它独立设计模块**
3. **每次 AI 产出都对照 Review 清单走一遍，不偷懒**
4. **碰到 AI 卡壳超过 3 轮就停下来人工接手，不要无限循环**
5. **架构决策永远是人做的，AI 只负责实现**

### 1.2 AI 和人的责任划分

| 决策类别 | 应该由 | 说明 |
| :--- | :--- | :--- |
| 引擎与 SDK 选型 | 人 | 已在架构纲要中锁定 |
| 模块划分与接口设计 | 人 | 已在架构纲要 5.2 节定义 |
| 数据结构定义 | 人 | 已在架构纲要 4.x 节定义 |
| 命名规范 | 人 | 已在架构纲要 14.1 节定义 |
| 算法选择（如求解器用 DFS 还是 BFS） | 人 + AI 讨论 | 人最终拍板 |
| 算法实现（如具体 DFS 代码） | AI | 按伪代码翻译 |
| 单元测试用例编写 | AI | 按规格生成 |
| Bug 定位 | AI + 人 | AI 先尝试，人 verify |
| Bug 修复 | AI | 在人确认根因后实施 |
| 性能优化 | 人 + AI | 人指明瓶颈，AI 提方案 |
| 第三方库引入 | 人 | 涉及合规与依赖管理 |
| 美术资源 / 音效选型 | 人 | AI 不负责 |
| 关卡内容设计 | 人 | AI 仅辅助生成候选 |

### 1.3 文档颗粒度（重复强调）

架构纲要已经反复说明：**文档应到「规格 + 契约 + 关键算法伪代码」即止**。

本指南遵循同样原则：**不在本指南中写具体的 C# 代码示例**，而是写"如何让 AI 写出正确的代码"的元方法。

---

## 二、项目上下文喂养策略

### 2.1 每次新对话必须喂养的核心信息

每次开新的 AI 对话（无论是 Claude、Cursor、Aider 还是其他），第一句话必须包含以下三件事：

**1. 项目身份与目标**

```
我在做 Calm Tile Match —— 一款面向海外中老年的禅意麻将连连看游戏。
目标：3-4 个月内上架 Google Play，长期向百万日活演进。
特点：Unity 6 + C# + 纯单机 + 本地 AI 玩法。
```

**2. 当前任务范围**

明确告诉 AI 这次对话要做什么、不做什么。例如：

```
本次对话只做：实现 Core 层的 BoardLogic 类（牌面匹配与阻塞检测）。
不做：UI、动画、音效、与其他模块的集成。
```

**3. 喂上下文文档**

把架构纲要中与本次任务相关的章节直接粘贴或附件给 AI。**不要让 AI 自己去找。**

### 2.2 三档喂养策略（按任务类型）

| 任务类型 | 必须喂养的文档片段 |
| :--- | :--- |
| **Core 层模块**（求解器、AI 算法、Mind Stats 聚合） | 第一章技术栈 + 第四章数据结构对应节 + 第五章 5.1 边界规则 + 第十章模式与反模式 |
| **Services 层模块**（IAdService、IAnalyticsService 等） | 第一章 + 第五章 5.2 对应接口契约 + 第六章 SDK 规范 + 第十一章错误处理 |
| **UI 层 / Application 层** | 第三章状态机 + 第九章事件总线 + 第十二章可访问性 |
| **AI 模块** | 第七章全章 + 第四章 4.3 PlayerSkillProfile |
| **测试** | 第十五章 + 对应被测模块章节 |
| **修 Bug** | 第十一章错误处理 + 出问题模块的对应章节 |

**关键原则**：宁可多喂上下文，不要少喂。**多喂的成本是几秒钟，少喂的成本是返工几小时**。

### 2.3 上下文窗口管理

当对话变长（超过 30 轮）时，AI 容易"遗忘"前面的约定。应对策略：

* 每 10 轮主动重申一次关键约定："提醒：所有 private 字段用 _camelCase。"
* 当感觉 AI 偏离了，**主动开新对话**，重新喂养上下文
* 不要试图在一个对话里完成一个完整模块（除非模块很小）

### 2.4 多模型协作策略

不同 AI 工具有不同强项，建议按场景分工：

| 场景 | 推荐工具 | 原因 |
| :--- | :--- | :--- |
| 架构讨论、Review、文档写作 | Claude（如本对话） | 长上下文 + 强推理 |
| 实际代码生成与编辑 | Cursor / Claude Code / Windsurf | 在 IDE 内直接修改 + 看代码上下文 |
| 快速补全 / 单行预测 | GitHub Copilot | 实时性最好 |
| 解释陌生 API / Unity 文档查询 | 任意带浏览能力的 | 能查最新文档 |
| Bug 调试 / Stack Trace 分析 | Claude / Cursor | 推理能力强 |

**不要**把所有事都用同一个工具，但**也不要**频繁切换——按上面表选定主力后稳定使用。

---

## 三、提示词模板库

下面是按任务类型分类的标准提示词模板。**使用时复制粘贴，按 `{}` 占位符填入具体内容**。

### 3.1 实现 Core 层模块

```
任务：实现 Core 层的 {ClassName} 类。

背景：
- 项目：Calm Tile Match（Unity 6 + C#）
- 命名空间：FelixLiu.CalmTileMatch.Core
- 本类职责：{一句话描述}

强制约束（违反任一项视为失败）：
1. 不允许引用 UnityEngine.UI、UnityEngine.SceneManager
2. 不允许调用 GameObject.Find / FindObjectOfType
3. 所有 private 字段使用 _camelCase
4. 所有 public 方法首字母大写
5. 异步方法必须接受 CancellationToken
6. 不允许使用 dynamic / goto / unsafe
7. 单个方法不超过 50 行
8. 单个类不超过 400 行

规格参考：
{粘贴架构纲要对应章节}

伪代码：
{粘贴架构纲要中的伪代码（如有）}

请实现该类。代码必须可单元测试（无 Unity 依赖）。
完成后请说明：
- 你做了哪些不在规格里的决策（如有）
- 哪些边界 case 没有覆盖（如有）
```

### 3.2 实现 Services 层接口

```
任务：实现 Services 层的 {ServiceImpl} 类，它实现 {IServiceInterface} 接口。

背景：
- 项目：Calm Tile Match（Unity 6 + C#）
- 命名空间：FelixLiu.CalmTileMatch.Services
- 本服务封装的 SDK：{SDK 名称与版本}

接口契约（必须严格遵守）：
{粘贴架构纲要 5.2 节对应接口的完整签名}

错误处理要求（必须严格遵守）：
{粘贴架构纲要 11.3 节对应服务的失败恢复路径}

强制约束：
1. 所有 SDK 调用必须有超时保护（默认 10 秒）
2. SDK 初始化失败时降级到空实现（不抛异常）
3. 所有错误必须通过 IAnalyticsService 记录
4. 不允许在主线程做 SDK 阻塞调用
5. SDK 事件回调必须 marshal 到主线程

请实现该类。
完成后请说明：
- 你假设了哪些 SDK 行为（建议查文档验证）
- 哪些错误场景的处理你认为还需要讨论
```

### 3.3 实现 AI 玩法算法

```
任务：实现 AI 模块的 {AlgorithmName}。

背景：
- 这是 Calm Tile Match 的核心差异化功能之一
- 必须本地实现，零外部 API 调用
- 性能预算：{从架构纲要 17.1 节查表}

完整伪代码（必须忠实翻译，不要自由发挥）：
{粘贴架构纲要 7.x 节对应算法的伪代码}

边界 case：
{粘贴该算法章节的"边界条件"小节}

强制约束：
1. 算法核心逻辑不依赖 Unity（可单元测试）
2. 不抛异常，所有失败用返回值或默认值表达
3. NaN / Infinity 必须显式处理
4. 必须接受 CancellationToken

请实现，并同时写出至少 5 个 EditMode 单元测试用例覆盖：
- 正常输入
- 空输入
- 极端输入
- 异常数据
- 性能边界
```

### 3.4 实现 UI 控制器

```
任务：实现 UI 层的 {ControllerName} 类。

背景：
- 项目：Calm Tile Match
- 命名空间：FelixLiu.CalmTileMatch.UI
- 对应 Scene：{Scene 名}
- 对应 Prefab：{Prefab 名}

强制约束：
1. UI 层不直接调用 Services，必须通过 Application 层
2. UI 层不持久化数据，所有写入通过 Application 层
3. 任何 async void 事件处理函数顶层 try-catch
4. 不在 Update 中做对象查找或字符串拼接
5. 所有可点击元素触控区 ≥ 48dp × 48dp
6. 文本组件使用 TextMesh Pro，不用 Unity 自带 Text
7. 字号至少支持 Normal/Large/XLarge 三档自动缩放

事件订阅清单（必须实现）：
{列出本控制器需要订阅的 EventBus 事件}

UI 元素清单（请生成对应 SerializeField）：
{列出 Inspector 里需要拖入的元素}

请实现，确保 OnEnable 订阅、OnDisable 解订阅成对出现。
```

### 3.5 编写单元测试

```
任务：为 {ClassName} 编写 EditMode 单元测试。

背景：
- 被测类：{粘贴被测类的接口或公开方法签名}
- 期望覆盖率：行覆盖 > 80%

测试用例清单（必须全部实现）：
{从架构纲要 15.2 节 / 15.3 节查对应模块的测试用例}

强制约束：
1. 测试方法命名：{被测方法名}_{场景描述}_{预期结果}
   例：SweetSpotScore_AllZeroInput_ReturnsZero
2. 每个测试只断言一件事
3. Arrange-Act-Assert 三段结构清晰
4. 性能测试用 Stopwatch，明确阈值
5. 测试间不共享状态（每个测试独立 Setup）

请生成测试代码。
完成后请说明：
- 哪些边界 case 我没在清单里要求但你认为应该覆盖
- 是否有依赖需要 mock，如何 mock
```

### 3.6 修复 Bug

```
任务：修复一个 Bug。

Bug 描述：
{用户复现步骤 + 期望行为 + 实际行为}

Stack Trace 或日志：
{粘贴完整堆栈}

可疑模块的源代码：
{粘贴相关 .cs 文件内容}

相关架构约定：
{粘贴架构纲要里相关的章节}

请：
1. 先分析根因（不要直接改代码）
2. 列出至少两个可能的修复方案
3. 推荐其中一个并说明为什么
4. 写出修复代码（最小改动原则）
5. 写出回归测试用例（防止相同 Bug 复发）

如果信息不足，请告诉我还需要什么。
```

### 3.7 Code Review 请求

```
任务：Review 以下代码，找出违反架构约定或潜在问题的地方。

待 Review 的代码：
{粘贴代码}

Review 标准：
{粘贴下面第四章的 Review 检查清单}

请按清单逐项检查，对每条用 ✅ / ❌ / ⚠️ 标记，并对 ❌ / ⚠️ 给出具体改进建议。
不要重写代码，只指出问题。
```

### 3.8 性能优化

```
任务：优化 {方法名 / 模块名} 的性能。

当前问题：
- 测量数据：{Profiler 截图或具体数字}
- 性能预算：{从架构纲要 17.1 节查}
- 实际差距：{当前 vs 目标}

当前代码：
{粘贴}

请：
1. 先分析瓶颈在哪一行 / 哪个调用
2. 不要"全面重构"，找最小改动
3. 改动后说明预期改善幅度
4. 列出可能引入的新风险

如果不知道瓶颈，请告诉我需要补什么 Profiler 数据。
```

### 3.9 询问陌生 SDK 用法

```
任务：我需要使用 {SDK 名称} 的 {功能}。

项目约束：
- Unity 6 + C#
- 命名空间：FelixLiu.CalmTileMatch.Services
- 必须封装在 IXxxService 接口之后，不直接暴露 SDK 给上层

请：
1. 说明该 SDK 的最新版本号（如果你知道；不确定就说不确定）
2. 提供最简调用示例（仅几行核心代码）
3. 说明常见坑（线程问题、初始化顺序等）
4. 说明该 SDK 的错误处理推荐做法

请不要直接写完整的 Service 实现，等我后续单独要求。
```

---

## 四、AI 代码 Review 检查清单

每次 AI 产出代码后，**强制走一遍这个清单**，不要偷懒。

### 4.1 通用清单（所有代码）

* [ ] 命名规范符合 14.1 节（类 PascalCase / 字段 _camelCase / 常量 UPPER_SNAKE_CASE）
* [ ] 命名空间符合规范（`FelixLiu.CalmTileMatch.{Layer}`）
* [ ] 文件名与类名一致
* [ ] 缩进 4 空格，行宽 ≤ 120
* [ ] using 语句分组（System / UnityEngine / FelixLiu.CalmTileMatch）
* [ ] 没有 `print` / `Debug.Log` 直接调用（必须用 Logger 类）
* [ ] 没有 magic number（必须用常量、ScriptableObject 或 Remote Config）
* [ ] 没有 `// TODO` 不带日期或 issue 号
* [ ] 没有 `dynamic` / `goto` / `unsafe`
* [ ] 没有空的 `catch (Exception)` 静默吞异常
* [ ] async 方法都带 Async 后缀
* [ ] async 方法都接受 CancellationToken（除非有正当理由）
* [ ] 没有 `async void`（除 Unity 事件处理函数）
* [ ] 没有 `.Result` / `.Wait()` 阻塞调用

### 4.2 Core 层专属

* [ ] 不引用 `UnityEngine.UI` / `UnityEngine.SceneManager`
* [ ] 可在 EditMode 测试里实例化（不依赖 GameObject）
* [ ] 所有 public 方法都有 XML 文档注释
* [ ] 算法实现符合架构纲要中对应的伪代码
* [ ] 边界 case（空输入、NaN、负数）显式处理

### 4.3 Services 层专属

* [ ] 实现了 IXxxService 接口的所有方法
* [ ] 所有 SDK 调用有超时保护
* [ ] SDK 失败时降级到空实现，不抛异常
* [ ] 错误通过 IAnalyticsService 记录
* [ ] SDK 回调 marshal 到主线程
* [ ] 接口契约中的事件（如 `OnAdEvent`）正确触发

### 4.4 AI 模块专属

* [ ] 算法实现严格对应架构纲要 7.x 节伪代码
* [ ] 所有失败用默认值兜底，不阻塞游戏
* [ ] 超时保护（推荐 2 秒）
* [ ] NaN / Infinity 显式处理
* [ ] 禁词检查（GenerateDailyEncouragementAsync 必备）
* [ ] 性能预算达标（SmartHint < 100ms）
* [ ] 设置开关关闭时退化到固定行为

### 4.5 UI 层专属

* [ ] 不直接调用 Services
* [ ] EventBus 订阅在 OnEnable / 解订阅在 OnDisable
* [ ] async void 事件处理函数顶层 try-catch
* [ ] 字号支持三档缩放
* [ ] 触控区 ≥ 48dp
* [ ] 不在 Update 中做对象查找或字符串拼接
* [ ] 文本组件用 TextMesh Pro
* [ ] 本地化字符串通过 ILocalizationService 获取

### 4.6 数据层专属

* [ ] 写入用原子操作（先写临时文件再 rename）
* [ ] 读取时损坏文件兜底
* [ ] 版本字段强制检查
* [ ] DateTime 用 ISO 8601 字符串
* [ ] 枚举序列化用名称不用数字
* [ ] 不在主线程做 IO 阻塞

### 4.7 测试专属

* [ ] 方法命名 `{被测方法}_{场景}_{预期}`
* [ ] 每个测试只断言一件事
* [ ] Arrange-Act-Assert 结构清晰
* [ ] 测试间不共享状态
* [ ] 边界 case 覆盖（空、极大、极小、异常）
* [ ] 性能测试有明确阈值
* [ ] 不依赖网络 / 真机 / 时间（除非显式标注）

---

## 五、防止 AI 自由发挥的红线

以下情况一旦出现，**立刻停止当前 AI 对话**，重新喂养上下文或人工接手。

### 5.1 架构层红线

* AI 引入了未在架构纲要中定义的第三方库
* AI 修改了 IXxxService 接口签名
* AI 创建了未在第二章目录结构里的目录
* AI 跨越了模块边界（Core 层引用了 Services / UI 层直接读写文件等）
* AI 修改了 SaveData 结构但没动 Version 字段
* AI 自创了一套命名规范

### 5.2 代码层红线

* AI 生成的单个方法超过 80 行 → 拆分
* AI 生成的单个类超过 500 行 → 拆分
* AI 写出 `try { ... } catch { }` 静默吞异常
* AI 在循环中做字符串拼接 / `new` 对象 / 查找
* AI 在 Update 中调用 SDK 方法
* AI 用 `Task.Wait()` / `.Result` 同步等待
* AI 直接调 `FirebaseAnalytics.LogEvent` 而不通过 `IAnalyticsService`
* AI 硬编码了应该走 Remote Config 的参数（如广告频次、AI 权重）

### 5.3 测试层红线

* AI 给的测试只断言"不抛异常"而不验证实际结果
* AI 给的测试相互依赖（一个失败导致后面全失败）
* AI 给的测试覆盖率 < 60%（按行计）
* AI 跳过了边界 case 测试

### 5.4 协作层红线

* AI 同一个 Bug 修了 3 次还不对 → 人接手
* AI 说"我可以重写整个模块" → 拒绝，要最小改动
* AI 在没有问您之前自己加了依赖 → 回滚
* AI 在没有问您之前自己改了文件路径 → 回滚

---

## 六、常见 AI 出错模式与纠正

### 6.1 Unity API 版本错配

**现象**：AI 用了 Unity 老版本的 API（如 `WWW` 类、旧版 `UnityEngine.UI.Button` 事件）。

**纠正**：在提示词里明确加入"Unity 6 LTS / 2024+ API only"，并在 Review 时检查是否调用了 Obsolete 方法。

### 6.2 async/await 误用

**现象**：
- `async void` 用在非事件处理函数
- 用 `Task.Run` 包裹同步代码
- 漏写 `await` 导致 Task 未执行
- `.Result` / `.Wait()` 死锁

**纠正**：Review 清单 4.1 中列了 4 条相关项，逐项查。

### 6.3 GameObject 单例问题

**现象**：AI 用 MonoBehaviour 单例 + `DontDestroyOnLoad`，在场景切换时出现重复实例或丢失。

**纠正**：架构纲要 10.1 节明确指定单例用纯 C# 静态类或 ScriptableObject，不用 GameObject 单例。在提示词里强调这点。

### 6.4 性能反模式

**现象**：
- 在 Update 中 `Find`
- 在循环中 `new` / 字符串拼接
- 用 `Resources.Load` 而不是 Addressables

**纠正**：Review 清单 4.1 / 4.5 中相关项。

### 6.5 SDK 初始化时序

**现象**：AI 在 Awake 中调用其他单例的方法，但那个单例还没初始化。

**纠正**：架构纲要 6.4 节定义了 ServiceLocator 注册顺序。强制在提示词里说明"所有 SDK 通过 ServiceLocator.Get 获取，不在 Awake 中"。

### 6.6 异常处理过度宽松

**现象**：`try { ... } catch { }` 或 `catch (Exception e) { Debug.Log(e); }`。

**纠正**：Review 清单 4.1 中明确禁止静默吞异常。所有异常必须至少通过 Logger.Error 上报。

### 6.7 命名漂移

**现象**：AI 在第 10 轮对话后忘了 `_camelCase` 规则，开始用 `m_camelCase` 或 `camelCase`。

**纠正**：每 10 轮主动重申命名规范；或开新对话重新喂养。

### 6.8 接口契约不遵守

**现象**：AI 实现了 `IAdService` 但漏掉了 `IsAdvertisingAllowed` 属性。

**纠正**：提示词模板 3.2 中要求严格遵守契约，并在 Review 时逐项核对接口成员。

### 6.9 过度抽象

**现象**：AI 为一个简单功能创建了 3 个接口、2 个抽象类、1 个工厂模式。

**纠正**：原则"当下够用，不为未来过度设计"。Review 时挑战每个抽象层是否真的需要。

### 6.10 注释噪音

**现象**：AI 给每一行加了无意义注释（`// 设置 x 为 1`）。

**纠正**：架构纲要 14.3 节明确"不写废话注释"。Review 时删冗余注释。

---

## 七、阶段 1 实战开发顺序

下面是阶段 1 推荐的开发顺序，每步标注了"主要喂养的文档章节"。

### 7.1 第 1-2 天：项目脚手架

* 创建 Unity 项目
* 按架构纲要第二章建目录骨架
* 创建 .asmdef 文件锁定 Assembly 边界
* 提交首个 commit

**喂养**：架构纲要 1.1、2.x。**AI 任务**：生成 .asmdef 文件清单 + .gitignore 文件。

### 7.2 第 3-5 天：核心数据结构与 Repository

* 实现 LevelData、SaveData、PlayerSkillProfile 等数据类
* 实现 SaveDataRepository（含版本迁移、原子写入、损坏兜底）
* 写 EditMode 单元测试

**喂养**：架构纲要 4.x 全章 + 第十一章错误处理。**AI 任务**：用提示词模板 3.1。

### 7.3 第 6-8 天：Core 层基础

* 实现 BoardLogic、TileMatchRules、LevelSolver
* 求解器对 30 个候选关卡跑一遍，确认全部可解
* 写测试

**喂养**：架构纲要第五章 + 第十五章 15.2。**AI 任务**：模板 3.1 + 3.5。

### 7.4 第 9-11 天：AI 模块（核心差异化）

* 实现 LocalAiProvider 的三个方法
* 写测试覆盖所有边界 case
* 实现 IAiService 接口与 ServiceLocator 注册

**喂养**：架构纲要第七章全章。**AI 任务**：模板 3.3。

### 7.5 第 12-14 天：Services 层（不含广告）

* 实现 AnalyticsService（含空实现降级）
* 实现 CrashService、RemoteConfigService、LocalizationService、SettingsService
* 接入 Firebase

**喂养**：架构纲要 5.2 + 6.1 + 11.3。**AI 任务**：模板 3.2。

### 7.6 第 15-18 天：Application 层与 EventBus

* 实现 EventBus
* 实现 GameStateManager、LevelController、StatsController
* 串通 Boot → Menu → Game → Stats 完整流程

**喂养**：架构纲要第三、五、九章。**AI 任务**：模板 3.1（Application 层视为 Core 处理）。

### 7.7 第 19-22 天：UI 层

* 实现各场景的 Controller
* 套用美术资源
* 实现 Mind Stats 页面
* 实现设置页面

**喂养**：架构纲要第三、九、十二章。**AI 任务**：模板 3.4。

### 7.8 第 23-25 天：关卡内容

* 完成 30 个关卡的 ScriptableObject 配置
* 关卡求解器验证全部 PASS
* 调难度曲线

**喂养**：架构纲要 4.1。**AI 任务**：辅助生成关卡候选（非主导）。

### 7.9 第 26-28 天：集成测试与真机调试

* 在低端真机跑通完整流程
* 修主要 Bug
* 性能调优到符合 17.4 验收

**喂养**：架构纲要第十一、十七章。**AI 任务**：模板 3.6 + 3.8。

### 7.10 第 29-30 天：阶段 1 收尾

* 亲友测试
* 修反馈 Bug
* 打 tag v0.1-MVP

---

## 八、跨次对话上下文管理

### 8.1 项目级"长上下文"文档

在 GitHub 仓库根目录维护 `CONTEXT.md`，每次开新对话第一句话粘贴它：

```
内容包括：
1. 项目一句话介绍
2. 当前阶段（阶段 1 / 2 / 3）
3. 当前进度（已完成的模块清单）
4. 当前正在做的事
5. 已知的开放问题
6. 最近 10 条提交的简短说明
```

每次完成一个里程碑后更新 `CONTEXT.md`。

### 8.2 模块级"接口快照"

对于每个已实现的模块，在 GitHub 仓库 `docs/snapshots/` 下维护一个 `.md`：

* `IAdService.snapshot.md` — IAdService 接口的最终签名 + 关键约定
* `BoardLogic.snapshot.md` — BoardLogic 的 public 方法签名

新对话需要修改某个模块时，喂养对应快照即可，不必扔整个 .cs 文件。

### 8.3 决策日志（ADR）

在 GitHub 仓库 `docs/adr/` 下维护决策日志：

* `ADR-001-unity-6-lts.md` — 为什么选 Unity 6 LTS
* `ADR-002-no-cloud-llm.md` — 为什么 MVP 不接云端 LLM
* `ADR-003-savedata-no-encryption.md` — 为什么存档不加密

每条 ADR 用统一模板：背景 / 决策 / 备选方案 / 理由 / 影响。

**用途**：未来 AI 工具问到"为什么 X" 时，您可以直接喂对应 ADR，避免一次次重新讨论。

---

## 九、AI 协作中的人类工作清单

虽然代码主要由 AI 写，**以下工作必须人做**：

### 9.1 每天必做（≤ 30 分钟）

* 检查 Crashlytics 后台新增崩溃
* 检查 Analytics 后台关键事件量
* 处理 GitHub Issue（如果有协作者）
* 把当天的进展写到 CONTEXT.md

### 9.2 每周必做（≤ 2 小时）

* 跑一遍 EditMode 测试套件
* 在真机上玩 15 分钟，记录手感问题
* Review 本周 AI 产出的代码（抽样 20%）
* 更新 ADR（如有新决策）

### 9.3 每个阶段必做

* 核对架构纲要中"待定事项"是否全部决策
* 真机验收性能预算（架构纲要第十七章）
* 整理本阶段的 ASO 关键词进展
* 备份关键资产到 Google Drive / Dropbox

---

## 十、模型选型建议

### 10.1 主力模型推荐

对于"几乎全部由 AI 写代码"的工作流，推荐组合：

| 角色 | 推荐 | 备选 |
| :--- | :--- | :--- |
| **架构讨论 / 复杂决策 / Review** | Claude（高级模型） | GPT-4 / Gemini Pro |
| **IDE 内代码生成** | Cursor + Claude Sonnet | Windsurf / Aider |
| **代码补全** | GitHub Copilot | Tabnine |
| **快速查 API** | 任意带 Web 的模型 | — |

### 10.2 模型选择的判断标准

* **任务复杂度**：高 → 用强推理模型（Claude / GPT-4）；低 → 用快速模型
* **上下文长度**：长 → 用 Claude（200K+ 上下文）
* **预算敏感度**：高 → 用更便宜的 Haiku / 4o-mini 处理日常
* **IDE 集成需求**：高 → 用 Cursor / Windsurf

### 10.3 不推荐的工具组合

* **本地小模型**（< 13B 参数）：质量不够，Unity / C# 语料偏弱
* **Devin 类全自主 Agent**：对个人开发者来说太黑盒，难以介入
* **同时用 4+ 工具**：上下文切换成本太高

---

## 十一、AI 协作的常见迷思

### 11.1 "AI 能写完整 APP"

错。AI 能写代码片段、模块、修 Bug，但**完整 APP 需要架构决策、产品判断、用户体验、运营策略**——这些 AI 都不擅长。

把 AI 当成"无限耐心的资深工程师"，而不是"产品经理 + 设计师 + 工程师 + 运营"。

### 11.2 "给 AI 足够上下文它就能做对"

错。AI 即使有完整上下文，仍然会：
* 偶尔忽略约束
* 在长对话中遗忘前面的约定
* 对模糊指令给出"看起来合理但不对"的答案

**每次都 Review，不要假设 AI 都做对了**。

### 11.3 "AI 写的代码不需要测试"

错。**AI 写的代码比人写的更需要测试**，因为：
* AI 不完全理解业务上下文
* AI 容易做出"局部合理但全局错误"的决策
* AI 的微小命名错误（typo）人工 Review 容易漏

### 11.4 "用 AI 就能跳过架构设计"

错。**没有架构，AI 写出来的代码是一盘散沙**。架构纲要是 AI 协作的前提，不是负担。

### 11.5 "AI 越大越好"

错。复杂任务用强模型，简单任务用快模型。同一个任务在 Claude / GPT-4 / Gemini 上跑，**重点是输入提示词质量**，模型本身的差距没想象的大。

---

## 十二、阶段性 Review 节点

在以下节点必须做一次"全局 Review"，不限于 AI 产出的单个改动：

### 12.1 阶段 1 完成时

* 所有 30 关可通关
* EditMode 测试通过率 100%
* 在 3 台真机上跑通
* Crashlytics 无 P0 / P1 崩溃
* 代码总量预估 5000-10000 行，**人工抽查 10%**

### 12.2 阶段 2 完成时（Closed Testing 前）

* 100 关全部 Solver 验证
* AdMob / Firebase / GPGS 集成完整
* 真实测试者 20+ 名
* 留存数据达标
* 代码总量预估 15000-25000 行，**人工抽查 5%**

### 12.3 阶段 3 完成时（公开上架前）

* 所有 ASO 素材到位
* 4 种语言本地化通过母语者
* 性能预算全部达标
* 上线前自检清单全部 ✅

---

## 十三、Git 工作流与提交规范

> 这个项目是单人 + AI 协作开发。规范不是为了套流程,而是为了:
> 1. 让历史半年后还看得懂
> 2. 让多机器协作时身份不出错
> 3. 让 AI 工具能照规矩自动产出 commit,不靠人工反复纠正

### 13.1 身份分离(已配置,不要随便动)

本机有两个 SSH key:

* `~/.ssh/id_ed25519` —— 默认 key(公司用)
* `~/.ssh/id_ed25519_github_personal` —— 个人 key(本项目用)

通过 `~/.ssh/config` 中的 `Host github-personal` 别名,强制本项目走个人 key(`IdentitiesOnly yes`)。

**远端 URL 必须保持**:

```
git@github-personal:FelixLiuAI/Calm_Tile_Match.git
```

**绝对禁止**改成 `git@github.com:...` —— 否则 SSH 会回退到默认 key(公司 key),提交身份会错位且不会有任何报错。

**本仓库本地 git 身份**(覆盖全局):

```
user.name  = FelixLiuAI
user.email = liudefu1993@gmail.com
```

**全局 `user.email` 故意留空**——这是安全网:新克隆任何仓库时若忘了设本地身份,git 会直接报错而不是悄悄用错身份提交。**不要"顺手"把全局 email 补上**。

### 13.2 分支策略

| 阶段 | 策略 |
| :--- | :--- |
| 阶段 0-1(当前) | 只用 `main`;直接在 main 上 commit;push 前先 `git pull --rebase` |
| 阶段 2+ | `main` + `feature/*`;feature 分支合并前 squash |
| 阶段 3+(若有协作者) | 加 `dev` 分支 + PR review |

**分支命名**(阶段 2+ 起):

* `feature/ai-adaptive-difficulty` —— 新功能
* `fix/tile-overflow-bamboo-forest` —— 修 bug
* `chore/upgrade-firebase-sdk` —— 杂活
* `docs/update-arch-section-7` —— 仅文档

### 13.3 提交粒度

**一个 commit = 一件可以独立描述的事**。

✅ 好的提交:

* `Add tile collision detection in Core`
* `Fix Weekly Garden 0-day bug in demo`
* `Update architecture outline §7.10 for AI roadmap`

❌ 不好的提交:

* `Update files`(无信息量)
* `WIP`(除非是个人 stash,绝不要 push)
* 一个 commit 改 20 个文件覆盖 3 件无关的事

**何时 commit**:

* 完成一个完整的、可工作的小步(即使功能没全做完)
* 重构前后各 commit 一次(让回滚有锚点)
* AI 写了一段代码且你 review 通过后,立刻 commit(不要积压)
* 配置变更(`.gitignore`、`Packages/manifest.json`)单独 commit

### 13.4 提交信息格式

简化版(不强制 Conventional Commits):

```
<动词> + <对象简述>(≤ 70 字符)

<可选 body:解释为什么这样改,而不是描述改了什么——diff 已经描述了改什么>
```

示例:

```
Add .gitignore for Unity, Rider, macOS, and secrets

Prepares the repo for Unity 6 project skeleton in Stage 1.
google-services.json kept tracked for now; guard rule is in place
(commented) and should be enabled if the repo ever goes public.
```

**类型前缀**(阶段 2+ 起统一):

| 前缀 | 含义 |
| :--- | :--- |
| `feat:` | 新功能 |
| `fix:` | bug 修复 |
| `docs:` | 仅文档 |
| `chore:` | 杂活(改配置、依赖) |
| `refactor:` | 重构,不改行为 |
| `test:` | 加/改测试 |
| `build:` | 构建 / 打包 |
| `style:` | 仅格式化,不改逻辑 |

示例:`feat: add adaptive difficulty selector in AI module`

**语言**:统一英文 commit message。Unity / Firebase / GPGS 工具链全是英文,PR / issue / 搜索都更顺。

**Co-Authored-By 行**:本项目历史不带 `Co-Authored-By: AI` 一类标签。如果你希望 AI 工具自动加,**显式告诉它**;否则一律不加,保持历史风格一致。

### 13.5 永远不能进仓库的东西

以下东西已被 `.gitignore` 防住,但每次 `git add` 前还是要扫一眼:

| 类别 | 例子 |
| :--- | :--- |
| 密钥 / 签名 | `*.keystore`, `*.jks`, `*.pem`, `*.key`, `.env`, `.env.*` |
| 服务凭据 | AdMob secret, Firebase server key, 任何 token |
| 构建产物 | `*.apk`, `*.aab`, `*.ipa`, `Build/`, `Builds/` |
| Unity 缓存 | `Library/`, `Temp/`, `Obj/`, `Logs/`, `UserSettings/` |
| IDE 自动生成 | `*.csproj`, `*.sln`, `.idea/`, `.vs/` |
| 大二进制 | 超过 50 MB 的资源——用 Git LFS 或外部存储 |
| 个人记录 | `notes.md`, `todo私.md`(放本机其他地方) |
| Office 锁文件 | `~$*.docx`(Word 打开时生成) |

**特别提醒 `google-services.json`**:Android 的这个文件 Google 官方认为可以公开,但 `.gitignore` 已留好注释开关。**如果未来仓库设为 public,立刻反注释忽略它**。

### 13.6 commit 前的 5 个自检问题

每次 `git commit` 前快速过一遍:

1. 我改的所有文件都跟这个 commit 主题相关吗?(否 → 拆分)
2. 有没有不小心 stage 了密钥 / API token / 私人路径?(看 `git diff --staged`)
3. commit message 半年后我还能看懂吗?
4. 这个 commit 单独 rollback 会不会让代码进入"半坏"状态?
5. 我用的是个人身份吗?(`git config user.email` 应该是 `liudefu1993@gmail.com`)

### 13.7 push 与 force push

**push 前**:

* `git status` 工作区干净
* `git log --oneline -5` 确认最近几个 commit 真的想 push 出去
* 不要 push WIP commit(要么 stash,要么 amend)

**禁止**:

* 永远不要 `git push --force` 到 `main`
* 任何会改写已 push 历史的操作(`git rebase -i` 后 `--force-with-lease`)前,先确认本机分支没人 fetch 过

### 13.8 AI 工具帮你做 git 操作的边界

当你让 AI 工具(Claude Code / Cursor / Windsurf)代为操作 git:

**AI 可以自主做**:

* 起草 commit message
* `git add <specific files>`(指定文件,不要 `git add -A` / `git add .`)
* `git commit -m "..."`
* 显示 `git diff` 让你 review
* `git status`、`git log` 等只读查询

**AI 必须先问你**:

* 任何 `git push`(尤其是首次 push 到新分支)
* 任何 `git rebase` / `git reset --hard` / `git checkout -- .`
* 任何分支删除
* 涉及 `Packages/manifest.json`、依赖文件的 commit

**AI 永远不能自主做**:

* 改 git 全局配置(`git config --global`)
* 改 SSH key 配置
* 给 commit 加 `Co-Authored-By: AI` 一类标签(除非你显式说要)
* `gh pr merge` / `gh release create`
* 任何 `--no-verify` / `--no-gpg-sign` 跳过 hook 的标志

### 13.9 阶段性规范升级路线

| 阶段 | 新增规范 |
| :--- | :--- |
| 阶段 0-1(当前) | 上面 13.1-13.8 全部生效 |
| 阶段 2 | 启用 `feat:`/`fix:` 前缀;加 `feature/*` 分支策略 |
| 阶段 2 末 | 加 `.github/PULL_REQUEST_TEMPLATE.md`、Conventional Commits 校验 hook |
| 阶段 3 | 加 GitHub Actions:每个 push 跑 EditMode 测试;release 自动生成 changelog |
| 阶段 3 末 | 加 tag 规范 `v0.1.0-mvp` / SemVer / `CHANGELOG.md` 自动生成 |

---

## 附录 A：开始阶段 1 前的"AI 协作就绪"清单

* [ ] 选定主力 AI 工具（Cursor / Claude Code / Windsurf 二选一）
* [ ] 完整读过《项目规划 v2》和《架构纲要 v2.0》至少一遍
* [x] 在 GitHub 仓库准备好 `CONTEXT.md` 模板（2026-05-27 已完成）
* [x] 准备好 `docs/adr/` 目录（2026-05-27 已完成,ADR-001~006、ADR-008 已落地）
* [ ] 准备好 `docs/snapshots/` 目录（阶段 1 模块接口稳定后再建）
* [ ] 把本指南的"提示词模板"加入您常用的代码片段管理工具（如 Raycast Snippets、Alfred）
* [ ] 在主力 AI 工具的系统提示里设置项目级约束（强制使用约定的命名规范等）

---

## 附录 B：示例对话片段

### B.1 一个好的开场（按本指南）

> 我在做 Calm Tile Match —— 一款 Unity 6 + C# 的麻将连连看游戏。
>
> 本次任务：实现 Core 层的 `BoardLogic.IsBlocked(TilePosition pos)` 方法。
>
> 规格（来自架构纲要 4.1 节）：
> [粘贴 LevelData 结构]
>
> 算法要求：
> 当一张牌的左边和右边同时被其他牌覆盖时，视为被阻塞。
>
> 约束：
> - 命名空间 `FelixLiu.CalmTileMatch.Core`
> - 不引用 UnityEngine.UI
> - private 字段用 _camelCase
> - 必须可单元测试
>
> 请实现该方法，并给出 3 个 EditMode 测试用例。

### B.2 一个糟糕的开场（反例）

> 帮我写一个麻将游戏的判断牌是否能消除的代码

为什么糟糕：
* 没说项目背景
* 没说语言 / 引擎
* 没说命名规范
* 没说测试要求
* "能消除"概念模糊

---

## 附录 C：与现有文档的关系

| 文档 | 用途 | 何时打开 |
| :--- | :--- | :--- |
| 《项目规划 v2》 | 业务背景与阶段规划 | 任何决策要参考阶段定位时 |
| 《架构纲要 v2.0》 | 技术约束与接口契约 | 任何写代码、Review、修 Bug 时 |
| **《AI 协作开发指南》（本文档）** | 协作工作流与提示词模板 | 每次和 AI 对话之前 |

**三份文档的使用频率**：
* 架构纲要：每天
* AI 协作指南：每天
* 项目规划：每周

---

## 附录 D：本指南版本历史

| 版本 | 日期 | 主要内容 |
| :--- | :--- | :--- |
| v1.0 | 2026-05-26 | 初版：五大原则 + 上下文喂养策略 + 9 个提示词模板 + Review 清单 + 防止 AI 自由发挥的红线 + 10 类常见出错模式 + 阶段 1 实战开发顺序 + 跨次对话上下文管理（CONTEXT / snapshots / ADR） + 模型选型建议 + 5 类协作迷思 + 阶段性 Review 节点 + 就绪清单 + 示例对话片段 |
| v1.1 | 2026-05-26 | 新增 §13《Git 工作流与提交规范》：身份分离（个人/公司 SSH key）+ 分支策略 + 提交粒度与信息格式 + 永不入库清单 + commit 前 5 问 + push 红线 + AI 工具 git 操作边界 + 阶段性规范升级路线 |
| v1.2 | 2026-05-26 | 清理命名空间：`Heart.CalmTileMatch.*` → `FelixLiu.CalmTileMatch.*`（Heart 是前公司项目模板残留，现统一为个人占位命名 `FelixLiu`，最终工作室名待定，见架构纲要 §18 #11） |

---

**文档结束**

本指南随项目进展持续迭代。每月底回顾一次，把当月碰到的新出错模式、新提示词技巧补充到对应章节。

**最重要的一句话**：**AI 是您的工具，不是您的替代品**。架构思考、产品判断、Review 决策永远是您的工作。AI 只是让您写代码变快了——但写代码从来不是这个项目最难的事。
