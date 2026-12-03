> 历史快照：归档于 2026-12-03，不作为当前实施指令。当前版本见 [原文档入口](../../../PROJECT_STATUS.md)。相对链接已按归档位置调整，Markdown 硬换行已规范化。

> **2026-12-01 首发节奏、收藏关联与首次引导**：当前主线为 main-5，按本轮授权调整前 30 关中的 13 关（减少早期牌面种类及部分牌量/层数），其余 987 关保持 main-4 内容，已有残局继续使用原布局。8 件庭院藏品增加灯阵替代达成路线，通关结算可直达收藏，再从收藏解锁/更换牌面。补齐灯阵、游园、收藏、牌面、灯会及周活动首次说明，确认/跳过后才记录，设置中可重看；H5 / Canvas、中英文同步。151 项全量回归通过，1000 关独立校验零重复/零节奏警告；隔离存档实测收藏换装与刷新保留、Canvas 小屏引导进入棋盘。真人难度/留存、微信开发者工具及真机验收仍待完成；未提交或推送。

> **2026-12-01 春节配色调整（覆盖此前紫色方案）**：按用户反馈，灯阵采用朱红页头与按钮、米金底色和暖木棋盘；点亮灯笼为鲜红纸面、金色骨架和适量暖光，未点亮为低饱和砖红。H5 / Canvas 与灯会主题绘制同步。34 项定向检查、2 项微信运行测试及本地构建通过；H5 已实操通关检查红灯，Canvas 已检查小屏配色。未 push，真实微信验收仍待完成。

> **2026-12-01 灯阵视觉与动效升级**：H5 / Canvas 统一「夜游灯庭」棋盘与选关视觉，新增 220 ms 旋转、灯火沿路传播、灯笼点亮和通关反馈；支持反向撤销及减少动画，表现不参与结算。原有里程碑、纪录与存档保留。146 项全量回归通过，微信本地构建通过，真实微信真机待验收；未 push。详见 [节日活动框架](../../节日活动框架.md)。

> **2026-12-01 灯阵永久成长补齐**：1 / 5 / 10 关道具里程碑与 20 关「巡灯人」永久纪念章，接入本地成就账本、批量领取和首页目标；显示最佳旋转纪录与明确提示次数。H5 / Canvas 同步，完整回归 143 项通过，最新共享界面补测 33 项通过；未 push，微信真机待验收。详见 [节日活动框架](../../节日活动框架.md)。

> **2026-11-30 当前决定覆盖下方历史规划**：首发为微信小游戏，单机本地存档，无业务服务器。现有 H5 为快速调试入口，新增共享 Canvas 界面与独立微信工程；不以 Unity / Google Play / Firebase 为首发依赖。当前 0.5.0 为工程候选，关卡 main-3 已扩至 1000 关（前 100 关冻结），AppID 尚未准备，未完成真实微信工具/真机/提审验收。实现、运行命令和发布门禁以 [wechat/README.md](../../../wechat/README.md) 为准。用户授权常规产品与开发取舍自主推进，禁止未授权 push；公司 Jackaroo/Unity 项目不在范围内。

> **2026-12-01 节日活动已落地**：新增可复用活动配置与结算框架，首期为春节「新春灯会」（任务收灯笼、四阶段点灯、道具奖励、永久纪念章、到期补发）；H5 / Canvas 共用规则，支持中英文和独立浏览器试玩。新增节日继续按配置、主题资源逐期扩展。设计、测试与接入边界见 [节日活动框架](../../节日活动框架.md)。未推送，真实微信验收仍待完成。

> **2026-12-01 独立游园玩法已落地**：新增「灯阵寻路」20 关，全年免费开放，旋转道路连接灯火，支持提示、撤销、逐关解锁和各关续玩；首页「游园小玩」进入，H5 `/?play=lantern` 直接试玩。新春灯会加入灯阵替代路线，单玩灯阵也可拿满活动奖励。全量回归 139 项通过，H5 / Canvas 已实际通关验证；未 push，微信真机待验收。详见 [节日活动框架](../../节日活动框架.md)。

# Calm Tile Match · 项目状态追踪

**最后更新**：2026-05-29（v28:**阶段 1 真正启动!首个 Android debug APK 已装到 Pixel 真机可玩** —— Unity 6.4 + IL2CPP/ARM64 + TMP + 30 关 + 自动续关 + 关卡导航 + 4 色按花色区分,全链路打通)
**更新人**：Felix
**当前阶段**：**阶段 1：内部可玩 MVP 进行中**（Unity 工程骨架就绪、首个 APK 已交付、亲友可装可玩;P1 视觉/交互打磨与 free-tile 判定为下一站,见 §5.6）
**本地项目路径**：`/Users/liudefu/workspace_plaud/Calm_Tile_Match/`
**GitHub 仓库建议名**：`calm-tile-match`（用连字符,符合 Git 仓库命名惯例）

> **本文档的用途**：这是项目的"实时状态快照"，**每次切换 AI 工具或新开会话时，第一件事就是喂这份文档**。它告诉新的 AI 工具：项目当前在做什么、做到哪里、下一步该干嘛。

---

## 1. 一句话快照

阶段 0 的文档与 Web Demo 已基本完成:核心规格、可玩 Demo(含 Weekly Garden)、视觉设计指南、AI 入口 `CONTEXT.md` 与 ADR 决策文件已就绪;GitHub 仓库也已创建并推送首批内容。当前剩余阻塞主要是外部账号(Play/Firebase/AdMob)、Unity/Rider 工具链与竞品试玩笔记,尚未开始 Unity C# 项目代码。

**核心策略已确认(2026-05-26 v3)**:
- App 内永远不出现"AI"字眼,改为隐形体验式呈现
- AI 玩法 4 阶段路线图锁定:阶段 1 已实装 3 个 → 阶段 2 加 Weekly Garden + Adaptive Ambient → 阶段 3 加 Monthly Compass + Personal Daily Challenge + Style Insights → 阶段 4 加 Yearly Story + 端侧 LLM + Gift Mode
- 永不做清单:AI 语音陪伴 / 自由对话 / 自定义图像主题 / 云端 LLM 对全员开放

Web Demo 路径:`design/prototypes/Demo.html`(浏览器打开即可玩,14 关 + 4 个 AI 玩法 + Mind Stats + Weekly Garden + 设置)。

---

## 2. 当前阶段

**阶段 0：准备工作（0.5-1 周）**

### 阶段 0 目标
* 全部账号注册完成
* Unity / Rider / Firebase 账号就位
* GitHub 仓库 `calm-tile-match` 创建并初始化
* 至少玩 10 小时 Vita Mahjong 做竞品笔记
* UI 原型和规格定稿（可作为 AI 写 Unity UI 代码的依据）

### 阶段 0 完成判定
* [ ] Google Play 开发者账号已注册（$25，审核 1-2 周）
* [ ] Firebase 项目已创建（包名 `com.felixliu.calmtilematch`）
* [ ] AdMob 账号已开通
* [x] GitHub 仓库已创建并完成首批提交（当前实际仓库：`FelixLiuAI/Calm_Tile_Match`；README / `.gitignore` 已入库，LICENSE 待定）
* [ ] Unity Hub + Unity 6 LTS 已安装
* [ ] JetBrains Rider 已安装
* [ ] Vita Mahjong 累计游玩 ≥ 10 小时，竞品笔记已写
* [x] 项目规划文档 v2 已完成
* [x] 架构纲要 v2.0 详细版已完成
* [x] AI 协作开发指南 v1.0 已完成
* [x] UI 规格文档与 HTML 原型已完成
* [x] 可玩 Web Demo 已交付(验证 AI 玩法 + 14 关 + 全部 UI + Weekly Garden)
* [x] 视觉设计生成指南已交付(给图像 AI 模型用)
* [x] AI 玩法 4 阶段路线图已锁定
* [x] `PROJECT_STATUS.md` 已上传到 GitHub 仓库

---

## 3. 已完成清单（按时间倒序）

### 2026-05-28(v23 更新)
* ✅ **同步仓库真实状态**:
  - GitHub 个人仓库已上线:`https://github.com/FelixLiuAI/Calm_Tile_Match`
  - 本地 SSH 身份分离已完成;本仓库 remote 指向个人 alias `github-personal`
  - 首批内容已推送,`README.md` / `PROJECT_STATUS.md` / `HANDOFF.md` / `docs/` / `design/` 均已在远端
* ✅ **新增 `docs/外部准备执行清单.md`**:
  - 把 Google Play / Firebase / AdMob / Unity / Rider / Vita Mahjong 竞品试玩整理成一张阶段 0 执行清单
  - 明确哪些能由 AI 继续推进,哪些必须用户手动点平台后台完成
* ✅ **完成 §5.5 E1/E2 — 埋点契约收口**:
  - 新增 `docs/埋点事件清单.md`:统一阶段 1-2 Firebase Analytics 事件、Onboarding 事件、AI 玩法事件、异常事件、阶段 2 商业化事件、User Properties 与 KPI
  - 整合来源:`docs/项目规划_v2.md` / `docs/Onboarding设计.md` / `docs/异常状态UI规格.md` / `docs/架构纲要.md`
* 📝 **当前真正未完成的阶段 0 阻塞**:Google Play 开发者账号 / Firebase 项目 / AdMob / Unity Hub + Unity 6 LTS / Rider / Vita Mahjong 竞品笔记
* 📝 **下一步建议**:在未安装 Unity 的窗口期,优先推进 §5.5 中不依赖 Unity 的工作,特别是 B 关卡设计、C AI 文案库、F 上架素材与外部账号注册。

### 2026-05-28(v24 更新)
* ✅ **完成 C2 — 每日鼓励文案库**:
  - 新增 `docs/AI玩法_鼓励文案库.md`:补齐 8 类模板族与 32 条 EN/ZH 文案
  - 覆盖 `first_time / morning / streak / returning / slow_pace / weekend / evening / default`
* ✅ **完成 F1/F2/F3/F6 — ASO 素材文案首版**:
  - 新增 `docs/上架素材_ASO.md`:包含 EN/ZH 关键词候选、短描述、长描述、6 张截图脚本与 Feature Graphic prompt
  - `F4/F5` 法务文档仍待单独补
