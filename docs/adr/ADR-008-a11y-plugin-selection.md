> **适用范围已调整（2026-12-03）**：本决策的 Unity/海外技术选型不再约束当前微信首发；当前决定见 [ADR-009](ADR-009-wechat-first.md)。下文保留原决策及其当时状态，未来海外阶段需重新评估。

# ADR-008: a11y 插件选型 — 阶段 1-2 用 Unity 官方包,UAP 作为备选

**日期**: 2026-05-27
**状态**: Accepted
**关联文档**: `docs/架构纲要.md` §12(可访问性实施规范,尤其 §12.5 屏幕阅读器支持 / §12.6 FocusManager)、`docs/可访问性自检报告.md`、`docs/UI规格.md` §1.3.1(字号 ×2 reflow)、ADR-001(Unity 6 LTS)

---

## 背景

目标用户群为 50-75 岁中老年人,**a11y 不是"加分项"而是"基础硬要求"**:

* **WCAG 2.1 AA** 是 Google Play / App Store 在老年友好品类的隐性审核线,违反会被打"不推荐给易感人群"标记
* 目标用户中相当比例存在以下障碍:轻度白内障(色觉/对比度敏感)、老花眼(字号偏好 ×1.5 以上)、轻度手抖(触控误差)、轻度听力损失(依赖视觉反馈)、少数全盲用户(完全依赖 TalkBack/VoiceOver)
* 项目已在《可访问性自检报告》中通过 WCAG 2.1 AA 静态走查(A1/A3/A4/A5 完成后剩 1 条插件选型未决)
* §12.5 已明确"屏幕阅读器支持阶段 3+ 才完整实装,但结构上预留";§12.6 FocusManager 已锁定键盘/手柄焦点系统

**当前未决的问题**:Unity UGUI 默认**不内建**屏幕阅读器桥接(`Selectable` 只能给 EventSystem 用,无法发送 announce 到 TalkBack/VoiceOver)。需要选一个方案,使下列三件事成为可能:
1. 屏幕阅读器朗读 UI 元素的 a11y label / role / state
2. 屏幕阅读器接管时,自动遍历 Selectable(swipe right/left 滑过元素)
3. Live region announce(配对成功 / 卡死提示 / Hint 文案)

## 决策

**阶段 1-2 使用 `com.unity.accessibility`(Unity 官方包,Unity 6 LTS 起内建)**;**阶段 3 若发现关键缺口再切换至 UAP**(Unity Accessibility Plugin by MetalPop,Asset Store 付费)。

实施层:
* 屏幕阅读器封装抽象出 `IAccessibilityBridge` 接口(在 `FelixLiu.CalmTileMatch.Accessibility`),阶段 1-2 由 `UnityOfficialA11yBridge` 实现,**切换 UAP 时只换实现不动调用方**(详见 §架构影响)
* 牌块 / 按钮 / 卡片在 §12.6 FocusManager 基础上,叠加 `a11yLabel` / `a11yRole` / `a11yState` 三个 SerializeField(命名空间复用)
* Live region announce 走统一 `A11yAnnouncer.Announce(string text, Priority p)`,内部用插件 API,Reduced Motion 不影响

## 备选方案

**A. `com.unity.accessibility`(Unity 官方包)— 选定 ✅**
* 来源:Unity 官方 com.unity.accessibility(随 Unity 6 LTS 内建,Package Manager 一键启用)
* 平台:Android TalkBack ✅ / iOS VoiceOver ✅ / Windows Narrator ⚠️(experimental)
* 价格:免费
* 维护:Unity 官方,与 Unity LTS 同步更新
* 优点:
  - 零第三方依赖,无授权风险
  - 与 Unity UGUI / TextMeshPro / EventSystem 原生集成,无需自定义 shader
  - 文档在 Unity 官方手册,后续 AI 工具有充足训练数据
  - 不需要 import asset,初始化只需勾选 Package Manager
* 缺点:
  - 相对新,2023.1 引入,2024.1 才稳定,坑点尚未充分曝光
  - 社区样例少,遇到非标场景(如自定义 canvas 上的牌块阵列)需要自己摸索
  - 缺一些高级特性:无原生 "FocusZone" 概念,需自己实现(本项目已用 §12.6 FocusManager 解决)
  - Windows / WebGL 平台 a11y 支持仍 experimental,不影响 Android/iOS 主战场

**B. UAP (Unity Accessibility Plugin) by MetalPop**
* 来源:Asset Store 付费插件,约 $80 一次性
* 平台:Android TalkBack ✅ / iOS VoiceOver ✅ / Windows Narrator ✅
* 维护:第三方,作者 MetalPop Games,自 2018 年起维护,近 1 年更新频率约每 2-3 月一次
* 优点:
  - 6+ 年生产环境验证,坑点已充分曝光与修复
  - 文档详尽,有完整 demo scene
  - 支持自定义 Canvas / 自定义 navigation graph,适合棋盘类布局
  - Windows / WebGL 支持完整,跨平台一致
  - 含 "screen reader simulation in editor" 功能,可在 PC 上预览朗读
* 缺点:
  - $80 一次性付费(可接受,但有成本)
  - 第三方依赖,若插件停更需要迁移
  - 与 Unity 官方包功能高度重叠,长期看官方会取代
  - 需要给每个 UI 元素挂 `UAP_BaseElement` 子类,与本项目 §12.6 FocusManager 的 `FocusGroup` 体系有重复