* ✅ **完成 G1/G2/G3 — 测试矩阵首版**:
  - 新增 `docs/测试矩阵.md`:包含设备矩阵、亲友测试脚本、Closed Testing 30 项自检
* ✅ **新增竞品试玩工具文档**:
  - 新增 `docs/竞品分析模板.md`:给 Vita Mahjong 与其他竞品的结构化记录模板
* 📝 **下一步建议**:外部账号注册仍是主阻塞;文档侧剩余最值得做的是 `F4/F5` 法务文档与 `B2/B3/B4` 关卡 schema/JSON 样板。

### 2026-05-29(v28 更新)— 阶段 1 启动 / 首个 Android APK 落地
* ✅ **Unity 6.4 (6000.4.8f1) Silicon 工具链全装好**(本次会话内一站式):
  - Homebrew `brew install --cask unity-hub` 装 Hub
  - Hub GUI 用 Google Sign-In 登录 + 激活 Personal License(永久免费)
  - Hub CLI 装 Android Build Support + OpenJDK + Android SDK & NDK Tools(因 license prompt 阻塞最终走 GUI Add modules)
* ✅ **Unity 项目骨架已由前一模型搭好,本次接手 + 修关键 bug + 出 APK**:
  - 4 scene(00_Boot/01_Menu/02_Game/03_Stats)+ 7 asmdef + AppSettings.asset + uGUI 接入,git commit `b6d5402`(前一模型)
  - 本次修 5 个真 bug 让 demo 真正能跑:
    1. `LevelDefinition` 字段 PascalCase vs JSON camelCase → tiles 反序列化为空 → 全部字段改 camelCase public + JSON 直接对齐(Data asmdef `noEngineReferences: true` 不能用 SerializeField)
    2. `02_Game.unity` GameSceneController.boardRoot 未绑定 → tile 一张画不出 → 把占位 `BoardHint` 改名 `BoardRoot` + scene YAML 直接 patch fileID 引用
    3. 6 个按钮 m_OnClick 全是空 m_Calls → 点了无反应 → scene YAML 逐个 patch 加 PersistentCall(MenuSceneController/GameSceneController/StatsSceneController 对应方法)
    4. Mono backend 不支持 Android ARM64 → 现代手机 INSTALL_FAILED_NO_MATCHING_ABIS → 切 IL2CPP/ARM64
    5. TMP_Settings 在新工程未初始化 → 直接抛 NullReferenceException → 写 `ImportTmpEssentials.cs` 自动 import TMP Essential Resources unitypackage
* ✅ **批量自检 + 自动构建管线就位**:
  - `Assets/_Project/Editor/BatchValidate.cs`:4 scene 加载 + 6 按钮 OnClick 反射检查 + 30 个 level JSON 反序列化与偶数对 check,41/41 通过
  - `Assets/_Project/Editor/BuildAndroid.cs`:batch mode IL2CPP/ARM64 一键构建,首次 ~3 分钟,增量 ~30 秒
  - `Assets/_Project/Editor/ImportTmpEssentials.cs`:首次构建前自动 import TMP unitypackage
  - 跑法:`Unity -batchmode -nographics -projectPath . -executeMethod FelixLiu.CalmTileMatch.Editor.{Method}.Run -logFile /tmp/x.log -quit`
* ✅ **30 关全程序化生成**(`tools/gen_levels.py`):
  - 按 `docs/关卡设计_MVP30关.md` B1 蓝图 + 13 种 LayoutType 模板,产出 L0001-L0030
  - 模板对得上的 3 关(Line/Lotus/Garden)直接复用坐标,其余 27 关 fallback 程序化矩形/堆叠
  - tile.type 用 ASCII 麻将记号(`1m`/`5s`/`3p`/`E`/`DR` 等纯 BMP)而非 Unicode 麻将字符(详见 v28 末"已知坑")
* ✅ **30 关导航 + 自动续关 + 关卡进度持久化**:
  - 新增 `Services/LevelCatalog.cs`(扫 Resources/Levels)+ `Services/LevelProgress.cs`(PlayerPrefs)
  - GameSceneController:从 PlayerPrefs 读关卡 + 通关 1.8s 自动续到下一关 + Update 监听键盘 ← → R Esc
  - 标题栏 "Quiet Start (5/30)" 显示全局位置
* ✅ **视觉打磨第一轮(收口)**:
  - 4 色按花色区分:红 #B24C46 (m 万) / 绿 #4C7A54 (s 条) / 蓝 #4C6EA8 (p 筒) / 铜 #7B5B31 (风+龙)
  - 字号根据 cellSize 自适应 0.55×
  - BoardRoot 520×110 → 700×500 把牌从一小坨扩到铺满游戏区
* ✅ **APK 实测装到 OPPO PLB110 (arm64-v8a)**:`adb install -r build/calm-tile-match-debug.apk` 成功,完整 30 关可玩链路验证通过
* ⚠️ **已知坑(给下一个模型)**:
  - **Unity 必须关闭才能跑 batch mode**(project lock 互斥)
  - **TMP 在 Unity 6 ugui 包对 SMP 字符(U+10000+)有 bug**:`TMP_FontAssetUtilities.GetCodePoint(uint[])` 内部 `(char)cast` 截断 16-bit,导致麻将字符 U+1F000 被当 U+F000 lookup → 永远 missing。string 重载也无效。已 pivot 用 ASCII 记号,真要做麻将贴图建议走 sprite atlas
  - **Mono backend Unity 6 Android 只支持 ARMv7**:现代手机仅 arm64-v8a,必须 IL2CPP
  - **Scene YAML 直接编辑可行但需小心 fileID 唯一性**;改 m_OnClick 时用 m_TargetGraphic 作为唯一锚点
* 📝 **下一步**:见 §5.6 P1/P2 打磨清单(下一个模型从这开始读)

### 2026-05-28(v27 更新)
* ✅ **B1 状态正式打勾**(`docs/关卡设计_MVP30关.md` + §5.5 B1 checkbox 同步):
  - B1 文档其实在 d57c093 commit(19:18)已经交付,只是当时 §3 changelog 与 §5.5 checkbox 漏改;v26 commit(dfe236f)又补充了 13 种 LayoutType 模板与可视化预览器,把 B1 的"选模板 → 改坐标 → 套 tile.type"闭环
  - 现状盘点:30 关全部 10 字段填齐(LevelId/Name/ShapeWord/TileCount/Layers/Difficulty/PathLen/SweetSpot/AdaptiveBand/Notes)+ 难度三档 + SweetSpotScore 映射 + 分段曲线说明 + Demo14 关映射 + 实装约束 6 条
  - **意义**:阶段 1 启动时 Unity 求解器与关卡编辑器可直接按表喂数据;§5.5 B 组已全部完成(B1/B2/B3/B4 ✅)
* 📝 **Unity 安装启动**:本会话同步启动 `brew install --cask unity-hub` + Hub GUI 登录(Google Sign-In)+ Personal License 激活(2026-05-28),Unity 6.4 (6000.4.8f1) Silicon Editor 正在 Hub 内下载;Android Build Support 模块待 Editor 完成后用 `unityhub` CLI 补装
* 📝 **§5.5 当前真实剩余清单**:C1(SweetSpotScore 权重表差异化)/ C3(Hint 文案占位符表)/ D1-D6(图像 AI 跑的位图资产);A/B/E/F/G 五组已全部 ✅
* 📝 **下一步建议**:Unity 装完后按架构纲要 §2 创建 Unity 项目骨架,跑通"阶段 0 → 阶段 1 切换检查清单"5 项

### 2026-05-28(v26 更新)
* ✅ **新增 UI 功能图标集 v1**(`design/icons/ui/`):
  - 12 个 SVG 单色矢量图标:`hint` / `undo` / `shuffle` / `pause` / `play` / `settings` / `sound-on` / `sound-off` / `theme` / `back` / `close` / `stats`
  - 统一规格:24×24 viewBox、stroke-width 1.5、圆角线性风格、`stroke="currentColor"` 由消费方控制颜色
  - 配套 `index.html` 预览页(Light/Dark 双主题 + 5 种状态色 jade/amber/rust/sage/disabled 对照)
  - 配套 `README.md` 含 Unity Vector Graphics 集成步骤、Token 绑定建议、10 项后续可扩展图标清单
  - **意义**:阶段 1 启动 Unity UI 实装时,游戏页底部工具栏(hint/undo/shuffle)、暂停面板、设置页、各子页返回按钮、Mind Stats 入口可直接消费,无需再问图标从哪来
* ✅ **新增 13 种 LayoutType 标准坐标模板**(`design/levels/layouts/`):
  - 与架构纲要 §4.4.1 LayoutType 枚举完全对齐:`Line` / `DoubleRow` / `Stairs` / `Diamond` / `Heart` / `Pyramid` / `Cross` / `Lotus` / `Star` / `Dragon` / `Mountain` / `Forest` / `Garden`(多层综合)
  - 每个 JSON 含 layoutType / displayName / description / tileCount / layers / boundingBox / suggestedDifficulty / suggestedAdaptiveBand / suggestedSecondsRange / tiles(仅 x/y/z,type 留给具体关卡填)/ exampleLevels / notes
  - 同构标注:Line ↔ L0001 / Lotus ↔ L0010 / Garden ↔ L0030,3 关示例直接验证模板可用性
  - 配套 `README.md` 含 B1 关卡蓝图开发 6 步法、升级路径(Easy→Standard→Mindful)、设计避坑清单
* ✅ **新增关卡布局可视化预览器**(`design/levels/preview.html`):
  - 自包含 HTML(双击即开,无 CORS 问题)
  - 渲染 13 种 LayoutType + 3 个示例关卡(L0001/L0010/L0030)的 SVG 俯视图
  - 支持 Light/Dark 主题切换、坐标显示开关、多层阴影开关(z>0 牌带阴影层级感)
  - **意义**:B1 启动后,做 27 关蓝图时"选模板 → 改坐标 → 套 tile.type"流程闭环;之后任何新关卡 JSON 只要包含 `tiles: [{x,y,z}]` 字段都可被同一渲染器可视化,降低布关检查成本