**C. 自研(基于 AndroidJavaObject + iOS native plugin)**
* 实现方式:Android 端 hook AccessibilityService + iOS 端 UIAccessibility 协议,Unity 侧用 JNI / Native Plugin bridge
* 优点:完全可控,可针对牌块阵列做最优 announce 顺序
* 缺点:
  - **2-4 周开发时间**,远高于直接用现成插件
  - Android AccessibilityService 文档复杂,iOS UIAccessibility 需要 Swift/Obj-C 经验
  - 跨平台一致性需自己测试维护
  - 与本项目"3-4 个月 MVP 上架"时间表冲突
  - 漏边界场景的概率高(如:动态生成的 Tile 在中途出现时是否 announce / 焦点切换瞬间的 race condition)

## 理由

**为什么选 A 不选 B**:
1. **成本与维护考量**:本项目是个人独立开发,引入第三方付费插件意味着多一份风险(作者停更 / 与未来 Unity 不兼容);Unity 官方包随 LTS 升级,与项目生命周期对齐
2. **功能覆盖足够**:本项目 a11y 需求集中在"label + role + state + announce"四件套,官方包完全覆盖;UAP 的"自定义 navigation graph"等高级特性,§12.6 FocusManager 已用 `FocusGroup` 自行实现
3. **AI 工具友好**:官方包文档在 Unity Manual,后续 AI 协作(Cursor / Claude Code)有充足训练资料;UAP 的样例集中在作者自己的网站,AI 训练数据少
4. **可切换性**:`IAccessibilityBridge` 接口隔离,**若官方包在阶段 3 出现关键缺口,可在 1-2 天内切到 UAP**,不影响业务代码

**为什么不选 C**:自研需要 2-4 周,而项目阶段 1 MVP 整个周期 6 周,光做 a11y bridge 占 1/2 阶段时间,严重不划算;且自研无法保证跨平台一致性,踩坑风险高

**为什么阶段 1-2 不直接全力做屏幕阅读器**(与 §12.5 一致):
* 阶段 1-2 a11y 优先级为"键盘/手柄/字号/对比度 4 项 AA 合规",屏幕阅读器是阶段 3+ 推进
* 但**结构必须在阶段 1 就预留**:每个 Selectable 必须有 `a11yLabel` SerializeField,即使阶段 1-2 没有 announce,阶段 3 接 announce 时无需重写 Prefab

## 影响

**代码侧**:
* 新增命名空间 `FelixLiu.CalmTileMatch.Accessibility`,含 `IAccessibilityBridge` / `UnityOfficialA11yBridge` / `A11yAnnouncer` 三个类
* 每个 Selectable 子类(`Tile` / `MenuButton` / `IconButton`)**新增 3 个 SerializeField**:
  ```csharp
  [SerializeField] string  a11yLabel;          // "三萬,可点击,左侧第 3 张"
  [SerializeField] A11yRole a11yRole;          // Button / Tile / Toggle / ...
  [SerializeField] string  a11yStateKey;       // "free" / "selected" / "blocked.partial"(本地化)
  ```
* `FocusManager`(§12.6.7)在切换焦点时,自动调用 `a11yBridge.Announce` 朗读新焦点元素的 label

**包管理侧**:
* `Packages/manifest.json` 阶段 1 启动时加入 `"com.unity.accessibility": "1.0.0"`(具体版本看 Unity 6 LTS 当前推荐)
* **不在 Package 段引入 UAP**,避免无用依赖

**本地化侧**:
* `docs/本地化文案表.md` §14 a11y 段已锁定 11 条 key(此前 A4 补 2 条),阶段 1 实装时直接对照
* 新增 a11y state key 模板:`a11y.tile.state.{free,selected,blocked_partial,blocked_covered}` / `a11y.button.state.{idle,pressed,disabled}`(预留待 §14 扩展)

**测试侧**:
* `Tests/Accessibility/` 加 NUnit 测试集(由 Cursor 预写):
  - `A11yLabelNotEmpty.cs`:扫描所有 Selectable Prefab,确保 `a11yLabel` 非空
  - `A11yRoleSet.cs`:确保 `a11yRole` 不是默认 None
  - `AnnouncerNotSpamming.cs`:确保 `A11yAnnouncer` 在 300ms 内不重复 announce 同一文本(避免 TalkBack 卡顿)
* 阶段 3 加手工测试:
  - Android 真机开 TalkBack,完整玩通 L0001-L0014
  - iOS 真机开 VoiceOver,主流程通过
  - 朗读速度档(默认 / 1.5× / 2×)下文案不被截断

**风险与备份方案**:
* **风险 1**:Unity 官方包在阶段 3 发现关键缺口(如 Tile 阵列朗读顺序混乱)
  - 备份:1-2 天内切 UAP,只换 `UnityOfficialA11yBridge` 为 `UapA11yBridge` 实现
* **风险 2**:Unity 6 LTS 在某次补丁中破坏 a11y API
  - 备份:Unity LTS 升级前在 staging 分支跑 a11y 测试集,有问题则锁版本
* **风险 3**:Asset Store 上 UAP 在阶段 3 已停更或不兼容 Unity 6
  - 备份:即使停更,过往版本仍可用;真有断档考虑自研最小子集

**§5.5 任务关联**:
* 本 ADR 完成即关闭 §5.5 A 组最后一项(A2);A 组 5/5 全部闭环
* 后续 §5.5 B/C/D/E/F/G 组与 a11y 选型无直接耦合,可独立推进