* 📝 **不计入 §5.5 D(视觉资产)**:D1-D6 是图像 AI 跑的位图资产(启动屏背景、空状态插画等),本次是矢量代码资产,两者互补不重叠
* 📝 **下一步建议**:外部账号注册仍是主阻塞;文档侧剩余最有价值的是 §5.5 C1(SweetSpotScore 完整权重表)/ C3(Hint 推理理由生成规则),约 2-3 小时可收口

### 2026-05-28(v25 更新)
* ✅ **完成 F4/F5 — 法务文档草案**:
  - 新增 `docs/legal/隐私政策.md`
  - 新增 `docs/legal/使用条款.md`
  - 已覆盖 Firebase / AdMob / GPGS / 本地存档 等项目当前已知数据处理边界
* ✅ **完成 B2/B3/B4 — 关卡数据落地准备**:
  - `docs/架构纲要.md` §4.4 补齐 `LevelData` 扩展字段、`LayoutType`、JSON 互通格式、求解器规则、死局检测与编辑器验证清单
  - 新增 `design/levels/level_template.json`
  - 新增 `design/levels/L0001.json` / `L0010.json` / `L0030.json`
* 📝 **下一步建议**:当前真正的主阻塞已经集中到外部账号与 Unity/Rider 安装;文档侧剩余工作更多是细化而非缺口。

### 2026-05-27(v22 更新)
* ✅ **A2 完成 — a11y 插件选型 ADR-008 闭环**:
  - 新增 `docs/adr/ADR-008-a11y-plugin-selection.md`:阶段 1-2 使用 Unity 官方 `com.unity.accessibility`,UAP 作为阶段 3 备选;不自研原生 TalkBack / VoiceOver bridge
  - 架构纲要 §12 新增 §12.7:记录 `IAccessibilityBridge` / `UnityOfficialA11yBridge` / `A11yAnnouncer` 三件套,以及 Tile/Button/Toggle/LevelCard 的 `a11yLabel` / `a11yRole` / `a11yStateKey` 预留字段
  - §5.5 A2 打勾;A 组文档收尾 **5/5 完成**(A1/A2/A3/A4/A5 全部闭环)
* 📝 **下一步建议**:继续推进 §5.5 B 关卡设计、C AI 玩法算法深化、E Firebase 埋点清单;外部准备仍是 Google Play / Firebase / AdMob / Unity/Rider / 竞品试玩。

### 2026-05-27(v21 更新)
* ✅ **Cursor 文档落地整理完成**:
  - 新增根目录 `CONTEXT.md`:作为以后所有 AI / agent 的入口,包含项目一句话、当前阶段、关键约束、阅读顺序、ADR 指针、下一步建议与 agent 工作方式
  - 新建 `docs/adr/` 并补齐 6 个已确认决策实体:`ADR-001-unity-6-lts.md` / `ADR-002-local-ai-no-cloud-llm-mvp.md` / `ADR-003-firebase-gpgs-no-custom-backend.md` / `ADR-004-savedata-no-encryption-mvp.md` / `ADR-005-health-feel-not-medical-claims.md` / `ADR-006-unity-over-godot-cocos-native.md`
  - 更新本文档 §7 / §8 / §9:ADR 指针改为真实文件路径;新会话阅读顺序改为 `CONTEXT.md` → `PROJECT_STATUS.md` → `README.md` / `HANDOFF.md`;文档清单新增 `CONTEXT.md` 和 ADR 目录
  - 修正文档过时点:Token 索引中的 Unity 路径统一为 `Assets/_Project/Scripts/UI/Tokens/DesignTokens.cs`;可访问性自检报告升级为 v1.2,把 A1/A3/A4/A5 已完成项标为已修复,仅保留 a11y 插件选型为未完成
* 📝 **下一步给其他 AI/agent 的入口已明确**:先读 `CONTEXT.md`,再读 `PROJECT_STATUS.md`,之后按任务进入架构/UI/本地化/ADR 等细文档。

### 2026-05-27(v20 更新)
* ✅ **B 任务完成 — 棋盘 safe-area + 被压牌灰度规范**(UI规格 v1.2 → v1.3 + 设计Token索引 v1.3 → v1.4 + Demo.html):
  - **触发**:用户实测 Demo L0014 Bamboo Forest 截图发现两个真问题——(1) 棋盘容器圆角直接贴住最外圈 Tile,右上角"東/筒"对、左下角"一萬/筒"对边角遮挡;(2) Dark 主题下被压牌单一 opacity 0.5 几乎不可读
  - **UI规格 §3.4 新增"棋盘 Safe Area 与布局约束"段**:固定 8 项数值(顶 16+safe / 底 24+safe / 左右 16+safe / tile-gutter ≥12dp / topbar 56dp / bottombar 96dp / 棋盘最大宽高公式 ×2);Reflow 联动规则(字号 ×2 时 topbar 80dp / bottombar 120dp / 棋盘自适应缩 / Tile 短边 ≥36dp 否则 LayoutType 降级 / 禁止横向滚动);横屏适配(左右 48dp,不推沉浸,保留状态栏);Z-Layer 约定(背景/棋盘/Tile 效果/Hint 气泡 4 档,引用 `layer.*` token)
  - **UI规格 §2.7 Tile 加 §2.7.1 多档被遮挡规范**:把原单行"透明度 50%"扩成 3 档(free / blocked-partial / blocked-covered)+ Light/Dark 双主题 opacity 数值表(Light 1.00/0.55/0.35 / Dark 1.00/0.65/0.50)+ Unity TileView 实装契约伪代码 + 3 项禁止(filter grayscale / Dark < 0.50 / Reduced Motion 渐变)
  - **设计Token索引 §4.3 间距 token 段**新增"棋盘专用 space"6 项:`space.board.safe.top/bottom/x` / `space.board.tile-gutter` / `space.board.topbar-height` / `space.board.bottombar-height`
  - **设计Token索引 §4.8 不透明度段**新增"Tile 被遮挡专用 opacity"5 项:`opacity.tile.free` / `opacity.tile.blocked-{partial,covered}.{light,dark}`,加"Dark 抬高 0.10-0.15"理由说明
  - **Demo.html 同步修补**:`.board-wrap` padding 16/8 → 16/16/24/16 + `max(env(safe-area-inset-*))`;JS `layoutBoard()` inner gutter 常量 8 → 12(`GUTTER` = `space.board.tile-gutter`);`.tile.blocked` 单档 0.35 → 双档 partial 0.55 / covered 0.35 + Dark 模式各加 0.10-0.15
* 📝 **§5.5 加 B 任务条目**(原 A 组 P2 收尾,此为 Demo 实战自检发现的额外 P2 — 非原计划内,但同等紧迫);整体进度仍 4/5 A 组(A2 待),外加 B 任务完成
* 🎯 **意义**:Demo 自检在零成本下捕获两条真规格漏洞,**比照本压测出问题更早**;Unity 实装时 GameScene 棋盘容器、TileView 组件可直接照规格写,无需再问;实测验证了"做 demo 再写规格"比"先写规格再做 demo"暴露问题更早

### 2026-05-27(v19 更新)
* ✅ **A3 完成 — FocusManager 完整锁定**(架构纲要 §12.6 新增 ~200 行 / 9 个子章节,版本号 v2.2 → v2.3):
  - **§12.6.1 G1-G5 五项设计目标**:Tab 顺序可预测 / D-pad 方向就近跳转 / Modal 焦点陷阱 / 弹窗关闭后焦点回到触发源 / 焦点环对比度 ≥3:1
  - **§12.6.2 FocusSource 枚举**(Mouse/Touch/Keyboard/Gamepad/ScreenReader)+ **核心铁律**:Focus Ring **仅在 Keyboard/Gamepad 来源时显示**(鼠标 hover 不显示焦点环,避免视觉噪音)
  - **§12.6.3 Tab 顺序契约**:`FocusGroup` MonoBehaviour(order/wrap/initialFocus)+ 全部 8 屏 Tab 顺序定义(主菜单 / 游戏页 / Mind Stats / 暂停 / 设置 / 胜利 / 失败 / Hint);**board 内 Tile 特殊规则**——D-pad 用几何最近点跳转,Tab 用 Z 字遍历
  - **§12.6.4 Modal 焦点陷阱**:`FocusTrap` 类 + 5 条规则(进入 push 当前焦点入栈 / Tab wrap / Esc + B 键 + 系统 back 键统一关闭 / 默认禁止点击遮罩关闭 / 嵌套陷阱用栈管理)
  - **§12.6.5 焦点恢复**:`RememberFocus`(场景内组件级) / `RestoreOrInitial`(场景切换级)+ 清理策略(被销毁的 Selectable 自动从栈剔除)
  - **§12.6.6 Focus Ring 视觉契约**:**引用 Token Index §4.11 `outline.focus.*`**(琥珀色 not 翡翠绿,避开"牌选中"色冲突)+ 80ms ease-out 淡入 + 双主题 ≥3:1 对比度
  - **§12.6.7 Unity 实现骨架**:`FocusManager` 单例(命名空间 `FelixLiu.CalmTileMatch.UI`)+ `FocusRingRenderer`(Canvas 顶层 overlay,跟随当前 Selectable 的 RectTransform)+ 可选 `FocusableEx`(扩展 Selectable 加焦点事件钩子)
  - **§12.6.8 5 条反模式**:不直接调用 `Selectable.Select()` 绕过 FocusManager / 不用 `EventSystem.firstSelectedGameObject` 写死初始焦点 / 不让 Mouse 触发 Focus Ring / 不在 FocusTrap 内放外部跳转链接 / 不忽略输入设备切换时的 source 更新
  - **§12.6.9 F01-F10 验证测试矩阵**:键盘 Tab 全屏导航 / D-pad 方向跳转 / Modal 陷阱 wrap / Esc 关闭 + 焦点恢复 / 嵌套 Modal / Mouse → Keyboard 切换隐藏/显示焦点环 / 屏幕阅读器 announce 顺序 / 焦点环对比度 / Reduced Motion 下淡入禁用 / 输入设备热插拔
  - **设计Token索引 §六待定追踪 #8 闭环**;outline.focus.* token 终于有了正式消费者(此前 A5 完成后还是悬空 token)
* 📝 **§5.5 A3 打勾**,**A 组进度 4/5**(A1/A3/A4/A5 ✅,仅余 A2 ADR-008 a11y 插件选型);Token 索引待定追踪 5 → 4 项(剩 #2 tile / #3 字号 / #5 layer / #6 主题包)
* 🎯 **意义**:阶段 1 启动时 Unity UI 工程师拿 §12.6 即可实装 FocusManager,无需再设计;键盘/手柄无障碍体系闭环;为阶段 1 末尾电视端 / 蓝牙键盘适配场景留好骨架

### 2026-05-27(v18 更新)
* ✅ **A5 完成 — Dark 主题 5 处色值 lock-down**(UI规格 §1.2 v1.2 + 设计Token索引 §4.1/§4.9 v1.2):
  - **锁定 5 处原 ⚠️ 估算值**:`text.disabled.dark` #5A6259(WCAG 豁免,2.41:1)、`accent.secondary.dark` #C9A87E、`error.dark` #D89376(作为正文 6.05:1 ✅)、`border.subtle.dark` #3A4439(原 `divider.dark` 改名,语义更清晰)、`shadow.dark.*` 三级(sm/md/lg)
  - **新增 `color.bg.elevated`**:Dark #353F33 / Light #FFFFFF(同 card,靠阴影区分);解决 Dark 模式阴影在深色背景上失效、卡片之上的卡片无法区分层级的问题(Material Design elevation tinting 思路)
  - **UI规格 §1.2.1 新增色阶层级图**:bg.primary → bg.surface → bg.card → bg.elevated 的亮度递进可视化
  - **UI规格 §1.2.2 新增状态色映射表**:Light/Dark 双主题下 Primary 按钮 / Toggle / Slider / Tile / Modal 蒙层的完整色组合,**确认无需独立 `accent.disabled.dark` token**(由 `text.disabled` + `bg.card` 组合即可)
  - **设计Token索引 §4.9 阴影正式收录**:补充"Dark 补偿规则"——dark 阴影不透明度 4-5× Light 仍不足以分层,必须配 bg.elevated 色阶
  - **§六待定追踪 #1/#4/#7 闭环**;剩余 #2(tile token)/ #3(字号档数)/ #5(layer Z-order)/ #6(主题包扩展)/ #8(FocusManager A3)共 5 项
* 📝 **§5.5 A5 打勾**,**A 组进度 3/5**(A1/A4/A5 ✅,A2/A3 待);UI/Token 域文档闭环
* 🎯 **意义**:阶段 1 启动时 Unity ThemeManager 实装无需再问任何色值;Dark 主题视觉一致性达"完整规格"级别(从原本"6 个值估算 + 5 个待定"提升到"全部 17 个值正式锁定")

### 2026-05-27(v17 更新)
* ✅ **A4 完成 — Hint 气泡可手动关闭(WCAG 2.2.1 Timing Adjustable 修复)**:**UI规格 §3.4.1《HintBubble 组件规格》v1.1 新增**——视觉规格(token 全引用)+ **3 方式关闭铁律**(× 按钮主要 / 整段可点辅助 / 5s 自动兜底,先到先得) + 4 项禁止项(`pointer-events: none` 旧实现已修;关闭时间 < 3s 或 > 8s 禁止;不允许多气泡)+ ARIA 契约(`role=status` / `aria-live=polite` / 不抢焦点 / Esc 关) + 状态机图 + Unity 实装契约(DOTween / Coroutine + `WaitForSecondsRealtime` / Reduced Motion 降级) + 本地化 key 2 条
* ✅ **Demo.html 同步实装 v1.1**:`.hint-bubble` 取消 `pointer-events: none`;加 `.hint-bubble__close` × 按钮(32×32 触控区 + focus-visible 高对比环);气泡整段 `cursor: pointer` 任意处可关;5s 自动定时器(原 4s);`is-leaving` 出场动画 180ms;`role=status` + `aria-live=polite`;手动关闭立刻清定时器
* ✅ **本地化文案表 v1.1**:§十四 新增 `a11y.hint_bubble.dismiss` + `a11y.hint_bubble.role`(EN+ZH),总条数 187 → 189
* 📝 **§5.5 A4 打勾**,A 组进度 2/5(A1 + A4 done;A2/A3/A5 待)

### 2026-05-27(v16 更新)
* ✅ **A1 完成 — UI规格 §1.3.1《字号 ×2 Reflow 规则》v1.1**:把 WCAG 1.4.4 + 1.4.10 落到强制契约——**8 条总原则**(无横向滚动 / 无截断 / 无重叠 / 按钮高度自适应 / 多行顺势换行 / 数字单位不分割 / 触控目标不缩水 / 棋盘独立缩放);**验收测试矩阵 5 用例**(系统 100%-200% × 应用 Normal/XLarge × 横竖屏 / 3 机型);**3 屏关键 reflow 示意**(主菜单 / 游戏页 / Mind Stats,均给出基准 vs ×2 双图对比);**Unity 实现契约**(TMP_Text / LayoutElement / VerticalLayoutGroup / ContentSizeFitter / Canvas Scaler 关键设置 + 4 项禁用反模式);**三层字号叠加模型**(设计字号 × 应用档 × 系统字号,极端组合 60sp 正文)
* 📝 **§5.5 A1 打勾**,搬迁到本节;UI 规格主版本号 v1.0 → v1.1

### 2026-05-27(v15 更新)
* ✅ **新增 §5.5《Unity 安装前可并行推进的工作》**:把"账号审核 + Unity 装机"等待期可并行推进的 7 组工作上墙——A 文档收尾 WCAG 5 项 P2(~3h)/ B 30 关 MVP 蓝图(~1-2d)/ C AI 玩法算法深化(~0.5-1d)/ D 视觉资产 6 张(~0.5d)/ E Firebase 埋点全清单(~2-3h)/ F Play Store 上架素材(~0.5-1d)/ G 测试设计(~0.5d);总量 3-5 个工作日,与 1-2 周账号审核期完全并行
* 📝 **解决"换模型/换 AI 工具后丢失下一步上下文"问题**:任何模型/工具下次接手时,直接读 §5.5 找未打勾项继续即可,无需再问"现在能做什么";每完成一项打勾后搬到 §3
* 📝 **同步交叉引用**:§5 P0 视觉素材项指向 §5.5 D 详细分项

### 2026-05-27(v14 更新)
* ✅ **设计 Token 索引 v1.1**:基于 WCAG 实算结果落地修复——**§4.1.1 新增"文字-背景搭配规则"表 + 两条铁律**(白色文字禁止配 accent.primary/secondary 色面;text.disabled 禁止做正文);**§4.2 新增 `font.line-height.*` 三档**(tight 1.2 / normal 1.5 / relaxed 1.7);**§4.11 新增 `outline.focus.*` + `outline.selected.*` token**(focus 用 amber 与"牌选中"jade 分离)
* ✅ **可访问性自检 v1.1 校正版**:用 Token 索引 v1.1 真实色值**重算所有对比度**;**撤销 v1.0 虚构的 P0 #2**(text.tertiary 在实际索引中不存在);文档 §八 修复项表更新为"已修复 / 待补"状态;关键发现——Primary 按钮采用"jade 底 + 深字"4.04:1 通过大文本 3:1 阈值(按钮字号 20sp ≥ 18pt),不需要改 brand color
* 📝 **剩余 5 项 P2 转明确待办**:字号 ×2 reflow 规则、a11y 插件选型、FocusManager 设计、Hint 气泡可关、dark 主题 5 处色值 lock-down,全部记入 [[设计Token索引]] §六待定追踪
* 🎯 **意义**:UI 文档批次 + WCAG 修复闭环完成,brand 色保持不动的前提下达到 AA 合规,阶段 1 启动时 Unity 实装可直接按 token 落地

### 2026-05-27(v13 更新)
* ✅ **可访问性 WCAG 2.1 AA 自检报告 v1.0 交付**(`docs/可访问性自检报告.md`):对照 1.4.3 / 1.4.10 / 1.4.11 / 1.4.13 / 2.1.1 / 2.3.3 / 2.4.3 / 2.4.7 / 2.5.5 / 3.3.1 / 4.1.2 / 4.1.3 等条款逐项审查;Light + Dark 主题对全部 token 组合做了对比度实算
* 🔴 **发现 2 项 P0 失败必须改文档**:(1) `accent.forest-jade` 上白字对比度 ≈ 2.95:1(< 4.5)——需要把 jade 加深到 `#5D7E63` 或文字改深色;(2) `text.tertiary` 对比度 ≈ 3.1:1 不能用于正文,需限制为 ≥18pt 用途
* 🟡 **8 项 P1/P2 需补完**:Dark `text.primary` 未定稿、border 与 shadow 色值未量化、Focus 环规范缺失、line-height token 缺失、字号 ×2 reflow 规则、a11y 插件选型、FocusManager 设计、Hint 气泡可关
* ✅ **色觉障碍 + 老年友好冗余检查**:全部状态(选中/阻塞/错误/通关/锁定)均用了颜色 + 形状/图标/动效双信号,通过
* 📝 **10 条 PR Review 清单**:贴进提示词即可让 AI 实装时自检 a11y
* 📝 **修复项已排期**:阶段 0 改文档 / 阶段 1 实装时 PR 自检 / 阶段 2 Closed Testing 前真机测(TalkBack + 色盲模拟器 + 5-10 位 60+ 用户)
* 📝 **同步索引**:README 文档导航(+1)、HANDOFF 任务 E(+1)、PROJECT_STATUS §9 文档清单(13→14 项)
* 🎯 **本次 UI 文档批次完工**:Token 索引 / 异常状态 / 本地化文案 / 可访问性自检 4 份新文档全部交付,UI 体系从"主流程 8 屏"扩展为完整可实装规格

### 2026-05-27(v12 更新)
* ✅ **本地化文案表 v1.0 交付**(`docs/本地化文案表.md`):聚合 13 个 scope 共 **187 条**用户面字符串(common 25 / onboarding 22 / splash 1 / menu 13 / level_select 11 / game 12 / pause 6 / level_complete 11 / stats 13 / weekly_garden 8 / settings 28 / error 30 / a11y 7);全部 EN+ZH 完工,JA/ES/PT 列预占阶段 3 上架前补完(共 ≈561 条待译)
* 📝 **Key 命名约定锁定**:`{scope}.{element}[.{state|variant}]`,全小写 snake_case,≤4 段,动词按钮统一 `action_{primary|secondary|tertiary}`;占位符用命名式 `{name}/{count}/{minutes}` 而非位置式
* 📝 **文案语气总规范**:5 项必须遵守(无 "AI" 字样 / 无医学声明 / 无评判词 / 句长上限 / 保留占位符)+ 各语言期望语调表
* 📝 **Unity 实装契约**:推荐 Unity Localization Package,CSV 列定义,调用模式示例,Linter 检查项,Fallback 链(zh-Hant → zh-CN 等)
* 📝 **同步索引**:README 文档导航(+1)、HANDOFF 任务 E(+1)、PROJECT_STATUS §9 文档清单(12→13 项)

### 2026-05-27(v11 更新)
* ✅ **异常状态 UI 规格 v1.0 交付**(`docs/异常状态UI规格.md`):覆盖 UI规格 8 屏主流程之外的 12 种异常——E01 主菜单离线 / E02 广告加载失败 / E03 关卡数据加载失败 / E04 关卡无解 / E05 Mind Stats 空 / E06 Weekly Garden 数据不足 / E07 云存档冲突 / E08 Firebase 初始化失败 / E09 存储不足 / E10 强制更新 / E11 可选更新 / E12 后台过久恢复;每条含触发条件、视觉(引用 token)、EN/ZH 文案、行动按钮、可访问性、Firebase 埋点字段
* 📝 **6 条总原则定稿**:不暴露技术细节 / 不出现 "AI" 字样 / 永远给至少一个行动 / 不打断当前关卡进度 / 不评判用户 / 不闪烁;7 处禁用词与替代词对照表
* 📝 **10 条 AI 实装前 Review 清单**:贴进提示词即可让 AI 自检异常 UI
* 📝 **未覆盖项追踪**(E13-E18):内购失败 / GPGS 登录失败 / 广告位被禁国家 / 系统权限被拒 / 系统时间篡改 / 系统语言切换,按阶段补完
* 📝 **同步索引**:README 文档导航(+1)、HANDOFF E + F 任务(+2)、PROJECT_STATUS §9 文档清单(11→12 项)

### 2026-05-27(v10 更新)
* ✅ **设计 Token 索引 v1.0 交付**(`docs/设计Token索引.md`,约 370 行,8 章):把散落在 UI规格 §1 + 动效规格 §3 的 token 集中到单一索引,定义命名约定 `{category}.{subcategory}[.{variant}][.{state}]`(≤4 层、全小写、kebab-case);完整覆盖 8 类——color(Light+Dark 双值)、font(三档字号 Normal/Large/XLarge)、space(1-6)、radius(sm/md/lg/full)、touch(min 48dp / rec 56dp)、dur、ease、dist/scale/opacity;新增 shadow.sm/md/lg(原 UI规格 只有 1 个阴影值)、layer.*(Z 序)两类;Unity 端给出 `Tokens.Color.Bg.Primary`/`Tokens.Space._3` 等嵌套静态类骨架 + ThemeManager 模式 + 4 个反模式
* 📝 **跟踪 6 项 token 待补完事项**:5 个暗色模式值缺失、tile 专属颜色未独立、字号档与 Onboarding 对齐、阴影与层级正式化
* 📝 **同步索引**:README 文档导航(+1)、HANDOFF 任务 E(+1)、PROJECT_STATUS §9 文档清单(10→11 项)

### 2026-05-27(v9 更新)
* ✅ **动效规格 v1.0 交付**(`docs/动效规格.md`,约 500 行,16 章):把 UI规格 §1.7 + §4 的概要表升级为完整实装规格——8 个时长 token、7 个缓动 token(含 DOTween Ease 映射)、自定义曲线关键帧、距离/缩放 token;覆盖屏幕转场 / 模态 / 牌交互(选中/匹配/失败/阻塞/Hint)/ 棋盘 / UI 组件 / Onboarding / Ambient / Mind Stats 全场景;每条含时序图、音效时点、触感、粒子参数;附性能预算、Reduced Motion 降级表(11 项)、DOTween 反模式
* 📝 **UI规格回填指针**:§1.7 + §4 顶部加 callout 指向动效规格,声明"冲突以动效规格为准",避免双源数据漂移
* 📝 **同步索引**:README 文档导航(+1)、HANDOFF 任务 E 任务(+1)、PROJECT_STATUS §9 文档清单(9→10 项)

### 2026-05-27(v8 更新)
* ✅ **Onboarding 设计 v1.0 交付**(`docs/Onboarding设计.md`):填补当前 UI 规格的关键空白——首次启动到进入 Level 1 之间的 3 屏完整流程(Welcome → Mini Tutorial → Comfort)。包含设计原则、用户细分(A/B/C/D 四类)、屏幕详细规格(布局 + 交互 + 文案 + 容错)、跳过逻辑、可访问性清单、7 个 Firebase 埋点、阶段 2 A/B 测试候选
* 📝 **同步索引**:README 文档导航、HANDOFF 任务-文档映射、PROJECT_STATUS §9 文档清单(从 8 行扩到 9 行,新增 Onboarding 文档)

### 2026-05-27(v7 更新)
* ✅ **仓库目录结构重组**:从全部平铺在根目录改为分层组织——`docs/`(所有 markdown 规格 + 未来 ADR)、`design/prototypes/`(可交互 HTML 原型与 demo)、`design/icons/`(图标源文件与 prompt)。使用 `git mv` 保留全部历史。文件名同步去掉冗余的 `Calm_Tile_Match_` 前缀
* ✅ **同步更新 4 份文档的路径引用**:README.md(文档导航 + 项目结构图 + logo 路径)、HANDOFF.md(任务-文档映射表)、PROJECT_STATUS.md(本文档 §1 + §9 文档清单)、其他互相引用处
* 📁 **新结构(根目录)**:`docs/` `design/` 加 3 份常驻根目录文件(README、PROJECT_STATUS、HANDOFF)加 `.gitignore`,共 5 项,后续 Unity 启动时再加 `Assets/`

### 2026-05-26(晚 v6 更新)
* ✅ **清理前公司模板残留(Heart → FelixLiu)**:批量替换 C# 命名空间 `Heart.CalmTileMatch.*` → `FelixLiu.CalmTileMatch.*`(7+12+2 处),Android 包名 `com.heart.calmtilematch` → `com.felixliu.calmtilematch`(3 处),更新人 `Heart` → `Felix`(1 处);涉及 4 份文档共 ~25 处
* ⚠️ **`FelixLiu` 是个人占位命名**:最终工作室/品牌名待定,**阶段 2 末 / 阶段 3 初 Closed Testing 上传 Play Store 前必须替换**(包名一旦发布永久锁死)。架构纲要 §18 新增待定项 #11 追踪;§2 在命名空间声明处加显眼 ⚠️ callout
* ℹ️ **保留未替换**:Demo `L0005` 关卡名 "Tender Heart"(温柔之心)、架构纲要 LayoutType 枚举中的 `Heart`——这两处 Heart 是麻将经典关卡形状词,与公司名无关
* ✅ **架构纲要 v2.2** + **AI 协作开发指南 v1.2** 版本历史同步

### 2026-05-26(晚 v5 更新)
* ✅ **加入项目级 `.gitignore`**:覆盖 Unity 6 缓存 / 构建产物 / IDE 自动生成 / 密钥与签名 / Office 锁文件 / macOS;Unity 装机前的必要前置
* ✅ **AI 协作开发指南新增 §13《Git 工作流与提交规范》**:身份分离机制、分支策略、提交粒度、信息格式、永不入库清单、commit 前 5 问、push 红线、AI 工具 git 操作边界、阶段性规范升级路线(9 个子节)
* ✅ **确认 SSH 身份分离已正确配置**:`github-personal` 别名 + 本仓库本地 `user.email` 覆盖全局;历史 commit 均为个人身份;全局 email 留空作为新仓库的安全网

### 2026-05-26(晚 v4 更新)
* ✅ **本地目录改名**:从 `Calm Tile Match`(带空格)改为 `Calm_Tile_Match`(下划线),Cowork 已重新挂载到新路径 `/Users/liudefu/workspace_plaud/Calm_Tile_Match/`
* ✅ **demo 修复 Weekly Garden 0-day bug + 分享卡显示精度**:活跃日判定改为含 `levelsCompleted > 0`;分钟数全精度存储;<1 分钟显示 `<1`
* ✅ **demo 修复棋盘溢出 bug**:Bamboo Forest 等密集关卡右侧不再被切;tw 计算公式精确化
* ✅ **去掉游戏内"AI"字样**:badge → 极淡呼吸光晕
* ✅ **游戏页加左上角 ← 返回按钮**

### 2026-05-26(下午 v3 更新)
* ✅ **demo 加入 🌿 Weekly Garden 周报功能**:Mind Stats 页有"View this week"卡片;周一首次打开自动弹周报;诗意叙事文案 + 本周数据 + Canvas 渲染的 1080×1920 可分享图卡
* ✅ **demo 加入游戏页 ← 返回按钮**:基于用户测试反馈,左上角加返回主菜单按钮,中途按下弹确认
* ✅ **去掉游戏内"AI"字样**:AI ✦ 橙色标签删除,改为推荐关卡的极淡呼吸光晕(几乎察觉不到)
* ✅ **架构纲要 v2.1**:新增第 7.10 节《AI 玩法整体路线图》,锁定 4 阶段 18 个 AI 玩法的优先级与归属,明确永远不做清单
* ✅ **项目规划 v2.1**:阶段 2 / 3 / 4 全部按新 AI 路线图重组,加入营销叙事文案模板
* ✅ **《视觉设计生成指南 v1.0》新增交付**:25 页,**面向图像 AI 模型(Midjourney/DALL-E/SD/Flux)**,含品牌精神 / 通用风格块 / 11 类资产完整提示词清单 / 负面提示词 / Do-Don't 规范 / 参考艺术家 / 5 个开箱即用 prompt

### 2026-05-26(上午)
* ✅ **可玩 Web Demo 完成**（`design/prototypes/Demo.html`,77KB 单文件,浏览器打开即可玩）
  - 完整麻将连连看玩法(消除规则、free 判定、阻塞检测)
  - 14 个手工设计关卡(全部求解器验证可解)
  - 3 个 AI 玩法全部实装:自适应难度推荐 + 个性化每日鼓励 + 智能提示推理
  - localStorage 持久化存档(连续登录天数 / 进度 / 设置不丢)
  - Mind Stats 真实数据展示 + 7 日趋势图 + 健康感文案
  - 设置项全部生效(字号 / 主题 / AI 开关 / 深色模式)
  - 适配桌面浏览器(显示手机外框)和移动端(全屏)
* ✅ **UI 规格文档 + HTML 原型完成**(8 屏 MVP:启动 / 主菜单 / 选关 / 游戏 / 暂停 / 通关 / Mind Stats / 设置)
* ✅ **AI 协作开发指南 v1.0 完成**（18 页：9 个提示词模板 + Review 清单 + AI 红线 + 阶段 1 实战开发顺序）
* ✅ **架构纲要 v2.0 详细版完成**（42 页：Unity 6 + C# 选型、目录结构、数据结构、模块划分、SDK 接入、AI 玩法架构、百万日活规模化、事件总线、C# 模式与反模式、错误处理、可访问性、本地化、命名规范、测试、构建发布、性能预算）
* ✅ **项目规划文档 v2 完成**（22 页：业务定位、目标用户、健康感差异化、阶段切分、Firebase 埋点初稿、风险合规清单）
* ✅ **差异化策略对齐**：放弃硬核"健康声明"路线，确认走"健康感"包装 + 3 个 MVP 本地 AI 玩法（自适应难度 / 个性化鼓励 / 智能提示推理）
* ✅ **技术栈拍板**：Unity 6 LTS + C#，不自建服务器，用 Firebase + Google Play Games Services 全套免费方案
* ✅ **目标定调**：3-4 个月内可上架 MVP，长期向百万日活演进

---

## 4. 进行中清单

（当前无进行中任务——准备工作文档完成，下一步进入账号注册 + 工具链安装）

---

## 5. 待办清单（按优先级）

### P0 立刻做（本周内完成）

* [ ] **注册 Google Play 开发者账号**（$25 一次性，审核 1-2 周，**越早越好**）
* [ ] **创建 GitHub 仓库 `calm-tile-match`**（私有），初始化 README / .gitignore（Unity 模板）/ LICENSE
* [ ] **创建 Firebase 项目**，添加 Android 应用，包名 `com.felixliu.calmtilematch`，下载 `google-services.json` 备用
* [ ] **开通 AdMob 账号**，与 Google 账号关联
* [ ] **安装 Unity Hub + Unity 6 LTS**（具体小版本号选当下 LTS 最新补丁）
* [ ] **安装 JetBrains Rider**（个人非商用免费）
* [ ] **下载 Vita Mahjong 玩 10 小时**，做横向竞品笔记
* [ ] **下载 2-3 款竞品对比**：Mahjong Club、Mahjong Treasure Quest、Microsoft Mahjong
* [ ] **把项目文档全部上传到 GitHub 仓库** `docs/` 目录
* [ ] **决定差异化定位一句话**：到底想让用户记住什么？（建议反复打磨）
* [ ] **(新)用《视觉设计生成指南》生成第一批视觉素材**:至少 App 图标 + 启动屏背景 + Default 主题背景 + 空状态插画(详细分项见 §5.5 D)
* [ ] **(新)继续试玩 Web Demo,记录所有不顺手的点**,准备阶段 1 启动时一次性给 AI 修改

### P1 阶段 1 启动前决定（参考架构纲要第十八章待定事项）

* [ ] 关卡渲染方案：Unity UI Canvas（推荐）vs SpriteRenderer vs UI Toolkit
* [ ] 关卡求解器算法：简单回溯（推荐）vs 完整 DFS
* [ ] DOTween 还是 Unity Animation（推荐 DOTween 免费版）

### P2 阶段 1 中决定

* [ ] AI 自适应难度具体权重（先用文档默认值，上线后通过 Remote Config 调优）
* [ ] 关卡 ScriptableObject 是否预留 JSON 后门
* [ ] Remote Config 失败时的兜底数据

### P3 阶段 2+ 才需要

* [ ] **🔴 阶段 2 末必须解决:最终工作室/品牌名定稿**——当前 `FelixLiu` / `com.felixliu.*` / `FelixLiu.CalmTileMatch.*` 全是占位。在首次上传 Play Store(Closed Testing)**之前**必须替换为最终名:同步改 C# namespace、Android `applicationId`、Firebase 应用记录、Unity Player Settings。一旦发布,包名永久锁死。详见架构纲要 §18 #11
* [ ] 分享卡片图片生成方案（Unity Camera 渲染推荐）
* [ ] 字体打包策略（仅打包当前 locale 字形）
* [ ] 端侧 LLM 调用 API（Gemini Nano / Apple Intelligence）

---

## 5.5 Unity 安装前可并行推进的工作（A-G 七组）

> **本节用途**:在 Google Play 账号审核 / Unity Hub 下载 / 竞品试玩等"等待型 P0"占用真实墙钟时间的同时,以下 7 组工作**完全不依赖 Unity 安装**,任何 AI 模型/工具都能接手继续推进。每完成一项 checkbox,把对应条目搬到 §3 已完成清单并在此打勾。
>
> **依赖说明**:标 ✅ = 真正零 Unity 依赖,文档/资产/规划类;标 ⚠️ = 严格说不依赖 Unity 但需要在阶段 1 启动后立刻校验。
>
> **推荐执行顺序**:A → E → B → C → F → G → D(D 视觉资产可与其他组并行,只需图像 AI 工具)。

### A. 文档收尾 — WCAG 5 项 P2 闭环(~3 小时,✅)

> 上次审计撤回了虚构 P0 后留下 5 项实打实的 P2 待办,趁还热完成可以让 UI 文档批次彻底闭环。

* [x] **A1**:字号 ×2 reflow 规则补到 `docs/UI规格.md` §1.3.1(8 条铁律 + 验收测试矩阵 + 3 屏 reflow 示意 + Unity 实现契约 + 三层字号叠加模型)— 2026-05-27 完成
* [x] **A2**:a11y 插件选型决策写入 `docs/架构纲要.md` §12.7 + 新建 `docs/adr/ADR-008-a11y-plugin-selection.md`(选定 Unity 官方 `com.unity.accessibility`,UAP 作为阶段 3 备选;通过 `IAccessibilityBridge` 隔离实现)— 2026-05-27 完成
* [x] **A3**:`FocusManager` 设计补到 `docs/架构纲要.md` §12.6(约 200 行)— G1-G5 五项设计目标 + FocusSource 枚举("仅键盘/手柄显示焦点环"铁律)+ FocusGroup/FocusTrap/RememberFocus 三件套契约 + 全部 8 屏 Tab 顺序 + 5 条 Modal 陷阱规则 + 焦点恢复机制 + Focus Ring 视觉契约(引用 outline.focus.* 琥珀色)+ Unity 实现骨架 + 5 条反模式 + F01-F10 测试矩阵;Token 索引 #8 闭环 — 2026-05-27 完成
* [x] **A4**:Hint 气泡可手动关闭规则补到 `docs/UI规格.md` §3.4.1 + `design/prototypes/Demo.html` 同步(× 按钮 + 整段可点 + 5s 自动三方式;ARIA + 键盘 + 状态机 + Unity 实装契约;本地化文案 +2 条 a11y key)— 2026-05-27 完成
* [x] **A5**:Dark 主题 5 处色值 lock-down 完成 — UI规格 §1.2 v1.2 + 设计Token索引 §4.1 v1.2(全部 ⚠️ 估算值清除;锁定 text.disabled / accent.secondary / error / border.subtle(原 divider 改名)/ shadow.* 3 级;新增 bg.elevated.dark;加 §1.2.1 色阶层级图 + §1.2.2 状态色映射表;无需独立 accent.disabled.dark token)— 2026-05-27 完成

### B. 关卡设计 — 30 关 MVP 蓝图(~1-2 天,✅)

> 阶段 1 MVP 至少要 30 关,Unity 实装前先把蓝图 + schema 定下来,实装时只需"按表填数据"。

* [x] **B1**:30 关布局蓝图表新建 `docs/关卡设计_MVP30关.md`(30 关全表 10 字段:LevelId/Name/ShapeWord/TileCount/Layers/Difficulty/PathLen/SweetSpot/AdaptiveBand/Notes + 分段曲线说明 L01-10 建立信任 / L11-20 主体验 / L21-30 签名节奏 + Demo14 关映射 + 实装约束 6 条;配套 v26 已交付的 13 种 LayoutType 坐标模板与可视化预览器)— 2026-05-28 完成
* [x] **B2**:关卡 ScriptableObject schema 补到 `docs/架构纲要.md` §4.4(补充 `ShapeWord` / `Layers` / `TargetMoves` / `AdaptiveBand` / `SolverPolicy` 等字段)— 2026-05-28 完成
* [x] **B3**:关卡 JSON 草稿格式样板新建 `design/levels/level_template.json` + 3 关示例(`L0001.json` / `L0010.json` / `L0030.json`)— 2026-05-28 完成
* [x] **B4**:求解器规则补到 `docs/架构纲要.md` §4.4(简单回溯 / 完整 DFS 二选一;deadlock 检测策略;Hint 候选打分公式)— 2026-05-28 完成

### C. AI 玩法算法深化(~半天-1 天,✅)

> Demo 里的 3 个 AI 玩法是 hardcode 简化版,实装时需要把权重 / 模板 / 推理理由文本完整化。

* [ ] **C1**:SweetSpotScore 完整权重表补到 `docs/架构纲要.md` §7.2(因子:连续失败次数 / 平均通关时长 / Hint 使用率 / 最近 7 日活跃度 / 最近关卡难度,各因子权重 0-1,加权方式 linear / softmax 决策)
* [x] **C2**:每日鼓励 8 模板族完整文案库——EN/ZH 文案落地到 `docs/AI玩法_鼓励文案库.md`(8 族:首次进入 / 早间 / 连续登录 / 复出 / 慢节奏 / 周末 / 晚间 / 通用;每条 ≤80 字符)— 2026-05-28 完成
* [ ] **C3**:Hint 推理理由生成规则补到 `docs/架构纲要.md` §7.4(模板格式 + 触发条件 + 用户面文案占位符表,例:"Look for matching {tile_type} tiles in the {position} area")

### D. 视觉资产生成(~半天,✅ — 仅需图像 AI 工具)

> 用《视觉设计生成指南》在 Midjourney / DALL-E 3 / SD XL 中跑提示词,与文档工作完全独立。

* [ ] **D1**:App 启动屏背景 ×1(1080×1920 + 1290×2796 两种比例;参考视觉指南 §4.1)
* [ ] **D2**:Default 主题棋盘背景 ×1(2048×2048 平铺无缝;参考视觉指南 §4.3)
* [ ] **D3**:空状态插画 ×4(空 Mind Stats / 空 Weekly Garden / 无网络 / 无收藏关卡;参考视觉指南 §4.7 + 异常状态UI规格 E01/E05/E06)
* [ ] **D4**:Weekly Garden 卡片背景 ×1(1080×1920 可分享图卡;参考视觉指南 §4.6)
* [ ] **D5**:Onboarding Welcome 屏背景 ×1(参考视觉指南 §4.2 + Onboarding设计 §3)
* [ ] **D6**:全部落地到 `design/visuals/` 目录,文件名按 `{用途}_{尺寸}_v{版本}.png` 规范,保留 prompt 在同名 `.prompt.md`

### E. Firebase 埋点全清单(~2-3 小时,✅)

> 埋点契约越早冻结,Unity 实装时埋点代码不会反复改;同时 KPI 仪表盘可以在 Firebase Console 直接配。

* [x] **E1**:事件全清单新建 `docs/埋点事件清单.md`(整合散落在 异常状态UI规格 / Onboarding设计 / 架构纲要 §8 中的所有事件;字段:事件名 / 触发时机 / 参数表 / 参数类型 / 取值范围 / 上报频率上限)— 2026-05-28 完成
* [x] **E2**:KPI 清单同文档(D1 留存 / D7 留存 / 平均会话时长 / 平均通关数 / Hint 使用率 / 广告展示填充率 / 崩溃率 / 各 AI 玩法触发率)— 2026-05-28 完成

### F. Play Store 上架素材(~半天-1 天,✅)

> Closed Testing 上传**前必须**齐备,且与代码完全无关——账号审核期就可以做完。

* [x] **F1**:ASO 关键词调研新建 `docs/上架素材_ASO.md`(EN/ZH 候选 + 主词建议)— 2026-05-28 完成
* [x] **F2**:短描述(EN ≤80 字符,ZH ≤30 字)+ 长描述写入同文档(严守医学声明红线)— 2026-05-28 完成
* [x] **F3**:截图脚本 ×6 屏(同文档,标注展示屏与叠字方向)— 2026-05-28 完成
* [x] **F4**:隐私政策新建 `docs/legal/隐私政策.md`(当前为中文草案,覆盖 Firebase Analytics / AdMob / GPGS / 本地存档;上架前需再补英文与最终主体信息)— 2026-05-28 完成
* [x] **F5**:使用条款新建 `docs/legal/使用条款.md`(当前为中文草案,含禁止行为 / 责任声明 / 适用法律待定项)— 2026-05-28 完成
* [x] **F6**:Feature Graphic prompt(1024×500,参考视觉指南)写入 `docs/上架素材_ASO.md`;跑图落地待后续图像工具执行— 2026-05-28 完成

### G. 测试设计(~半天,✅)

> 阶段 2 Closed Testing 启动前必须有,提前写好亲友/灰度用户照单跑即可。

* [x] **G1**:测试矩阵新建 `docs/测试矩阵.md`(设备维度 + 场景维度 + 最低必测组合)— 2026-05-28 完成
* [x] **G2**:亲友测试招募脚本同文档(背景说明 / 测试任务清单 / 反馈表 / 致谢礼)— 2026-05-28 完成
* [x] **G3**:Closed Testing 自检清单同文档(上传前 30 项硬性检查)— 2026-05-28 完成

### 工作量与并行度速查

| 组 | 工作量 | 依赖 Unity? | 推荐谁做 | 紧急度 |
| :--- | :--- | :--- | :--- | :--- |
| A | ~3h | ❌ | 文档型 AI | 高(收尾 UI 批次) |
| B | 1-2d | ❌ | 文档+游戏设计 AI | 高(阶段 1 必需) |
| C | 0.5-1d | ❌ | 文档+算法 AI | 中(阶段 1 实装前) |
| D | 0.5d | ❌(需图像 AI) | Midjourney/DALL-E 3 | 中(账号审核期做) |
| E | 2-3h | ❌ | 文档型 AI | 高(冻结早,改得少) |
| F | 0.5-1d | ❌ | 文档+文案 AI | 中(阶段 2 上架前) |
| G | 0.5d | ❌ | 文档型 AI | 中(阶段 2 测试前) |

**总工作量估计:3-5 个工作日**,可与 Google Play 账号审核 1-2 周并行完成,等 Unity 装机 + 账号下来时,所有"等待型 P0"已经清空。

---

## 5.6 阶段 1 内部可玩 MVP — P1/P2 打磨清单(下一个模型从此接手)

> 状态:首个 Android debug APK(`build/calm-tile-match-debug.apk`)已实测装到 OPPO PLB110 arm64-v8a 可玩,30 关全程可通过(`adb install` + 自动续关链路验证)。下面是亲友/Closed Testing 前的打磨候选,**按"做了立刻能看到效果"排序**。
>
> **接手前必读**:本文件 §3 v28(2026-05-29)→ §1 一句话快照 → `CONTEXT.md` § 7。重点关注 v28 末"已知坑(给下一个模型)"4 条。
>
> **本地必备命令**(Unity Editor 必须关闭):
> ```bash
> # batch 自检(41 checks,改任何 scene/code/level json 后跑一次)
> /Applications/Unity/Hub/Editor/6000.4.8f1/Unity.app/Contents/MacOS/Unity \
>   -batchmode -nographics -projectPath . \
>   -executeMethod FelixLiu.CalmTileMatch.Editor.BatchValidate.Run \
>   -logFile /tmp/validate.log -quit
>
> # 出 Android debug APK(首次 ~3min,增量 ~30s)
> /Applications/Unity/Hub/Editor/6000.4.8f1/Unity.app/Contents/MacOS/Unity \
>   -batchmode -nographics -projectPath . \
>   -executeMethod FelixLiu.CalmTileMatch.Editor.BuildAndroid.Run \
>   -logFile /tmp/build.log -quit
>
> # 装到真机 + 启动
> adb install -r build/calm-tile-match-debug.apk
> adb shell am force-stop com.felixliu.calmtilematch
> adb shell monkey -p com.felixliu.calmtilematch -c android.intent.category.LAUNCHER 1
> ```

### P1 视觉与布局(优先,亲友看一眼就知道哪里别扭)

| # | 项 | 现象 | 修法指针 | 工作量 | 影响 |
|---|---|---|---|---|---|
| P1-A | 棋盘顶部一大块灰白空白 | 02_Game 上半屏~50% 是空白,棋盘+按钮挤到下半屏 | `Assets/_Project/Scenes/02_Game.unity` 找 `02_Game_Backdrop` / `02_Game_Canvas` 区域,调 RectTransform 的 anchor 让棋盘垂直居中 | 15-30 min | ⭐⭐⭐ |
| P1-B | 棋盘留白太宽,牌偏小 | BoardRoot 700×500 比按钮宽,左右还有大片白边 | `02_Game.unity` BoardRoot RectTransform `m_SizeDelta` 700×500 → 改用 stretch anchor (0,0)-(1,1) + offsetMin/Max 留 padding | 30 min | ⭐⭐⭐ |
| P1-C | 牌只有色字没有麻将贴图 | 当前用 ASCII "1m"/"5s"/"3p" 占位,因 TMP SMP bug 暂没渲染 🀇 等 | 走 sprite atlas 路线:`design/icons/ui/` 启发,跑图像 AI 生成 34 张 mahjong 牌面 PNG → TMP Sprite Asset → tile.type 映射到 sprite | 2-4h | ⭐⭐ |
| P1-D | 通关后跳关无过渡 | 直接 hard scene reload,1.8s 等待中无视觉反馈 | GameSceneController.AdvanceAfter() 加 CanvasGroup.alpha 渐隐 + 进度条;DOTween 已在架构纲要锁定 | 30-45 min | ⭐⭐ |
| P1-E | 牌点击/选中无动画 | 当前只是颜色切换,无缩放/弹性 | TileButtonView.SetSelected 加 RectTransform.localScale 0.95 弹回 + 高亮颜色 | 20 min | ⭐ |

### P1 游戏性(让多层关真有意思)

| # | 项 | 现象 | 修法指针 | 工作量 | 影响 |
|---|---|---|---|---|---|
| P1-F | 多层关(L0010+)所有 tile 可点,失去"压住要先清上层"的麻将连连看核心机制 | RenderBoard 后所有 tile 都可点 | `GameSceneController.RenderBoard` 后加 `RecomputeFreeTiles()`:遍历 tiles,如有 (x±1, y, z+0 / 0,0,z+1) 邻居就标为 blocked。blocked tile 的 Image.color 降低 alpha 到 0.55 / 0.35(可用 Demo.html `.tile.blocked` opacity 数值,见 UI规格 §2.7.1) | 45-60 min | ⭐⭐⭐(L0010+ 才像麻将) |
| P1-G | 棋盘可能死局,玩家无法察觉 | 当前 没有死局检测,无 Hint/Shuffle | 加 `DeadlockChecker` service,扫描当前 free tiles,若无任意 2 张 type 相同则触发"提示重排" UI;Shuffle 按钮放底栏第 4 个 | 1-2h | ⭐⭐ |

### P1 进度反馈(让玩家感到"进展")

| # | 项 | 现象 | 修法指针 | 工作量 | 影响 |
|---|---|---|---|---|---|
| P1-H | Stats 页是占位,无真数据 | 03_Stats scene 只有 "Stats" 标题 + Menu 按钮 | 新增 `Services/MindStatsAggregator.cs`,从 PlayerPrefs 读 "通关数 / 连续登录 / 总分钟" 等指标;StatsSceneController 在 Start 注入到 TextMeshProUGUI | 1-2h | ⭐⭐ |
| P1-I | 主菜单"Start"无任何上下文(是续上次?是新游戏?) | MenuSceneController.StartGame 直接跳 02_Game,不告诉用户去哪关 | 主菜单加 "Continue Level X" 文字标签(读 LevelProgress) + "Start Over" 二级按钮 | 30 min | ⭐ |

### P2 内容与情绪(阶段 2 Closed Testing 前)

| # | 项 | 修法指针 | 工作量 |
|---|---|---|---|
| P2-A | 音效缺失(点击/匹配/通关/失败)| 接 Unity AudioSource,跑图像 AI(可用 Suno/ElevenLabs/ChatGPT)生成 4-6 个 OGG 音效 | 半天 |
| P2-B | 主题切换(默认/竹林/茶亭/夜空)| 架构纲要 §12 已锁定,通过 ThemeManager + Token 系统;先做 Default / Dark 二选一 | 半天 |
| P2-C | Onboarding 3 屏 | docs/Onboarding设计.md 已写好规格,实装即可 | 1 天 |
| P2-D | TMP SMP 真麻将字符修复 | 等 Unity 修复 TMP_FontAssetUtilities.GetCodePoint(uint[]),或 fork TMP 包打 patch | 不投入,记录给未来 |

### 给下一个模型的工作流建议
1. **进 Unity Editor 看 02_Game.unity 实际布局**(我没法目测),然后改 BoardRoot/Backdrop 锚点。改完用 `git diff Assets/_Project/Scenes/02_Game.unity` 看 YAML 改动是否最小化
2. **改 GameSceneController 时不要破坏 keyboard nav / auto-advance**;42 个 BatchValidate 检查作为回归测试
3. **每个 P1 改完就 build + adb install + 跑一遍 L0001→L0030**;增量 build 30 秒,机器代价小
4. **TMP 真麻将字符不要再尝试 SMP**;走 sprite atlas 是正路

---

## 6. 阻塞与开放问题

**当前无阻塞**。

如果未来碰到阻塞，在这里记录：
* 阻塞日期 / 描述 / 影响范围 / 等待什么解除 / 解除后的去向

---

## 7. 关键决策日志（指向 docs/adr/）

> 决策放在 `docs/adr/ADR-XXX-{slug}.md`，本节只列指针。决策模板：背景 / 决策 / 备选方案 / 理由 / 影响。

* `docs/adr/ADR-001-unity-6-lts.md` — 选择 Unity 6 LTS + C#
* `docs/adr/ADR-002-local-ai-no-cloud-llm-mvp.md` — MVP AI 玩法本地实现,不接云端 LLM
* `docs/adr/ADR-003-firebase-gpgs-no-custom-backend.md` — 不自建复杂后端,使用 Firebase + GPGS
* `docs/adr/ADR-004-savedata-no-encryption-mvp.md` — MVP 本地存档不加密
* `docs/adr/ADR-005-health-feel-not-medical-claims.md` — 走健康感路线,不做医学声明
* `docs/adr/ADR-006-unity-over-godot-cocos-native.md` — 引擎选型 Unity 而非 Godot / Cocos / 原生
* `docs/adr/ADR-008-a11y-plugin-selection.md` — a11y 插件选型:Unity 官方包优先,UAP 备选

**待新增**：
* ADR-007 主力 AI 协作工具选型（Cursor / Claude Code / Windsurf 三选一）—— 阶段 0 末决定

---

## 8. 下次会话从哪里开始（交接指引）

> **任何 AI 工具开新对话时，喂养以下顺序的上下文**：

1. `CONTEXT.md`（先读这份,快速了解项目与下一步）
2. 本文档 `PROJECT_STATUS.md`（实时进度、待办、阻塞）
3. `README.md` + `HANDOFF.md`（文档导航与标准交接模板）
4. 根据下一步任务选择性喂养：
   * 需要写代码 → 同时喂《架构纲要》对应章节 + 《AI 协作开发指南》第三章提示词模板
   * 需要写 UI → 喂《UI 规格》对应屏幕章节 + 《架构纲要》第十二章可访问性
   * 需要做产品决策 → 喂《项目规划 v2》
   * 需要查关键决策 → 喂 `docs/adr/` 中对应 ADR

### 当前会话结束时的下一步

**用户接下来要做的事**（不需要 AI 介入）：
1. 注册 Google Play 开发者账号
2. 创建 Firebase 项目和 AdMob 账号
3. 创建 GitHub 仓库 `calm-tile-match`
4. 安装 Unity Hub + Unity 6 LTS + JetBrains Rider
5. 下载 Vita Mahjong 玩 10 小时

**完成后，下次和 AI 协作时，第一个具体任务是**：
- 按《架构纲要》第二章建好 Unity 项目目录骨架 + .asmdef 文件 + .gitignore（参考 AI 协作指南 7.1）
- 提示词模板：使用 AI 协作指南 3.1（实现 Core 层模块）

---

## 9. 文档体系（项目所有文档清单）

| # | 文档 | 路径 | 用途 | 更新频率 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **AI 上下文入口** | `CONTEXT.md` | 新 AI / agent 接手项目的第一入口 | 每次切换阶段或重要方向时 |
| 2 | 项目规划 v2 | `docs/项目规划_v2.md` | 业务规划、阶段、合规 | 每月 |
| 3 | 架构纲要 v2.3 | `docs/架构纲要.md` | 技术架构、接口契约 | 每两周 |
| 4 | AI 协作开发指南 v1.2 | `docs/AI协作开发指南.md` | 提示词模板、Review 清单 | 每月 |
| 5 | UI 规格 v1.3 | `docs/UI规格.md` | UI 元素清单、布局、行为(动效部分为速查概要) | 阶段切换时 |
| 6 | **Onboarding 设计 v1.0** | `docs/Onboarding设计.md` | 首次启动 3 屏流程 + 用户细分 + 跳过逻辑 + 埋点 | 阶段 2 A/B 测试时 |
| 7 | **动效规格 v1.0** | `docs/动效规格.md` | Token / DOTween / 牌交互 / 转场 / Reduced Motion 降级表 | Unity 实装时随调 |
| 8 | **设计 Token 索引 v1.4** | `docs/设计Token索引.md` | 颜色/字号/间距/圆角/触控/时长/缓动/层级统一命名 + Unity `Tokens.*` C# 骨架 | Token 任何变更时同步 |
| 9 | **异常状态 UI 规格 v1.0** | `docs/异常状态UI规格.md` | 12 种异常/空状态/边界条件的视觉 + 文案 + 行动按钮 + 埋点契约 | 加新错误场景时随调 |
| 10 | **本地化文案表 v1.1** | `docs/本地化文案表.md` | EN+ZH 字符串(JA/ES/PT 预占)+ key 命名规范 + Unity Localization 契约 | 加新文案时同步 |
| 11 | **可访问性自检报告 v1.2** | `docs/可访问性自检报告.md` | WCAG 2.1 AA 实算审查 + 老年友好扩展 + 10 条 PR Review 清单 | 每阶段切换 + 新 UI 元素 PR 时核 |
| 12 | **ADR 决策日志** | `docs/adr/` | 关键技术/产品决策的短文档实体 | 每次做关键决策时 |
| 13 | UI 原型 v1.0 | `design/prototypes/UI原型.html` | 可交互视觉原型 | 阶段切换时 |
| 14 | **可玩 Web Demo** | `design/prototypes/Demo.html` | 完整可玩游戏(产品验证 + AI 写 Unity 时的视觉参考) | 阶段切换时 |
| 15 | **视觉设计生成指南 v1.0** | `docs/视觉设计生成指南.md` | 给图像 AI 模型(Midjourney/DALL-E/SD)用的提示词指南 | 视觉素材生成时 |
| 16 | **UI 功能图标集 v1** | `design/icons/ui/` | 12 个 SVG 矢量图标(hint/undo/shuffle/...)+ 预览页 + Unity 集成说明 | 加新图标时同步 |
| 17 | **LayoutType 标准坐标模板 v1** | `design/levels/layouts/` | 13 种关卡布局的标准 JSON 坐标模板 + B1 蓝图开发 6 步法 | 加新 LayoutType 时同步 |
| 18 | **关卡布局可视化预览器 v1** | `design/levels/preview.html` | 双击即开的 SVG 俯视图渲染器,支持双主题/坐标/多层切换 | 新增关卡 JSON 时可加入预览 |
| 19 | **项目状态追踪** | `PROJECT_STATUS.md`（根目录） | 实时进度、待办、阻塞 | **每天/每个里程碑** |

---

## 10. 更新规则

* 每完成一个 P0 任务，把它从 §5 移到 §3
* 每次开始一个新任务，添加到 §4
* 每次遇到阻塞，添加到 §6
* 每次做关键决策，添加 ADR 并在 §7 加指针
* 每次切换 AI 工具或会话前，更新 §1 和 §8
* 每周日晚至少更新一次（即使没有重大变化也要确认状态）

---

## 11. 阶段 0 → 阶段 1 切换检查清单

**所有 P0 待办完成 + 以下条件全满足时**，更新 §2 阶段为 "阶段 1：内部可玩版"：

* [ ] Unity 项目骨架已创建并 commit 到 GitHub
* [ ] Firebase 已成功初始化（能在控制台看到首次启动事件）
* [ ] 项目目录结构符合架构纲要第二章
* [ ] .asmdef 文件已创建，模块边界生效
* [ ] 首个 EditMode 测试已运行通过（即使只是个 Hello World 测试）

**切换时**：更新本文档 §1 + §2 + §8 + §3 添加里程碑 "阶段 0 完成"。

---

**文档结束**

如果您是新接手这个项目的 AI 工具，到这里您应该已经能完整理解：项目是什么、做到哪儿、下一步干嘛。如果不能，请告诉我您还需要哪个文档。
