# Calm Tile Match 架构纲要

**版本**：v2.1（详细版 · 含 AI 玩法路线图整合）
**编写日期**：2026-05-26
**适用阶段**：阶段 0 - 阶段 3
**关联文档**：《Calm Tile Match 项目规划 v2》、未来的《AI 协作开发指南》
**性质**：技术决策与骨架定义 + 接口契约 + 关键算法伪代码
**核心差异化**：AI 玩法作为一等公民写入架构（自适应难度 / 个性化鼓励 / 智能提示推理），MVP 全部本地实现，预留云端 LLM 接口
**业务目标**：3-4 个月内可上架 MVP，长期向百万日活演进
**写作目标**：主要受众是 AI 代码生成工具，其次是开发者本人

---

## 文档颗粒度边界（重要约定，反复强调）

本文档遵循以下颗粒度边界，**任何时候添加内容前请先对照**：

| 应写的颗粒度 | 不应写的颗粒度 |
| :--- | :--- |
| 接口契约：方法签名 + 参数约束 + 返回值结构 + 错误码 | 完整的方法实现体 |
| 数据结构：字段名 + 类型 + 取值范围 + 校验规则 + 序列化示例 | 完整的 C# class 实现 |
| 算法：步骤描述 + 伪代码 + 边界条件 + 复杂度估算 | 可直接编译的 C# 代码 |
| 模块依赖关系图、调用时序图 | 具体的字段访问、属性 getter |
| 错误处理决策树 | try-catch-finally 模板代码 |
| 命名规范、文件结构 | 具体的命名空间引用语句 |

**底线原则**：**文档不应替代源代码**。当您发现自己在文档里写一段可直接复制到 .cs 文件运行的代码时，停下来——这说明颗粒度过细，应该在源代码里写注释而不是在文档里。

文档的目的是让 AI 代码生成工具**生成一致、符合架构、可维护的代码**，不是替代代码本身。

---

## 一、技术栈与版本锁定

### 1.1 核心引擎

| 项目 | 选型 | 锁定版本 | 备注 |
| :--- | :--- | :--- | :--- |
| 游戏引擎 | Unity | **6000.0 LTS**（Unity 6 LTS） | 整个项目期内不升级大版本 |
| 脚本语言 | C# | .NET Standard 2.1 | Unity 6 默认 |
| IDE | JetBrains Rider | 当前最新稳定版 | 个人非商用免费 |
| 版本管理 | Git + GitHub | — | 私有仓库 `calm-tile-match` |
| 包管理 | Unity Package Manager (UPM) | — | 优先 UPM，慎用 Asset Store |

**版本锁定原则**：阶段 1 启动前确定 Unity 小版本号（例如 `6000.0.x`），整个项目期不再升级。Unity LTS 同小版本每月有补丁，只接受补丁号升级（`6000.0.10 → 6000.0.11`），不接受小版本升级（`6000.0 → 6000.1`）。

### 1.2 目标平台与最低版本

| 平台 | 最低 OS | 目标 OS | 主架构 |
| :--- | :--- | :--- | :--- |
| Android（主） | Android 7.0 (API 24) | 最新（跟随 Google Play 要求） | arm64-v8a + armeabi-v7a |
| iOS（远期） | iOS 13 | 最新 | arm64 |

**为什么 Android 7.0 起步**：覆盖 99%+ 在用机型，且支持 Android Vector Drawables 等老年友好 UI 必需的能力。
**为什么不更低**：Firebase Analytics 最低要求 API 21，但 API 21-23 多为千元以下机型，性能跑不动 Unity。

### 1.3 第三方 SDK 清单

| SDK | 版本策略 | 用途 | 接入阶段 |
| :--- | :--- | :--- | :--- |
| Google Mobile Ads (AdMob) | 最新 Unity 官方插件 | 激励视频 + 插屏 | 阶段 2 |
| Firebase Unity SDK | 最新官方 | Analytics + Crashlytics + Remote Config | **阶段 1** |
| Google Play Games Services for Unity | 最新官方 | 云存档 + 成就 + 排行榜 | 阶段 2 |
| Google Play Billing | 通过 Unity IAP 包装 | 内购去广告 | 阶段 3（可选） |
| Unity UMP | 随 AdMob 接入 | GDPR / CCPA 同意管理 | 阶段 2 |
| Unity Localization | UPM 官方包 | 多语言文本管理 | 阶段 2 |
| Unity Addressables | UPM 官方包 | 主题资源远程或本地按需加载 | 阶段 2 |
| TextMesh Pro | UPM 官方包（Unity 6 内置） | 所有文本渲染 | 阶段 1 |
| DOTween 或 Unity Animation | 二选一 | 动画补间 | 阶段 1 |
| AI 引擎（本地） | 自研 | 自适应难度 / 鼓励 / 提示推理 | **阶段 1** |
| AI 引擎（端侧 LLM，可选） | Gemini Nano / Core ML | 高端机增强体验 | 阶段 3+ |
| AI 引擎（云端 LLM，预留接口） | 自建后端代理 + 第三方 API | 扩展用，**MVP 不接** | 阶段 4+ |

**禁用清单**：
* 任何来自国内厂商（穿山甲、优量汇等）的广告 SDK——海外市场不适用
* Mirror / Photon 等网络库——本项目纯单机
* DOTS / ECS——对纸牌消除小游戏过度设计

### 1.4 依赖管理与升级策略

**SDK 依赖分级**：

| 等级 | 描述 | 升级触发 | 升级流程 |
| :--- | :--- | :--- | :--- |
| L1 关键 | Unity、Firebase Core、Crashlytics | 仅安全补丁；或 Unity LTS 强制升级 | 创建分支、回归测试 30 关 + 阶段 1 完整 EditMode 测试套件、PR 合并 |
| L2 重要 | AdMob、GPGS、Unity Localization | 季度评估，新功能或重要修复才升 | 同 L1 但可省略部分回归 |
| L3 可选 | DOTween、TextMesh Pro、其他工具库 | 半年评估 | 简单测试即可 |

**Unity Package Manager 配置原则**：
* `Packages/manifest.json` 中所有依赖必须**精确版本号**（不使用 `latest`）
* 升级时手动编辑版本号，记录到 commit message
* 升级失败时回滚 manifest.json + Library 重建

**Asset Store 资源使用约束**：
* 优先 UPM 包；Asset Store 资源放在 `Assets/ThirdParty/{Vendor}/{PackageName}/` 下
* 必须保留原 License 文件
* 商用授权必须有书面证据（截图或邮件存档）

### 1.5 开发环境最低要求

| 项目 | 推荐配置 | 最低要求 |
| :--- | :--- | :--- |
| 操作系统 | macOS 14+ / Windows 11 | macOS 12 / Windows 10 |
| CPU | M2 / Ryzen 7 / i7 12 代 | M1 / Ryzen 5 / i5 10 代 |
| RAM | 32 GB | 16 GB |
| 存储 | 500 GB SSD 可用 | 200 GB SSD 可用 |
| Android 测试机 | 中端机 + 低端机各 1 | 至少 1 台中端机（≥ 4GB RAM） |
| Java JDK | OpenJDK 17 | OpenJDK 17 |
| Android SDK | Unity Hub 自动安装 | 同上 |

---

## 二、项目目录结构

```
Assets/
├── _Project/                   # 所有自有代码与资源（下划线开头排在最前）
│   ├── Art/                    # 美术资源
│   │   ├── Tiles/              # 牌面图案
│   │   ├── Themes/             # 主题：背景 + UI 颜色 + 配套素材
│   │   │   ├── Default/
│   │   │   ├── BambooMorning/
│   │   │   └── LakeSunset/
│   │   ├── UI/                 # 通用 UI 元素
│   │   └── Effects/            # 粒子、消除动画素材
│   ├── Audio/
│   │   ├── SFX/                # 音效
│   │   └── Ambience/           # 白噪音
│   ├── Fonts/                  # Noto Sans CJK + Inter + TMP Font Asset
│   ├── Levels/                 # 关卡数据（ScriptableObject）
│   │   ├── Curated/            # 30 个手工关卡
│   │   ├── Generated/          # 半自动生成池
│   │   └── DailyChallenge/     # 每日挑战独立池
│   ├── Localization/           # Unity Localization 字符串表
│   ├── Prefabs/
│   │   ├── Tile.prefab
│   │   ├── Board.prefab
│   │   └── UI/
│   ├── Scenes/
│   │   ├── 00_Boot.unity
│   │   ├── 01_Menu.unity
│   │   ├── 02_Game.unity
│   │   └── 03_Stats.unity
│   ├── Scripts/
│   │   ├── Core/               # 棋盘、规则、求解器、提示评分
│   │   ├── Data/               # 数据结构与持久化
│   │   ├── Services/           # AdMob / Firebase / GPGS / AI
│   │   ├── UI/                 # UI 控制器
│   │   ├── Stats/              # Mind Stats 模块
│   │   ├── Ai/                 # AI 模块（核心差异化）
│   │   ├── Localization/
│   │   └── Utils/
│   ├── Settings/               # ScriptableObject 配置
│   └── Tests/
│       ├── EditMode/
│       └── PlayMode/
├── Plugins/                    # 第三方 SDK（Firebase、AdMob、GPGS）
└── ThirdParty/                 # Asset Store 或 GitHub 第三方库

ProjectSettings/                # Unity 项目设置
Packages/manifest.json          # UPM 依赖清单
```

**规则**：
* `_Project/` 下所有路径都用 PascalCase
* 第三方资产保持原作者目录结构，不动
* 不在根目录散放任何文件
* `.gitignore` 排除：`Library/`、`Temp/`、`Logs/`、`UserSettings/`、`*.csproj`、`*.sln`、`Assets/StreamingAssets/google-services.json`（敏感配置）

**命名空间映射**：

```
Assets/_Project/Scripts/Core/        → FelixLiu.CalmTileMatch.Core
Assets/_Project/Scripts/Data/        → FelixLiu.CalmTileMatch.Data
Assets/_Project/Scripts/Services/    → FelixLiu.CalmTileMatch.Services
Assets/_Project/Scripts/UI/          → FelixLiu.CalmTileMatch.UI
Assets/_Project/Scripts/Stats/       → FelixLiu.CalmTileMatch.Stats
Assets/_Project/Scripts/Ai/          → FelixLiu.CalmTileMatch.Ai
Assets/_Project/Scripts/Localization/→ FelixLiu.CalmTileMatch.Localization
Assets/_Project/Scripts/Utils/       → FelixLiu.CalmTileMatch.Utils
```

> ⚠️ **占位命名说明**:`FelixLiu` 是当前的占位品牌名(原模板沿用前公司项目 `Heart`,已清理)。在阶段 2 末 / 阶段 3 初首次上传 Play Store **之前**,必须最终决定工作室/品牌名,并同步替换所有 C# namespace、Android `applicationId`(当前 `com.felixliu.calmtilematch`)、Firebase 应用记录、Unity Player Settings → Package Name。详见 §18 待定事项 #11。

每个目录添加一个 Assembly Definition 文件（`.asmdef`），强制控制跨模块依赖。Assembly 间依赖关系：

* `UI` → `Application` 层（不直接依赖 Core / Services）
* `Application` 层 → `Core` + `Services` + `Data`
* `Core` 不依赖任何其他模块（纯逻辑）
* `Services` 之间互不依赖
* `Ai` 仅依赖 `Core` + `Data`
* `Tests/EditMode` 可依赖任何模块

---

## 三、场景与状态机设计

### 3.1 场景流转

```
00_Boot
   │ 初始化 Firebase / 读取本地存档 / 加载语言 / 注册全局事件
   ▼
01_Menu （主菜单：开始 / 选关 / Mind Stats / 设置 / 关于）
   │ ◄────────────────────────────────────┐
   ▼                                       │
02_Game（游戏中）                          │
   │ 通关 / 退出 ───────────────────────────┤
   ▼                                       │
（结算面板覆盖在 02_Game 上）              │
   │ "返回主菜单"或"下一关" ────────────────┤
   ▼                                       │
（如选下一关：仍在 02_Game 重新加载棋盘）   │
                                           │
03_Stats ◄─ 从 01_Menu 进入 ───────────────┘
```

### 3.2 全局游戏状态机（单例 `GameStateManager`）

| 状态 | 含义 | 允许转入的状态 |
| :--- | :--- | :--- |
| `Booting` | 启动初始化中 | `MainMenu` |
| `MainMenu` | 主菜单 | `LevelLoading`、`ViewingStats`、`Booting`（系统重启） |
| `LevelLoading` | 关卡加载中 | `Playing`、`MainMenu`（取消） |
| `Playing` | 游戏进行中 | `Paused`、`LevelComplete`、`Quitting` |
| `Paused` | 暂停 | `Playing`、`Quitting`、`MainMenu` |
| `LevelComplete` | 通关结算 | `LevelLoading`（下一关）、`MainMenu` |
| `Quitting` | 主动退出 | `MainMenu` |
| `ViewingStats` | 浏览 Mind Stats | `MainMenu` |

**原则**：
* 状态转换集中在 `GameStateManager`，禁止散落在各 UI 控制器
* 任何非法转换（如 `Playing → Booting`）直接抛异常并上报 Crashlytics
* 状态转换通过事件总线广播（详见第九章），其他模块订阅并响应

### 3.3 启动序列详细时序

```
[App 启动]
    │
    ▼
00_Boot.Awake()
    ├─ 1. 创建 GameStateManager (Booting 状态)
    ├─ 2. 加载持久化设置 (locale、字号、AI 开关)
    ├─ 3. 应用设置：locale → Unity Localization；字号 → 应用 UI 缩放
    ├─ 4. 初始化 Firebase
    │    ├─ Firebase.InitializeAsync()
    │    ├─ Analytics SetCollectionEnabled(true)
    │    ├─ Crashlytics SetUserId(anonymous_device_id)
    │    └─ Remote Config FetchAndActivate (5 秒超时，失败用本地默认)
    ├─ 5. 加载本地存档
    │    ├─ 读取 SaveData JSON
    │    ├─ 检查 Version，必要时迁移
    │    └─ 写回 SaveData（如发生迁移）
    ├─ 6. 计算 ConsecutiveLoginDays（基于 LastLoginAt 与今日）
    ├─ 7. 初始化 AiService（注入 LocalAiProvider）
    ├─ 8. 触发 OnAppReady 事件
    │
    ▼
00_Boot.Start()
    └─ LoadScene(01_Menu)
    │
    ▼
01_Menu.Awake()
    ├─ 订阅相关事件
    ├─ 请求 AI 生成每日鼓励文案（异步）
    └─ 显示主菜单 UI
```

**性能约束**：从 `App 启动` 到 `01_Menu 首帧` ≤ 3 秒（中端机）。

### 3.4 场景间数据传递

* **禁止**通过静态变量直接传递场景间数据
* **必须**通过 `GameStateManager.TransitionContext`（带强类型上下文对象）
* 例：从 MainMenu 进 Game 时传递 `LevelId`、`Difficulty`、`IsDailyChallenge`

---

## 四、核心数据结构

### 4.1 关卡数据（ScriptableObject 推荐）

```
LevelData {
    string Id;                         // "L0001"，全球唯一，永不复用
    string NameKey;                    // 本地化键 "level.name.0001"
    LayoutType Layout;                 // Pyramid / Heart / Turtle / Circle / Word
    int TileCount;                     // 30-150
    Difficulty Difficulty;             // Easy / Standard / Mindful
    int RecommendedSeconds;            // 60-600
    bool SolverVerified;               // 上线前必须 true
    string ThemeRequired;              // "default" 或主题 ID
    bool IsDailyPool;                  // 是否进入每日挑战池
    TilePosition[] InitialLayout;      // 棋盘初始布局
    TileType[] TilePool;               // 牌池
    int RandomSeed;                    // 可复现的种子
    string CreatedAt;                  // ISO 8601 时间戳
    string Author;                     // 作者标识
}
```

**字段校验规则**：

| 字段 | 校验 |
| :--- | :--- |
| `Id` | 正则 `^L\d{4,6}$`，唯一性由编辑器工具保证 |
| `TileCount` | 必须为偶数（连连看要求成对） |
| `RecommendedSeconds` | ≥ 30，≤ 1800 |
| `SolverVerified` | 上传前必须为 `true`，否则禁止打包 |
| `InitialLayout.Length` | == `TileCount` |
| `TilePool` | 每种 TileType 出现次数为偶数 |

**编辑器工具**：在 `Assets/_Project/Editor/LevelValidator.cs`（不在本文档定义实现）提供菜单 "Tools/Validate All Levels"，扫描所有关卡 ScriptableObject，违反任何校验规则的报错。

### 4.2 本地存档（JSON，保存在 `Application.persistentDataPath`）

```
SaveData {
    Version: int (从 1 开始递增)
    PlayerProfile {
        CreatedAt: DateTime
        LastLoginAt: DateTime
        ConsecutiveLoginDays: int
        PreferredDifficulty: Difficulty
        AnonymousDeviceId: string  (本地哈希，不外传)
    }
    LevelProgress {
        HighestUnlockedLevel: string
        Completions: Map<levelId, CompletionRecord>
    }
    DailyChallenge {
        History: List<DailyChallengeRecord>
    }
    MindStats {
        DailyAggregates: List<DailyAggregate>
        WeeklyRecaps: List<WeeklyRecap>
        LifetimeCounts: { totalLevels, totalMatches, totalMinutes }
    }
    PlayerSkillProfile { ... 见 4.3 ... }
    Settings {
        MusicVolume: float (0.0-1.0)
        SfxVolume: float (0.0-1.0)
        AmbienceVolume: float (0.0-1.0)
        FontSizeScale: enum { Normal, Large, XLarge }
        ThemeName: string
        DarkMode: bool
        TimerVisible: bool
        HighContrastMode: bool
        LocaleCode: string ("en-US" / "es" / ...)
        AiFeaturesEnabled: {
            AdaptiveDifficulty: bool
            DailyEncouragement: bool
            SmartHint: bool
        }
    }
    Adverts {
        LastInterstitialAtLevel: int
        HasRemovedAds: bool
        RemovedAdsAt: DateTime?
    }
    Achievements {
        Unlocked: List<{ achievementId, unlockedAt }>
    }
    Theme {
        UnlockedThemes: List<string>
    }
}
```

**版本字段强制**：任何时候读取存档先检查 `Version`，按版本号走迁移函数。

**云同步策略**（阶段 2 加入）：
* 用 Google Play Games Services 的 `SavedGames` API
* 冲突判定：取本地与云端 `LevelProgress.Completions.Count` + `LifetimeCounts.totalLevels` 更大的版本
* 冲突时间相同但数据不同：弹窗让用户选择

### 4.3 PlayerSkillProfile（AI 自适应难度的数据基础）

这是 AI 模块的核心输入数据，**必须在阶段 1 就建好结构**，否则后期补成本极高。

```
PlayerSkillProfile {
    RecentGames: List<LevelCompleteEvent>  (最近 20 关滚动窗口)

    // 滚动计算的派生指标（每关结束后更新）
    SuccessRate: float                     (0.0-1.0)
    AvgRelativeTime: float                 (实际用时 / 推荐时长)
    HintUsageRate: float                   (平均每关提示次数 / 初始次数)
    UndoUsageRate: float                   (平均每关撤销次数 / 初始次数)
    ShuffleUsageRate: float                (平均每关重排次数 / 初始次数)
    AvgMoveIntervalMs: long                (平均每步反应时间，毫秒)
    ConsistencyScore: float                (反应时间稳定度，0.0-1.0)
    LongestStreakDays: int
    CurrentStreakDays: int

    // 派生综合指标
    SweetSpotScore: float                  (0.0-1.0，玩家舒适区评分)
    RecommendedDifficulty: Difficulty
    LastUpdatedAt: DateTime
}
```

**计算频率**：每次 `level_complete` 或 `level_quit` 事件触发后立即重新计算。
**存储位置**：本地存档独立 key，不进 `MindStats` 数据。

**字段计算规则**：

* `SuccessRate = 完成次数 / 进入次数`（最近 20 关）
* `AvgRelativeTime = avg(实际用时 / 关卡.RecommendedSeconds)`，clamp 到 [0.3, 3.0]
* `HintUsageRate = avg(本关用 hint 次数 / 3)`
* `ConsistencyScore = 1 - clamp(stddev(MoveIntervalMs) / avg(MoveIntervalMs), 0, 1)`
* `SweetSpotScore` 公式见第七章 7.3

### 4.4 Mind Stats 数据点定义

每次 `level_complete` 后写入一条事件到本地：

```
LevelCompleteEvent {
    DateTime CompletedAt;
    string LevelId;
    int DurationSeconds;
    int TileMatchCount;
    int HintsUsed;
    int UndosUsed;
    int ShufflesUsed;
    long AvgMoveIntervalMs;
    bool IsDailyChallenge;
}
```

每天 0:00 本地时间触发聚合任务，把当日所有事件汇总成一条 `DailyAggregate`，原始事件保留 30 天后删除。

```
DailyAggregate {
    DateOnly Date;
    int MinutesPlayed;
    int LevelsCompleted;
    int LevelsAttempted;
    long AvgReactionMs;
    int LongestSessionMinutes;
}

WeeklyRecap {
    int WeekNumber;       (ISO 8601 周序号)
    DateOnly WeekStartDate;
    int TotalMinutes;
    int TotalLevelsCompleted;
    int DaysActive;       (本周内活跃天数)
    int LongestStreakInWeek;
    float MinutesDeltaVsLastWeek;
    float LevelsDeltaVsLastWeek;
}
```

### 4.5 数据校验规则统一规范

所有持久化数据在读取和写入时必须经过校验：

**读取时校验（Defensive Reading）**：
* JSON 解析失败 → 备份原文件到 `corrupt_save_{timestamp}.json`，使用空 SaveData
* `Version` 字段缺失 → 视为 v0，启动迁移流程
* `Version` 高于代码支持 → 弹窗提示用户更新 APP（不能降级）
* 任何枚举字段值不在合法范围 → 使用默认值并记录到 Analytics
* 任何 float 字段 NaN / Infinity → 使用 0.0 兜底

**写入时校验**：
* 写入前先在临时文件 `save.json.tmp`，写入成功后原子重命名为 `save.json`
* 写入失败不破坏原存档（不删除原文件直到新文件写成功）

### 4.6 存档版本迁移策略

**约定**：每次存档结构发生**非向后兼容**变更时，`Version` 字段 +1。

**迁移函数命名约定**：
* `MigrateFromV1ToV2(SaveData)` — 处理 v1 → v2 的具体字段调整
* 每个版本的迁移函数独立，不依赖更早或更晚的迁移

**迁移流程**：

```
读取存档 → 检查 currentVersion
    if currentVersion == latestVersion: 直接使用
    elif currentVersion < latestVersion:
        for v in [currentVersion + 1 .. latestVersion]:
            data = ApplyMigration(data, v)
        data.Version = latestVersion
        SaveAtomic(data)
    elif currentVersion > latestVersion:
        提示"请更新 APP"，禁止进入游戏
```

**强制规则**：阶段 1 的版本是 v1；任何后续版本变更必须在 commit message 中注明 "SAVE_DATA_MIGRATION"，便于代码审查时注意。

### 4.7 数据序列化与反序列化规则

* 使用 Unity 内置 `JsonUtility` 或 `Newtonsoft.Json`（推荐后者，对枚举、字典支持更好）
* DateTime 一律用 ISO 8601 字符串（`2026-05-26T13:00:00Z`），UTC 时区
* 枚举序列化为字符串名称（不用数字，避免重排序时数据错乱）
* 浮点数限精度到小数点后 4 位

---

## 五、模块划分与职责边界

### 5.1 分层架构图

```
┌─────────────────────────────────────────────────────┐
│                  UI 层（Unity UI）                   │
│   各 Scene 的页面控制器，只负责渲染与转发用户输入   │
└─────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────┐
│                应用层（Application）                 │
│  GameStateManager / LevelController / StatsController│
└─────────────────────────────────────────────────────┘
              │                       │
              ▼                       ▼
┌──────────────────────┐    ┌──────────────────────┐
│   核心层（Core）     │    │   服务层（Services） │
│  BoardLogic          │    │  AdService           │
│  TileMatchRules      │    │  AnalyticsService    │
│  LevelSolver         │    │  CrashService        │
│  HintScoringEngine   │    │  CloudSaveService    │
│  AdaptiveDifficulty  │    │  RemoteConfigService │
│  纯逻辑，无 Unity 依赖│    │  LocalizationService │
│  （可单元测试）       │    │  IapService          │
└──────────────────────┘    │  AiService           │
                            └──────────────────────┘
                                      │
                                      ▼
                            ┌──────────────────────┐
                            │ AI 层（详见第七章） │
                            │ IAiService 接口      │
                            │ ├─ LocalAiProvider  │ ← MVP 默认
                            │ ├─ OnDeviceLlmProvider │ ← 高端机增强
                            │ └─ CloudLlmProvider  │ ← 预留扩展
                            └──────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────┐
│                  数据层（Data）                      │
│  SaveDataRepository / LevelRepository / SettingsRepo │
└─────────────────────────────────────────────────────┘
```

**关键边界规则**：

* **Core 层不引用 `UnityEngine.UI` / `UnityEngine.SceneManager`**——核心逻辑可在 EditMode 测试里跑
* **Services 层只暴露接口**——`IAdService`、`IAnalyticsService` 等，便于 mock 测试
* **UI 层不直接调用 Services**——通过应用层中转
* **数据持久化只在 Data 层**——其他层禁止直接读写文件
* **任何修改用户状态的方法都有明确的事件通知**——避免 UI 与逻辑层不同步

### 5.2 服务接口契约总览

下面定义所有 `Services` 层接口的方法签名与契约。具体实现不在本文档定义。

#### 5.2.1 IAdService

```
IAdService {
    // 初始化（需在 UMP 同意管理完成后调用）
    Task<bool> InitializeAsync(CancellationToken ct);

    // 激励视频
    Task<bool> LoadRewardedAdAsync();              // 预加载，返回是否加载成功
    bool IsRewardedAdReady { get; }
    Task<AdResult> ShowRewardedAdAsync(string placement);
        // placement 例: "hint_refill"、"undo_refill"、"shuffle_refill"
        // 返回 AdResult { bool Earned, AdError? Error }

    // 插屏
    Task<bool> LoadInterstitialAsync();
    bool IsInterstitialReady { get; }
    Task<bool> ShowInterstitialAsync(string placement);
        // placement 例: "level_complete"

    // 通用
    bool IsAdvertisingAllowed { get; }      // 用户是否同意广告 / 是否购买去广告
    event Action<AdEvent> OnAdEvent;        // 广告生命周期事件
}
```

**契约约束**：
* 所有 `Show*Async` 必须有 30 秒超时；超时返回失败
* 用户取消观看激励视频时 `AdResult.Earned = false`，不算错误
* `IsAdvertisingAllowed = false` 时所有 Load/Show 直接返回 false

#### 5.2.2 IAnalyticsService

```
IAnalyticsService {
    // 用户属性
    void SetUserProperty(string key, string value);

    // 事件日志（统一入口）
    void LogEvent(string eventName, IReadOnlyDictionary<string, object> parameters);

    // 便捷方法（封装常用事件）
    void LogLevelStart(string levelId, Difficulty difficulty, bool isDailyChallenge);
    void LogLevelComplete(LevelCompleteEvent eventData);
    void LogLevelQuit(string levelId, int tilesRemaining, int durationSeconds);
    void LogAiEvent(string aiEventName, IReadOnlyDictionary<string, object> parameters);
}
```

**契约约束**：
* 所有事件名必须在 `AnalyticsEvents` 常量类中预定义（编译时检查拼写错误）
* 任何字段值长度 > 100 字符自动截断
* 离线时事件队列暂存本地，下次启动联网时上报

#### 5.2.3 ICloudSaveService

```
ICloudSaveService {
    Task<bool> SignInAsync(CancellationToken ct);
    bool IsSignedIn { get; }

    Task<CloudSaveResult> UploadAsync(SaveData data, CancellationToken ct);
    Task<CloudSaveResult> DownloadAsync(CancellationToken ct);
        // 返回 { SaveData? Data, ConflictKind? Conflict, Error? Error }

    Task<bool> ResolveConflictAsync(SaveData chosen, CancellationToken ct);

    event Action<CloudSaveEvent> OnEvent;
}
```

**契约约束**：
* 所有方法必须超时保护（建议 10 秒）
* 不阻塞主线程；UI 显示加载提示
* 任何错误必须可降级到本地存档

#### 5.2.4 IRemoteConfigService

```
IRemoteConfigService {
    Task<bool> FetchAndActivateAsync(TimeSpan timeout);

    string GetString(string key, string defaultValue);
    bool   GetBool(string key, bool defaultValue);
    long   GetLong(string key, long defaultValue);
    double GetDouble(string key, double defaultValue);

    event Action OnConfigUpdated;
}
```

**契约约束**：
* `FetchAndActivateAsync` 超时返回 false，调用方使用 default
* 应用启动后必须在 5 秒内完成首次拉取（成功或失败）
* 不在主线程阻塞超过 16ms

#### 5.2.5 IIapService

```
IIapService {
    Task<bool> InitializeAsync();
    bool IsInitialized { get; }

    Task<PurchaseResult> PurchaseAsync(string sku);
    Task<bool> RestorePurchasesAsync();

    bool IsPurchased(string sku);

    event Action<PurchaseEvent> OnPurchase;
}
```

**契约约束**：
* SKU 列表在 `IapSkus` 常量类预定义
* 购买结果必须本地持久化（不依赖 Google Play 实时查询）
* "恢复购买"必须在设置页显式入口

#### 5.2.6 ILocalizationService

```
ILocalizationService {
    string CurrentLocaleCode { get; }
    IReadOnlyList<string> AvailableLocales { get; }

    Task<bool> SetLocaleAsync(string localeCode);

    string GetString(string key);
    string GetString(string key, IReadOnlyDictionary<string, object> args);
        // 支持 {name} 占位符替换

    event Action<string> OnLocaleChanged;
}
```

**契约约束**：
* `GetString` 找不到 key 时返回 `[MISSING: {key}]`（调试用），同时记录 Analytics
* locale 切换可能需要重启场景生效（UI 层处理）

#### 5.2.7 IAiService （详见第七章）

### 5.3 应用层职责

| 类 | 职责 |
| :--- | :--- |
| `GameStateManager` | 全局游戏状态机，状态转换的唯一入口 |
| `LevelController` | 关卡生命周期：加载、开始、提示、撤销、重排、通关、退出 |
| `StatsController` | Mind Stats 数据计算、聚合、周报生成 |
| `MenuController` | 主菜单交互转发 |
| `BootController` | 启动初始化（仅 00_Boot 场景使用） |

**强制约定**：应用层不直接持有 SDK 对象，只通过 `IXxxService` 接口调用。

### 5.4 依赖注入与服务定位

阶段 1 使用简单的**服务定位器模式**（ServiceLocator），不引入复杂 DI 框架。

* 单例容器 `ServiceLocator.Register<TInterface>(TImplementation)`
* `00_Boot` 启动时注册所有 Services
* 调用方通过 `ServiceLocator.Get<IAdService>()` 获取
* EditMode 测试中可替换为 mock 实现

**禁止使用** Zenject / VContainer 等重型 DI 框架（对纸牌消除小游戏过度设计）。

---

## 六、SDK 接入规范

### 6.1 Firebase 接入要点（阶段 1）

* 在 `00_Boot` 场景的 `Awake()` 中初始化，确保所有后续场景都已就绪
* Analytics 事件通过 `AnalyticsService.LogEvent()` 单一入口发送，禁止直接调 `FirebaseAnalytics.LogEvent`
* 事件名常量集中定义在 `AnalyticsEvents.cs`
* Remote Config 在启动时拉取，5 秒超时；获取失败用本地默认值兜底
* Crashlytics 在初始化后立即调用 `SetUserId` 写入设备级匿名 ID

**初始化失败处理**：
* Firebase 总初始化失败 → 应用继续运行，Analytics / Crashlytics / RemoteConfig 全部走空实现
* 单项失败 → 仅该项走空实现

### 6.2 AdMob 接入要点（阶段 2）

* 单独的 `AdService` 单例，封装激励视频和插屏的加载与展示
* 激励视频：进入主菜单时预加载，使用后立刻预加载下一次
* 插屏：每完成 N 关后展示（N 来自 Remote Config）
* **必须先接 UMP 同意管理**，未拿到同意前不请求广告
* 所有广告事件都通过 `AnalyticsService` 记录到 Firebase（不直接依赖 AdMob 自带统计）
* 测试期间用 Google 官方测试广告 ID，上线前替换

### 6.3 Google Play Games Services 接入要点（阶段 2）

* 玩家无需登录也能玩 —— GPGS 是可选功能，不阻塞核心循环
* 首次进入主菜单时静默尝试登录，失败不弹错
* 用户主动点击 "云同步" 或解锁第一个成就时再提示登录
* 云存档冲突时取本地与云端 "通关数更多" 的版本
* 排行榜功能在阶段 3 才开放

### 6.4 服务初始化时序图

```
00_Boot.Awake()
    │
    ├─[同步]─ 创建 ServiceLocator
    │
    ├─[异步]─ Firebase.InitializeAsync()
    │           │
    │           ├─ Success → RegisterAnalyticsService(real)
    │           │            RegisterCrashService(real)
    │           │            RegisterRemoteConfigService(real)
    │           │
    │           └─ Failure → RegisterAnalyticsService(null impl)
    │                        RegisterCrashService(null impl)
    │                        RegisterRemoteConfigService(null impl)
    │                        Log warning to console
    │
    ├─[同步]─ RegisterLocalizationService(real, with cached locale)
    │
    ├─[异步]─ RemoteConfig.FetchAndActivateAsync(5s)
    │           ├─ Success → 用远程值
    │           └─ Timeout → 用本地默认值
    │
    ├─[同步]─ RegisterAiService(LocalAiProvider)
    │
    ├─[条件]─ 若阶段 2+:
    │           RegisterAdService(real)
    │           RegisterIapService(real)
    │           RegisterCloudSaveService(real)
    │
    └─[同步]─ 触发 OnAllServicesReady 事件
            LoadScene(01_Menu)
```

### 6.5 SDK 版本升级流程

1. 在 dev 分支升级 SDK 版本（修改 `manifest.json`）
2. 跑 EditMode 测试套件 + 手动跑通 30 关
3. 在低端真机上跑通启动 + 主菜单 + 5 关游戏
4. 观察 Crashlytics 后台 24 小时无新增崩溃
5. 合并到 main，打 tag

---

## 七、AI 玩法架构（核心差异化）

### 7.1 设计原则

1. **AI 是一等公民**，不是后期附加：阶段 1 就嵌入架构
2. **MVP 全部本地实现**，无 API key、无服务器、无月成本
3. **接口可插拔**：`IAiService` 统一接口，Provider 可热替换
4. **能力降级**：高端机有端侧 LLM 时启用更丰富文案，低端机保留全部核心功能
5. **用户可关**：所有 AI 功能都在设置中可关闭
6. **隐私优先**：MVP 中所有 AI 推理在本地完成，不向任何外部 API 发送用户数据

### 7.2 IAiService 接口契约

```
IAiService {
    // 自适应难度：根据玩家技能档案推荐下一关
    Task<DifficultyRecommendation> RecommendNextLevelAsync(
        PlayerSkillProfile profile,
        LevelHistory history,
        CancellationToken ct
    );

    // 个性化每日鼓励：主菜单首次打开时的问候
    Task<EncouragementMessage> GenerateDailyEncouragementAsync(
        PlayerSkillProfile profile,
        DateTime now,
        string localeCode,
        CancellationToken ct
    );

    // 智能提示推理：返回推荐匹配 + 推理说明
    Task<SmartHintResult> ComputeSmartHintAsync(
        BoardState board,
        string localeCode,
        CancellationToken ct
    );

    // Provider 元数据
    AiProviderType ProviderType { get; }
    bool IsAvailable { get; }
}

DifficultyRecommendation {
    Difficulty Difficulty;
    List<string> CandidateLevelIds;
    string ReasonKey;     // 本地化键
    float SweetSpotScore;
}

EncouragementMessage {
    string TemplateId;
    string Text;          // 已填充变量的最终文案
    Dictionary<string, string> ContextSummary;  // 埋点用
}

SmartHintResult {
    TilePosition[] RecommendedMatch;  // 长度 2
    string ReasonKey;     // 本地化键
    float Score;
    int UnblockedCount;
}
```

**调用方约定**：
* 所有调用都是 async，返回 Task
* 所有调用必须有超时保护（推荐 2 秒）和默认值兜底
* AI 失败不阻塞游戏，UI 退化到传统体验

### 7.3 玩法 1：自适应难度 AI 完整伪代码

**LocalAiProvider.RecommendNextLevelAsync**：

```
输入：profile (PlayerSkillProfile), history (LevelHistory)
输出：DifficultyRecommendation

步骤：

1. 计算各分量评分（每项 0.0-1.0）：
   successScore = profile.SuccessRate

   timeScore = 1.0 - abs(profile.AvgRelativeTime - 1.0) / 1.0
   // AvgRelativeTime 越接近 1.0（推荐时长），评分越高

   hintScore = 1.0 - profile.HintUsageRate
   undoScore = 1.0 - profile.UndoUsageRate

   consistencyScore = profile.ConsistencyScore

2. 加权求和：
   SweetSpotScore = successScore * 0.30
                  + timeScore * 0.20
                  + hintScore * 0.20
                  + undoScore * 0.15
                  + consistencyScore * 0.15

3. 难度映射：
   if SweetSpotScore > 0.75: difficulty = Mindful
   elif SweetSpotScore > 0.45: difficulty = Standard
   else: difficulty = Easy

4. 候选关卡：
   pool = LevelRepository.GetByDifficulty(difficulty)
   recentlyPlayed = history.LastNLevelIds(5)
   candidates = pool.Filter(l => !recentlyPlayed.Contains(l.Id))
   pick 3 candidates randomly (with consistent seed for same skill profile)

5. 理由 key：
   if SweetSpotScore > 0.75: "ai.diff.reason.confident"
   elif SweetSpotScore > 0.45: "ai.diff.reason.steady"
   else: "ai.diff.reason.gentle"

6. 返回 DifficultyRecommendation
```

**权重在 Remote Config 中可调**（默认值见 6.4 表）：
* `ai_weight_success` (default 0.30)
* `ai_weight_time` (default 0.20)
* `ai_weight_hint` (default 0.20)
* `ai_weight_undo` (default 0.15)
* `ai_weight_consistency` (default 0.15)

**边界条件**：
* 玩家累计完成 < 5 关时：返回固定 Easy 难度（数据不足）
* SweetSpotScore 计算结果 NaN：用 0.5 兜底
* 候选关卡池为空：使用默认池

**复杂度**：O(N)，N = 最近游戏数（20），可忽略不计。

### 7.4 玩法 2：个性化每日鼓励完整伪代码

**LocalAiProvider.GenerateDailyEncouragementAsync**：

```
输入：profile, now (DateTime), localeCode
输出：EncouragementMessage

步骤：

1. 构建上下文：
   ctx = {
     timeOfDay: (now.Hour < 11 ? Morning :
                 now.Hour < 17 ? Afternoon :
                 now.Hour < 21 ? Evening : Night),
     streakDays: profile.CurrentStreakDays,
     yesterdayMinutes: GetYesterdayMinutes(),
     weekTrend: CompareWeekToLastWeek(),  // Up / Down / Flat
     totalLifetimeLevels: profile.LifetimeCounts.totalLevels,
     isFirstTimeToday: IsFirstAppOpenToday(),
     lastSessionFelt: InferFromUndoAndQuitRate(profile.RecentGames)
       // Sweet / Frustrated / Neutral
   }

2. 选模板族：
   templateGroup = MatchTemplateGroup(ctx)
   // 例: ctx.timeOfDay=Morning + ctx.streakDays >= 7
   //     → templateGroup = "morning_streak_long"

3. 从该族选具体模板（加权随机）：
   template = WeightedRandomPick(templateGroup, seed: today.DayOfYear)
   // 使用日期种子保证同一天显示同一句

4. 填充变量：
   text = template.Pattern
     .Replace("{streak_days}", ctx.streakDays.ToString())
     .Replace("{greeting_token}", profile.NicknameOrDefault)
     .Replace("{yesterday_minutes}", ctx.yesterdayMinutes.ToString())

5. 红线检查（强制）：
   if ContainsBannedWords(text):
     log to Analytics as "ai_banned_word_caught"
     return fallback template

6. 返回 EncouragementMessage
```

**模板族示例**（英文 locale）：

| 模板族 ID | 触发条件 | 示例 |
| :--- | :--- | :--- |
| `morning_first_time` | morning + isFirstTimeToday | "Good morning. Take your time today." |
| `morning_streak_long` | morning + streakDays >= 7 | "Day {streak_days}, still showing up. That counts." |
| `evening_brief` | evening + yesterdayMinutes < 10 | "Just a few minutes? That's plenty." |
| `weekend_relax` | (Sat/Sun) + isFirstTimeToday | "Slow weekend. Let's match a few tiles." |
| `frustrated_comeback` | lastSessionFelt == Frustrated | "Yesterday was a tough one. Today's a fresh start." |
| `default` | 所有其他情况 | "Welcome back." |

**模板存储**：`Assets/_Project/Localization/Encouragement/{locale}.json`，每个 locale 50-100 个模板，**每个都经过人工审核禁词**。

**禁词列表**：固定常量数组，包含 "improve cognitive"、"prevent dementia"、"clinically proven" 等。

### 7.5 玩法 3：智能提示推理完整伪代码

**LocalAiProvider.ComputeSmartHintAsync**：

```
输入：board (BoardState), localeCode
输出：SmartHintResult

步骤：

1. 枚举所有可消除的牌对：
   candidates = []
   for each pair (a, b) in board.MatchablePairs():
     candidates.Add({ a, b })

2. 对每个候选评分：
   for each c in candidates:
     unblockedCount = SimulateRemoveAndCountUnblocked(board, c.a, c.b)
     deadEndAvoidance = CheckIfRemovesPotentialDeadEnd(board, c.a, c.b) ? 1 : 0
     cascadePotential = SimulateCascadeChainLength(board, c.a, c.b)
     jitter = Random(seed: board.HashCode) * 0.1
     c.Score = unblockedCount * 3
             + deadEndAvoidance * 5
             + cascadePotential * 2
             - jitter

3. 选最高分：
   best = candidates.MaxBy(c => c.Score)

4. 生成理由 key：
   if best.UnblockedCount >= 3: reasonKey = "ai.hint.reason.unblock_many"
   elif best.DeadEndAvoidance: reasonKey = "ai.hint.reason.avoid_dead_end"
   elif best.CascadePotential >= 2: reasonKey = "ai.hint.reason.cascade"
   else: reasonKey = "ai.hint.reason.safe_pick"

5. 返回 SmartHintResult
```

**性能要求**：单次推理 < 100ms（60 张牌规模）。

**性能优化策略**：
* `MatchablePairs()` 缓存结果，棋盘变化时失效
* `SimulateRemoveAndCountUnblocked` 不真的修改棋盘，用 dry-run 逻辑

**理由本地化文案**（英文示例）：

| Reason Key | Text |
| :--- | :--- |
| `ai.hint.reason.unblock_many` | "Pick these — they free {n} tiles below." |
| `ai.hint.reason.avoid_dead_end` | "These keep your path open." |
| `ai.hint.reason.cascade` | "A small chain reaction starts here." |
| `ai.hint.reason.safe_pick` | "A steady choice." |

### 7.6 端侧 LLM 增强（阶段 3+，可选）

当检测到设备具备端侧 LLM 能力时，**仅对玩法 2（每日鼓励）和未来的 Mind Stats 周报叙事**使用端侧 LLM 提升文案质量。

**检测逻辑**：

```
DeviceCapability.HasOnDeviceLlm =
  (Platform == Android && Android.OS.Build.VERSION.SDK_INT >= 34
     && HasGeminiNanoSupport()) ||
  (Platform == iOS && OperatingSystem.IsIOSVersionAtLeast(18)
     && HasAppleIntelligenceSupport())
```

**实现策略**：`OnDeviceLlmProvider` 继承自 `LocalAiProvider`，仅覆盖 `GenerateDailyEncouragementAsync`。其他方法走父类实现。

**回退策略**：
* 检测失败 → 使用 `LocalAiProvider` 实现
* LLM 调用超时（> 2 秒）→ 使用模板
* LLM 输出含禁词 → 使用模板

### 7.7 云端 LLM 预留接口（阶段 4+，目前不实现）

**架构上保留扩展能力，但 MVP 不需要 API key、不需要服务器、不需要付费**。

**预留方式**：
* `IAiService` 接口已定义，未来新增 `CloudLlmProvider` 实现类即可
* 配置开关 `Remote Config: ai_provider_preference`，默认值 `local`
* 数据上行格式预留：`PlayerSkillProfile` 已是脱敏的统计数据

**未来如要启用云端 LLM 需要追加的工作**：
1. 自建轻量后端（推荐 Cloudflare Workers + KV）
2. 后端代理 LLM API，保护 API key
3. 后端做速率限制和缓存
4. 客户端实现 `CloudLlmProvider`，签名认证 + 错误降级到本地

### 7.8 AI 模块的埋点扩展

新增 Firebase 事件（阶段 1 加入）：

| 事件名 | 触发时机 | 关键参数 |
| :--- | :--- | :--- |
| `ai_difficulty_recommended` | 推荐下一关时 | `sweet_spot_score`、`recommended_difficulty` |
| `ai_difficulty_accepted` | 用户接受推荐 | `recommended_difficulty` |
| `ai_difficulty_overridden` | 用户手动选了别的难度 | `recommended_difficulty`、`chosen_difficulty` |
| `ai_encouragement_shown` | 每日鼓励展示 | `template_id`、`context_summary` |
| `ai_smart_hint_used` | 用户用了智能提示 | `unblocked_count`、`hint_score`、`reason_key` |
| `ai_feature_toggled` | 用户在设置里开关 AI | `feature_name`、`new_state` |
| `ai_banned_word_caught` | 模板输出被禁词过滤拦截 | `template_id` |
| `ai_inference_timeout` | AI 推理超时 | `method_name`、`elapsed_ms` |

### 7.9 AI 模块的可关闭性

* 设置页面提供 "AI 辅助" 总开关（默认开）
* 总开关下细分："自适应难度"、"个性化鼓励"、"智能提示" 分别可关
* 关闭时：回退到固定难度、固定问候语、传统高亮提示
* 关闭状态写入 Analytics（`ai_feature_toggled` 事件），用于后续判断 AI 价值

### 7.10 AI 玩法的整体路线图（重要,贯穿阶段 1-4）

> 本节锁定**所有 AI 玩法的优先级和阶段归属**,是 AI 玩法的"宪法"。任何 AI 功能要加进来,先对照本节决定阶段。

#### 7.10.1 设计原则（再次强调）

1. **AI 是基础设施,不是卖点标签**——App 内永远不出现 "AI" 字眼,用户通过体验感受到
2. **零服务器、零 API 费用是 MVP 硬约束**——任何需要云端 LLM 调用的功能必须放到阶段 4+ 并配套付费墙
3. **差异化靠"反思类(Reflection)"功能**——竞品(Vita Mahjong 等)都没有,且健康感品牌契合
4. **用户面"看不见的 AI"性价比最高**——自适应难度 / 智能提示 / 适应性环境音

#### 7.10.2 已确认的 4 阶段路线图

**阶段 1 MVP**（用户看不见的 3 个本地 AI）

| 功能 | 状态 | 实现 |
| :--- | :--- | :--- |
| Adaptive Difficulty 自适应难度 | ✅ 已实现 | SweetSpotScore 加权公式 |
| Daily Encouragement 每日鼓励 | ✅ 已实现 | 8 个模板族 |
| Smart Hint Reasoning 智能提示推理 | ✅ 已实现 | 评分算法 + 推理气泡 |

**体验感受**: "这个游戏好像懂我"。

**阶段 2 Closed Testing**（加入 Reflection 第一波 + 隐形音乐适应）

| 功能 | 描述 | 实现要点 |
| :--- | :--- | :--- |
| 🌿 **Weekly Garden 周报** | 周日 / 周一首次打开自动推送本周诗意回顾 | 模板引擎,完全本地,可分享图卡 |
| 🎵 **Adaptive Ambient 适应性音乐** | 检测连续撤销 / 退出多时,自动切换更舒缓白噪音 | 本地规则引擎,无用户感知 |

**体验感受**: "这游戏在陪我度过这一周"。

**阶段 3 公开发布前后**（Reflection 第二波 + 个性化关卡 + 风格洞察）

| 功能 | 描述 | 实现要点 |
| :--- | :--- | :--- |
| 📅 **Monthly Compass 月度反思** | 每月初推送月度反思卡 | 同 Weekly Garden,数据范围 30 天 |
| 🎁 **Personal Daily Challenge** | 每日为每个玩家生成专属关卡 | 本地关卡生成器 + 求解器验证 |
| 🌸 **Style Insights 游戏人格** | 玩 30 关后识别"游戏风格人格"(The Methodical / The Quick / The Patient / The Strategic / The Explorer) | 本地分类规则,Mind Stats 显示 |

**体验感受**: "这游戏越来越像为我量身定做的"。

**阶段 4+ 锦上添花**（V1.0 + 1 个月后,数据达标启动）

| 功能 | 描述 | 前置条件 |
| :--- | :--- | :--- |
| 📖 **Yearly Story 年度回顾** | 每年 12 月底推送年度回顾,类似 Spotify Wrapped | 用户累计游玩 ≥ 6 个月数据 |
| 端侧 LLM 文案升级 | 高端机用 Gemini Nano / Apple Intelligence 生成更生动文案 | 设备能力检测通过 |
| 🎁 **Gift Mode 送关给朋友** | 生成专属关卡 + 寄语,通过深链路分享 | 需自建轻量后端(Cloudflare Workers) |

#### 7.10.3 永远不做清单

以下功能讨论过但**架构上拒绝**,避免未来诱惑:

* ❌ **AI 语音陪伴**——需要云端 TTS,月成本高;对中老年价值未验证
* ❌ **AI 自定义图像主题**——图像生成成本高、质量不可控
* ❌ **AI 对话陪伴 / 聊天**——云端 LLM 月成本爆炸,无可持续收入支撑
* ❌ **云端 LLM 对所有用户开放**——必须是付费订阅功能或不做

#### 7.10.4 营销叙事(对外可讲的故事)

把上述路线图浓缩成对外讲法,**不直接说"AI"**:

> *"A relaxing Mahjong that learns your rhythm.*
>
> *Every level fits your pace. Every Sunday, a quiet reflection of your week.*
> *Every day, a puzzle made for you alone.*
>
> *No ads in the way. No timers. No pressure.*
> *Just you, the tiles, and a few mindful minutes."*

关键词映射:
* "learns your rhythm" → Adaptive Difficulty
* "quiet reflection of your week" → Weekly Garden
* "made for you alone" → Personal Daily Challenge
* "mindful minutes" → Mind Stats 模块

#### 7.10.5 决策日志

| 决策 | 日期 | 备注 |
| :--- | :--- | :--- |
| 去掉游戏内"AI"字样,改为体验感受式呈现 | 2026-05-26 | 用户测试反馈触发,品牌定位强调健康感 |
| Weekly Garden 提前到阶段 2 实装 | 2026-05-26 | 替代原阶段 3 的"AI 周报叙事";作为核心差异化 |
| 砍掉 AI 语音陪伴 / 对话陪伴 / 自定义图像主题 | 2026-05-26 | 成本风险与品牌定位冲突 |

### 7.11 AI 模块单元测试规范

**EditMode 测试用例（阶段 1 必须）**：

| 测试用例 | 覆盖目标 | 验收 |
| :--- | :--- | :--- |
| `SweetSpotScore_AllZero_ReturnsLowDifficulty` | 完全新手数据 → Easy | 通过 |
| `SweetSpotScore_HighSuccess_ReturnsHighDifficulty` | 成绩好 → Mindful | 通过 |
| `SweetSpotScore_NaN_HandledGracefully` | 异常数据兜底 | 通过 |
| `EncouragementTemplate_BannedWord_Filtered` | 禁词拦截 | 通过 |
| `SmartHint_EmptyBoard_ReturnsEmpty` | 边界情况 | 通过 |
| `SmartHint_SinglePair_ReturnsThatPair` | 单选无脑选 | 通过 |
| `SmartHint_Performance_Under100ms` | 性能 | 60 牌 < 100ms |
| `AiService_Timeout_FallsBackToDefault` | 超时降级 | 返回默认值 |

---

## 八、百万日活规模化考量

> 这一节专门回答：**当前架构能不能、如何低成本地撑到 100 万日活？**

### 8.1 已经天然可扩展的能力（确认清单）

下列能力即使日活百万也几乎零成本：

* Firebase Analytics（Spark 档无上限）
* Firebase Crashlytics
* Firebase Remote Config
* Firebase A/B Testing
* Google Play Games Services 云存档 / 成就 / 排行榜
* AdMob（无上限，反而是收入端）
* 本地 AI（100% 客户端推理）
* Unity Localization 静态打包

**预估在 100 万日活下的运维基础成本：< $5 / 月**。

### 8.2 阶段 1 必须预留的扩展点

| 扩展点 | 设计要求 |
| :--- | :--- |
| 关卡 ID 全球唯一字符串 | `L0001` 等，永远不复用 |
| Daily Challenge 日期种子 | 用 **UTC 0 点**统一日期（不依赖本地时区） |
| 存档版本号严格管理 | `SaveData.Version` 必填，迁移代码必有 |
| 匿名设备 ID | `SystemInfo.deviceUniqueIdentifier` 哈希，仅本地不上传 |
| 事件参数含 cohort 字段 | `install_week`、`days_since_install` |
| 命名空间预留 | `FelixLiu.CalmTileMatch.*` |

### 8.3 病毒机制架构位置（阶段 2-3 实现，接口预留）

```
ShareCardGenerator（图片分享卡片生成器）
├── 输入：Mind Stats 周报 / 每日挑战成绩 / 主题解锁通知
├── 输出：1080×1920 的分享图片
└── 调用方：Mind Stats 周报弹窗 / 通关结算页

DeepLinkHandler（深链路处理）
├── 处理 cttm://app/level/L0042 → 直接跳转
├── 处理 cttm://app/invite/CODE → 邀请绑定
└── 阶段 1 仅做结构，阶段 3 接入

ReferralRepository（邀请关系存储）
├── 字段：invitedBy (anon ID), invitedAt
└── 仅本地存储
```

### 8.4 客服与反馈通道（零成本起步）

**阶段 1**：
* 嵌入式 FAQ：`Assets/_Project/Localization/Faq.md`（静态打包，按 locale）
* "联系我们" 按钮：`mailto:` 兜底

**阶段 2-3**：
* 应用内反馈表单
* "评分应用" 快捷入口

**阶段 4+ 可选**：
* 集成第三方客服（Intercom 免费档、Zoho Desk 免费档）

### 8.5 资源远程更新（阶段 2 接入 Addressables）

* 阶段 1：所有资源本地打包
* 阶段 2：主题资源迁移到 Addressables，默认本地 1 套
* 阶段 3：新增关卡包可远程更新
* 托管：Cloudflare R2（$0.015/GB 存储，出口流量免费）

**保底原则**：任何远程资源加载失败必须有本地默认值兜底。

### 8.6 反作弊与异常检测基线

| 风险 | 检测 | 处理 |
| :--- | :--- | :--- |
| 排行榜异常分数 | 用时不能短于求解器物理极限 | 客户端预校验，异常不上报 |
| 广告点击作弊 | AdMob 内置反作弊 | 关注 invalid traffic |
| 存档篡改 | 不加密，但排行榜接受时合理性校验 | 异常拒绝并记录 |
| 假用户（自动化） | 检测 Emulator / Magisk | 仅埋点不阻断 |

### 8.7 成本上限警戒线（强制纪律）

| 月度成本档位 | 决策标准 |
| :--- | :--- |
| < $50 / 月 | 直接可上 |
| $50 - 200 / 月 | 必须有明确预期 ROI 才上 |
| > $200 / 月 | 必须先做 A/B 测试验证，无证据一律拒绝 |
| > $500 / 月 | 必须配套付费墙或订阅 |

**触发自动关闭**：任何受 Remote Config 控制的功能，在 Firebase 后台一键关闭后客户端必须能优雅降级。

### 8.8 走向百万日活的真正瓶颈（非工程）

1. **ASO**：海外应用商店关键词竞争激烈
2. **病毒系数 K-factor**：产品必须有让用户主动分享的动力
3. **首次留存**：60 秒内必须让用户感受到差异化
4. **多语言深度本地化**：不是机翻
5. **持续内容更新**：需要内容生产线
6. **网红与媒体覆盖**：AI 玩法是潜在的内容钩子

---

## 九、事件总线与消息契约

### 9.1 EventBus 设计原则

* **单向广播**：发布方不知道有几个订阅方
* **类型安全**：每个事件是一个独立的 C# class / struct
* **同步分发**：默认同步分发（避免乱序问题），异步处理由订阅方决定
* **生命周期管理**：订阅方在 OnDestroy 时必须解订阅

**EventBus 接口契约**：

```
IEventBus {
    void Publish<TEvent>(TEvent eventData) where TEvent : IGameEvent;
    void Subscribe<TEvent>(Action<TEvent> handler) where TEvent : IGameEvent;
    void Unsubscribe<TEvent>(Action<TEvent> handler) where TEvent : IGameEvent;
}
```

### 9.2 全局事件清单

| 事件名 | 载荷字段 | 发布者 | 主要订阅者 |
| :--- | :--- | :--- | :--- |
| `OnAppReady` | — | BootController | MenuController |
| `OnGameStateChanged` | from, to | GameStateManager | UI 各控制器 |
| `OnLevelStart` | levelId, difficulty | LevelController | AnalyticsService, AiService |
| `OnLevelComplete` | LevelCompleteEvent | LevelController | StatsController, AnalyticsService, AdService（计数） |
| `OnLevelQuit` | levelId, tilesRemaining | LevelController | AnalyticsService |
| `OnTileMatched` | a, b, unblockedCount | BoardLogic | UI 渲染、SFX、AnalyticsService（聚合） |
| `OnHintUsed` | levelId, remainingHints | LevelController | UI 更新、AnalyticsService |
| `OnUndoUsed` | levelId, remainingUndos | LevelController | UI 更新、AnalyticsService |
| `OnShuffleUsed` | levelId | LevelController | UI 更新、AnalyticsService |
| `OnPlayerSkillUpdated` | newProfile | StatsController | AiService（缓存失效） |
| `OnSettingsChanged` | key, value | SettingsController | 各订阅方按需 |
| `OnLocaleChanged` | localeCode | LocalizationService | 所有 UI 控制器 |
| `OnThemeChanged` | themeName | ThemeController | UI 渲染 |
| `OnAdShown` | placement, adType | AdService | AnalyticsService |
| `OnAdRewardEarned` | placement | AdService | LevelController（补充次数） |
| `OnCloudSaveSynced` | direction (up/down) | CloudSaveService | UI 提示 |
| `OnAchievementUnlocked` | achievementId | AchievementService | UI 弹窗、AnalyticsService |

### 9.3 事件载荷规范

* 每个事件载荷是一个 readonly struct（避免修改）
* 字段类型只用值类型或不可变引用类型
* 载荷创建后不能再修改

### 9.4 跨模块通信规则

* **UI 不直接调用 Application 层方法**：通过 EventBus 发布 "请求事件"，Application 层订阅并响应
* **Application 层之间也通过 EventBus**：例如 LevelController 完成关卡 → 广播 `OnLevelComplete` → StatsController 订阅并更新统计
* **同一帧多个事件**：按发布顺序同步分发，订阅方注意不要在 handler 里立即再发同类事件（避免栈溢出）

---

## 十、C# 模式与反模式

### 10.1 强制使用的模式

| 模式 | 使用场景 | 实施方式 |
| :--- | :--- | :--- |
| Singleton | `GameStateManager`、`EventBus`、`ServiceLocator` | 使用 `ScriptableObject` 或纯 C# 静态类，不使用 Unity GameObject 单例（避免场景切换问题） |
| Repository | 数据访问层（`SaveDataRepository`、`LevelRepository`） | 接口 + 实现分离，便于 mock |
| Service Locator | 服务获取 | 阶段 1 使用，不引入重型 DI 框架 |
| Observer / EventBus | 跨模块通信 | 见第九章 |
| Strategy | AI Provider 切换 | `IAiService` + 多个 Provider 实现 |
| State Machine | 全局游戏状态 | 见第三章 |
| Object Pool | 牌块、消除特效 | Unity 提供 ObjectPool API |

### 10.2 反模式清单（明确禁止）

| 反模式 | 为什么禁止 | 替代方案 |
| :--- | :--- | :--- |
| `GameObject.Find` / `FindObjectOfType` 在 Update 中调用 | 性能灾难 | 启动时缓存引用 |
| 在 Update / FixedUpdate 中 `new` 对象 | GC 压力 | 对象池或缓存 |
| `Debug.Log` 直接调用 | 上线时无法关闭 | 封装到 `Logger` 类 |
| `string` 拼接（"a" + "b" + "c"）在循环中 | GC | `StringBuilder` |
| 硬编码数值（"金币 = 100"） | 不可调 | ScriptableObject 或 Remote Config |
| 单例 + Unity GameObject | DontDestroyOnLoad 容易出 bug | 纯 C# 静态或 ScriptableObject |
| 在 Awake 中调用其他单例的方法 | 初始化顺序问题 | 在 Start 中调用 |
| catch (Exception) {} 静默吞异常 | 隐藏问题 | 至少 log，让 Crashlytics 看到 |
| async void（非事件处理函数） | 异常无法捕获 | 用 async Task |
| `Task.Run` 包裹同步代码 | 误用 | 直接 await async API |

### 10.3 async / await 使用准则

* 所有 SDK 异步 API 必须 await，不允许 `.Result` / `.Wait()`（会死锁）
* 所有 `async Task` 方法必须接受 `CancellationToken`（除非有充分理由）
* UI 事件处理函数可以是 `async void`（Unity 框架的特例）
* 不在主线程做 CPU 密集任务超过 16ms

### 10.4 Unity 特定模式

* **MonoBehaviour 职责单一**：每个 MonoBehaviour 只负责一件事
* **Inspector 暴露**：只暴露需要在编辑器配置的字段
* **Coroutine vs async**：新代码优先用 async；遗留 Coroutine 不强制改
* **ScriptableObject vs 普通类**：需要在编辑器配置或多对象共享时用 SO

### 10.5 文档颗粒度边界（再次强调）

**反复说三遍**：文档不是代码副本。当您在文档里写出可直接复制到 `.cs` 文件运行的代码时，**停下来**——这说明：

1. 该内容应该放到源代码注释中
2. 或者该内容是应用 / 实现层细节，超出架构文档范畴
3. 或者您在试图替代代码

**架构文档的正确产出**：让任何看完文档的 AI 工具或人类，都能理解"应该写什么样的代码"，但**不直接看到那段代码**。

---

## 十一、错误处理与恢复策略

### 11.1 错误分类

| 等级 | 含义 | 处理策略 |
| :--- | :--- | :--- |
| Fatal | 应用无法继续 | 弹错误页 + 重启 APP |
| Critical | 核心功能不可用 | 降级到备用方案，UI 提示 |
| Warning | 非关键功能受影响 | 静默降级，记录 Analytics |
| Info | 预期内的失败 | 不打扰用户，记录 Crashlytics |

### 11.2 异常处理统一规范

* **核心层异常**：抛出 `CoreException` 子类，UI 层 catch 后转为用户友好提示
* **服务层异常**：所有 `IXxxService` 方法不抛异常，通过返回值或事件传递错误
* **UI 层异常**：在所有 `async void` 事件处理函数顶层 try-catch，避免冒泡
* **未处理异常**：全部上报 Crashlytics（Unity 默认开启）

### 11.3 各服务的失败恢复路径

#### AdService 失败

| 失败场景 | 处理 |
| :--- | :--- |
| 初始化失败 | 全局禁用广告功能，所有 Show 直接返回 false |
| Load 失败 | 重试 3 次（指数退避），仍失败则等下次自然触发 |
| Show 失败 | UI 提示"广告暂时不可用"，按钮恢复可点 |
| 用户拒绝 UMP 同意 | 进入"未同意模式"，不请求个性化广告 |

#### CloudSaveService 失败

| 失败场景 | 处理 |
| :--- | :--- |
| 登录失败 | 静默，继续使用本地存档 |
| 上传失败 | 后台重试，下次启动时再试 |
| 下载失败 | 用本地存档，UI 不阻塞 |
| 冲突检测 | 弹窗让用户选择本地 / 云端 |

#### AiService 失败

| 失败场景 | 处理 |
| :--- | :--- |
| 难度推荐失败 | 返回上一次的难度 |
| 鼓励文案生成失败 | 返回默认问候语 "Welcome back." |
| 智能提示失败 | 退化到传统提示（无推理说明） |
| AI 总开关关闭 | 全部走 fallback |

### 11.4 用户可见错误消息规范

* **不**显示技术错误信息（"NullReferenceException at line 42"）
* **不**显示英文错误代码（除非有本地化版本）
* **必须**给用户下一步建议（"重试" / "返回主菜单"）
* **必须**提供反馈入口

**示例**：

| 场景 | 错误消息（英文） |
| :--- | :--- |
| 加载关卡失败 | "Couldn't load this level. Try again, or pick another." |
| 云存档同步失败 | "We couldn't sync your progress. Your local game is safe." |
| 网络不可用（请求广告） | "Take a break — we'll bring rewards back next time." |

### 11.5 错误日志与上报

* `Logger.Error` → Crashlytics + Console
* `Logger.Warning` → Console（开发模式）+ Analytics（生产）
* `Logger.Info` / `Debug` → Console only（release 构建不输出）

---

## 十二、可访问性（无障碍）实施规范

### 12.1 字号系统

| 档位 | 缩放系数 | 适用场景 |
| :--- | :--- | :--- |
| Normal（默认） | 1.0 | 一般用户 |
| Large | 1.25 | 50+ 用户 |
| XLarge | 1.5 | 60+ 用户或视力较弱 |

* 字号在设置中切换，立即生效
* TextMesh Pro 使用 `Auto Size` 在不超出容器时自动放大
* 关键文本（按钮 label、提示信息）最小字号 16sp（Normal 档），相当于物理 4.2mm

### 12.2 颜色与对比度

* 所有文本对比度 ≥ WCAG AA 标准
  - 正文 / 普通字：≥ 4.5:1
  - 大字（18pt+ 或 14pt 加粗）：≥ 3:1
* **高对比度模式开关**：开启后所有色块加强对比度
* **不依赖颜色传递信息**：消除时除变色还有动画 + 音效

### 12.3 触控区域

* 所有可点击按钮触控区 ≥ 48dp × 48dp
* 牌块的触控区可大于视觉区（用透明 BoxCollider 扩展 8dp）
* 相邻可点击元素间距 ≥ 8dp

### 12.4 动效与时间限制

* 默认无任何时间限制
* 动画时长 ≤ 400ms（中老年视觉处理偏慢，过快反而看不清）
* 提供 "减少动效" 开关（关闭后所有过渡动画跳到结果状态）

### 12.5 屏幕阅读器支持（阶段 3+）

* 所有交互元素加 ContentDescription（Android TalkBack）/ accessibilityLabel（iOS VoiceOver）
* 关卡棋盘描述："上海纸牌，{N} 张牌剩余"
* 不在阶段 1-2 完整实现，但**结构上预留**

---

## 十三、本地化实施规范

### 13.1 文案键命名

`module.context.purpose` 三段式：

| 模块 | 示例 |
| :--- | :--- |
| `menu` | `menu.button.start`、`menu.title.calm_tile_match` |
| `game` | `game.hint.unavailable`、`game.complete.next_level` |
| `stats` | `stats.weekly.title`、`stats.label.minutes` |
| `settings` | `settings.audio.music_volume` |
| `ai` | `ai.diff.reason.confident`、`ai.hint.reason.unblock_many` |
| `level` | `level.name.0001`、`level.layout.pyramid` |
| `error` | `error.network_unavailable` |

### 13.2 占位符与变量

* 变量用 `{name}` 形式，**不用** `{0}` `{1}`（位置参数易翻译错）
* 复数用 ICU MessageFormat 表达式
  - 例：`{count, plural, one {# day} other {# days}}`
* 日期格式由 `LocalizationService.FormatDate` 统一处理（不同 locale 有不同习惯）

### 13.3 字体回退策略

| Locale | 主字体 | 回退字体 |
| :--- | :--- | :--- |
| en-US / es / pt-BR / fr / de | Inter | Arial（系统） |
| zh-CN | Noto Sans CJK SC | 系统中文字体 |
| ja-JP（远期） | Noto Sans CJK JP | 系统日文字体 |
| ko-KR（远期） | Noto Sans CJK KR | 系统韩文字体 |

字体打包到 TextMesh Pro Font Asset，仅打包当前 locale 的字形以节省空间。

### 13.4 RTL（从右向左）支持评估

* 阶段 1-3 不支持阿拉伯语 / 希伯来语
* 如未来支持：需要 UI 镜像（Unity 提供 `IsRtl` 检测）+ 文本方向处理

### 13.5 翻译流程

1. 开发者用英文编写所有 key 和默认值
2. 阶段 2 之前：用 AI 翻译初稿
3. 上线前：母语者审校（外包，预算 $50-100/语言）
4. 上线后：用户反馈通过应用内 "翻译报错" 按钮收集

---

## 十四、命名与代码规范

### 14.1 命名规范

| 类别 | 规范 |
| :--- | :--- |
| 类名 | PascalCase，名词（`LevelController`） |
| 接口名 | PascalCase 前缀 I（`IAdService`） |
| 方法名 | PascalCase，动词开头（`LoadNextLevel`） |
| 异步方法 | 后缀 Async（`LoadLevelAsync`） |
| 字段（private） | `_camelCase` 下划线开头 |
| 字段（public） | PascalCase |
| 属性 | PascalCase |
| 常量 | UPPER_SNAKE_CASE |
| 枚举值 | PascalCase（`Difficulty.Mindful`） |
| 文件名 | 与类名一致（`LevelController.cs`） |
| Scene 文件 | `数字_名称.unity`（`02_Game.unity`） |
| Prefab 文件 | PascalCase（`MainMenuButton.prefab`） |
| 资源命名 | `类型_用途_变体`（`tile_dot_5.png`） |
| Analytics 事件 | `lower_snake_case`，动词在后（`level_start`） |
| Remote Config 键 | `lower_snake_case` |
| 本地化键 | `module.context.purpose`（`menu.button.start`） |
| C# namespace | `FelixLiu.CalmTileMatch.*` |

### 14.2 C# 编码规范

* 缩进：4 空格（不用 Tab）
* 大括号：开括号在同一行（K&R 风格）
* 字符串：单引号无意义，统一双引号
* var：仅在右侧类型显而易见时用
* using：放文件顶部，按 System → UnityEngine → FelixLiu.CalmTileMatch 分组
* 每行最长 120 字符

### 14.3 注释规范

* 类 / public 方法必须有 XML 注释（`/// <summary>`）
* 复杂算法在方法体内用 `//` 解释思路
* `// TODO:` 必须带 issue ID 或日期，超过 2 周自动报警
* 不写废话注释（`// 设置 x 为 1` 是废话）

### 14.4 Unity 资产命名

| 类型 | 规范 | 示例 |
| :--- | :--- | :--- |
| Sprite | `类型_用途_变体_状态.png` | `tile_dot_5_selected.png` |
| Texture | 同上 | `bg_bamboo_morning.png` |
| Material | `Mat_名称.mat` | `Mat_TileGlow.mat` |
| Prefab | PascalCase.prefab | `Tile.prefab` |
| Audio Clip | `sfx_用途.wav` / `amb_用途.wav` | `sfx_tile_match.wav` |
| Animation | `anim_目标_动作.anim` | `anim_tile_match.anim` |
| ScriptableObject | PascalCase.asset | `LevelData_L0001.asset` |

### 14.5 文档颗粒度（再强调）

**架构文档的写作边界**：

> 文档应到 **「规格 + 契约 + 关键算法伪代码」** 就停。不要写到「逐行 C# 代码」那一层——否则就变成代码副本，且失去维护性。

当您在 .md 文件中写下以下任何一种内容时，**立即停止**：

* 完整的方法实现体（含 `try {}` `catch {}` 等）
* `using` 语句
* 具体的 `using static` 引用
* 实际的 LINQ 链式查询
* 完整的 `class` 定义（含字段、属性、方法体）

这些应该出现在 `.cs` 源文件中，配合代码注释和 XML doc 即可。

**正确做法**：在文档中写"方法签名"和"伪代码步骤"；在源代码中写实现并加注释引用回本文档章节。

### 14.6 禁止事项

* `// TODO` 不允许超过 2 周不清理
* 不允许 magic number—所有数值通过 ScriptableObject 或 Remote Config 配置
* 不允许 `print` / `Debug.Log` 直接用—封装到 `Logger` 类
* 不允许在 Update 里做对象查找（`GameObject.Find` / `FindObjectOfType`）
* 不允许使用 `dynamic` 关键字
* 不允许 `goto`
* 不允许 `unsafe` 代码

---

## 十五、测试策略

### 15.1 测试金字塔

```
              ┌─────────────────┐
              │  手工 UAT 测试  │  (少量, 上线前)
              ├─────────────────┤
              │   集成测试      │  (中量, 阶段 2+)
              ├─────────────────┤
              │   PlayMode 测试 │  (中量, 阶段 1+)
              ├─────────────────┤
              │   EditMode 单测 │  (大量, 阶段 1 必备)
              └─────────────────┘
```

### 15.2 阶段 1 单元测试用例清单

**Core 层**：

| 模块 | 测试用例 | 验收 |
| :--- | :--- | :--- |
| BoardLogic | 牌对匹配正确性 | 全规则通过 |
| BoardLogic | 牌阻塞检测正确性 | 上下左右遮挡 |
| LevelSolver | 30 个手工关卡全部可解 | 100% 通过 |
| LevelSolver | 已知不可解布局检测 | 正确识别 |
| HintScoringEngine | unblockedCount 计算 | 已知布局结果一致 |
| HintScoringEngine | deadEndAvoidance 检测 | 边界 case 通过 |
| AdaptiveDifficulty | SweetSpotScore 计算 | 数学正确性 |

**Data 层**：

| 模块 | 测试用例 |
| :--- | :--- |
| SaveDataRepository | JSON 序列化 / 反序列化对称性 |
| SaveDataRepository | 损坏文件兜底 |
| SaveDataRepository | 版本迁移 v1 → v2（模拟） |

**AI 层**：参见 7.10。

**Stats 层**：

| 测试用例 |
| :--- |
| 日聚合正确性 |
| 周聚合正确性 |
| 连续登录天数计算（跨日 / 跨月 / 跨年） |

### 15.3 阶段 2 集成测试用例清单

| 测试用例 | 工具 |
| :--- | :--- |
| AdMob 激励视频完整流程 | 测试广告 ID + 真机 |
| AdMob 插屏完整流程 | 同上 |
| GPGS 登录 + 云存档上传 + 下载 + 冲突 | 真机 + 多账号 |
| Remote Config 拉取 + 应用 | 真机 |
| 多语言切换 | 真机 + 6 种 locale |
| UMP 同意管理流程 | 真机 + EU VPN |
| 内购流程（沙盒） | 真机 + Google Play 测试账号 |

### 15.4 性能基准测试

每次构建在指定真机上跑：

| 指标 | 目标 |
| :--- | :--- |
| 启动到主菜单 | ≤ 3 秒 |
| 主菜单到游戏 | ≤ 1.5 秒 |
| AI 智能提示 | ≤ 100ms |
| 内存稳定 30 分钟 | < 300 MB |
| 60 FPS 维持 | 中端机 100% |

### 15.5 用户验收测试（阶段 1 末尾）

* 至少 3 名亲友测试（其中 1 名 50+ 岁）
* 完整玩 30 关，不给任何提示
* 收集："哪里不顺手"、"哪里看不清"、"哪里想多玩"
* 反馈进 GitHub Issue，按严重程度分级

---

## 十六、构建与发布流水线

### 16.1 本地构建

* Unity 内置 Build Profiles 配置 Debug / Release
* Release 构建必须勾选：
  - Scripting Backend: IL2CPP
  - Target Architectures: ARM64 + ARMv7
  - Compression Method: LZ4HC
  - Code Optimization: R8 (Android)
* 输出 AAB 格式（不是 APK）

### 16.2 版本号规范

* `MAJOR.MINOR.PATCH`（语义化版本）
* `MAJOR`：架构破坏性变更（如存档不兼容）
* `MINOR`：新功能（如新增主题）
* `PATCH`：BUG 修复
* `bundleVersionCode`：每次上传 +1，永不回退

### 16.3 构建配置矩阵

| 配置 | 用途 | Define Symbols |
| :--- | :--- | :--- |
| Debug-Editor | 编辑器开发 | `DEBUG`, `EDITOR` |
| Debug-Device | 真机调试 | `DEBUG`, `DEVICE` |
| Release-Internal | Closed Testing | `RELEASE`, `INTERNAL_TESTING` |
| Release-Production | 公开上架 | `RELEASE`, `PRODUCTION` |

`INTERNAL_TESTING` 配置启用：
* 额外日志
* 测试广告 ID
* 跳过部分启动检查

`PRODUCTION` 配置：
* 关闭所有 console 日志
* 正式广告 ID
* 关闭测试入口

### 16.4 自动化构建（阶段 3 评估）

* GitHub Actions 触发 Unity Cloud Build（付费档不便宜）或自托管 Unity build runner
* 阶段 3 前手动构建即可

### 16.5 上线前自检清单

* [ ] Firebase Analytics 后台看得到测试构建的事件
* [ ] AdMob 测试广告替换为正式广告 ID
* [ ] 隐私政策链接可点开
* [ ] 多语言主菜单截图都正常
* [ ] AAB 文件 ≤ 30 MB（阶段 1）/ 50 MB（阶段 2）
* [ ] Target SDK 版本符合 Google Play 当年要求
* [ ] 在一台 RAM ≤ 3GB 的真机上跑过 30 分钟无崩溃
* [ ] Data Safety 问卷已填写
* [ ] UMP 同意管理已上线
* [ ] 应用版本号 bundleVersionCode 比上次 +1
* [ ] 所有 SKU（内购去广告）已在 Google Play Console 配置

---

## 十七、性能预算

### 17.1 性能指标定义

| 指标 | 目标 | 测量方法 |
| :--- | :--- | :--- |
| 启动到主菜单 | ≤ 3 秒（中端机） | 自定义时间戳 + Analytics |
| 主菜单到游戏 | ≤ 1.5 秒 | 同上 |
| 游戏内帧率 | ≥ 60 FPS（中端机）/ ≥ 30 FPS（低端机） | Unity Profiler |
| 内存占用稳态 | ≤ 300 MB | Android Studio Memory Profiler |
| 安装包大小 | ≤ 30 MB（阶段 1）/ 50 MB（阶段 2） | Google Play Console |
| 首次启动后 CPU 平均占用 | < 30%（中端机） | Android Studio Profiler |
| AI 推理单次 | < 100ms（智能提示）/ < 50ms（其他） | Stopwatch + Analytics |
| Firebase 启动初始化 | < 2 秒 | 自定义时间戳 |
| 关卡加载 | < 500ms | 自定义时间戳 |

### 17.2 测量方法与工具

| 工具 | 用途 |
| :--- | :--- |
| Unity Profiler | CPU / GPU / Memory / Audio |
| Unity Frame Debugger | 渲染瓶颈 |
| Android Studio Profiler | 系统级 CPU / Memory / Network |
| Firebase Performance Monitoring | 生产环境性能数据 |
| Custom Analytics 事件 | 关键流程时间戳 |

### 17.3 性能预警与降级策略

* 启动时间超过 5 秒 → Crashlytics 上报 "slow_startup"
* 帧率连续 10 秒 < 20 FPS → 自动关闭粒子特效
* 内存超过 400 MB → 主动释放 Addressables 缓存

### 17.4 阶段 1 性能验收

必须在以下设备上达成基线：

| 等级 | 设备示例 | 验收 |
| :--- | :--- | :--- |
| 中端 | Pixel 6a / Samsung A54 | 全部指标 PASS |
| 低端 | Android Go 设备 / 红米 9 | 帧率 ≥ 30 FPS、稳定运行 |

---

## 十八、待定事项（阶段 1 启动前必须决定）

| 编号 | 待定项 | 推荐方案 | 决定时机 |
| :--- | :--- | :--- | :--- |
| 1 | 关卡渲染方案 | Unity UI (Canvas) | 阶段 0 末 |
| 2 | 存档加密 | 不加密 | 阶段 0 末 |
| 3 | 关卡求解器算法 | 简单回溯，关卡多了再优化 | 阶段 0 末 |
| 4 | DOTween vs Animation | DOTween 免费版 | 阶段 0 末 |
| 5 | Remote Config 兜底数据 | 打包内置默认 JSON | 阶段 1 初 |
| 6 | AI 自适应难度具体权重 | 文档默认值，上线后 RC 调优 | 阶段 1 中 |
| 7 | 分享卡片图片生成方案 | Unity Camera 渲染到 RenderTexture | 阶段 2 初 |
| 8 | 字体打包策略 | 仅打包当前 locale 字形 | 阶段 2 初 |
| 9 | 关卡 ScriptableObject 是否预留 JSON 后门 | 预留（便于未来远程下发） | 阶段 1 中 |
| 10 | 设备能力检测的 Gemini Nano 调用 API | 等阶段 3 评估时查最新文档 | 阶段 3 初 |
| 11 | **品牌/工作室名最终定稿**(当前 `FelixLiu` / `com.felixliu.*` 是占位,来源是前公司模板 Heart 残留已清理) | 待决定;同步更新 C# namespace + Android applicationId + Firebase 应用记录 + Unity Player Settings | **阶段 2 末 / 阶段 3 初**——Closed Testing 首次上传 Play Store **之前**(发布后包名永久锁死) |

---

## 附录 A：阶段 0 立即可做的 5 件事

1. 安装 Unity Hub + Unity 6 LTS（具体小版本号待定，建议拿当下 LTS 最新补丁）
2. 安装 JetBrains Rider（个人非商用免费）
3. 创建 GitHub 仓库 `calm-tile-match`，初始化 `.gitignore`（用 Unity 模板）
4. 在 Unity 中创建空项目，按本文档第二节建好目录骨架并提交
5. 在 Firebase Console 创建项目，添加 Android 应用（包名建议 `com.felixliu.calmtilematch`），下载 `google-services.json` 备用

---

## 附录 B：架构纲要版本历史

| 版本 | 日期 | 主要变更 |
| :--- | :--- | :--- |
| v1.0 | 2026-05-26 | 初版精简：Unity 6 LTS + C# 选型确认；目录结构、数据结构、SDK 接入、模块划分、命名规范、测试与构建流水线、性能预算定义 |
| v1.1 | 2026-05-26 | 增加 AI 模块章节；Service 层加入 IAiService 接口和三个 Provider；新增 PlayerSkillProfile 数据结构；定义三个 MVP AI 玩法的本地实现规格；AI 模块埋点事件；AI 玩法可关闭性约定 |
| v1.2 | 2026-05-26 | 增加百万日活规模化考量章节：扩展能力清单、阶段 1 扩展点、病毒机制架构位置、客服与反馈通道、Addressables 远程更新策略、反作弊基线、成本上限警戒线 |
| v2.0 | 2026-05-26 | **详细版重写**：文档颗粒度边界声明（避免变成代码副本）；技术栈加依赖管理与开发环境章节；目录结构加命名空间与 Assembly 边界；状态机加启动序列详细时序；数据结构加校验规则 / 迁移策略 / 序列化规则；模块划分加 7 个 Service 完整接口契约 + 应用层职责；SDK 接入加初始化时序图与失败处理；AI 玩法三个算法全部展开为完整伪代码；新增四个章节：事件总线与消息契约 / C# 模式与反模式 / 错误处理与恢复策略 / 可访问性实施规范 / 本地化实施规范；命名规范扩展含 C# 编码规范、注释规范、Unity 资产命名；测试策略加测试金字塔 + 用例清单；构建发布加配置矩阵；性能预算加测量方法与降级策略 |
| v2.1 | 2026-05-26 | **AI 玩法路线图整合**(7.10 节):基于 demo 用户测试反馈,决策去掉 App 内"AI"字样改为隐形体验式呈现;新增 4 阶段 AI 玩法路线图(阶段 1 已实装 3 个 + 阶段 2 加 Weekly Garden / Adaptive Ambient + 阶段 3 加 Monthly Compass / Personal Daily Challenge / Style Insights + 阶段 4 加 Yearly Story / 端侧 LLM / Gift Mode);Weekly Garden 从阶段 3 提前到阶段 2;砍掉 AI 语音陪伴 / 对话陪伴 / 自定义图像主题(永远不做清单);加入营销叙事文案模板 |
| v2.2 | 2026-05-26 | 清理命名空间:`Heart.CalmTileMatch.*` → `FelixLiu.CalmTileMatch.*`(Heart 系前公司项目模板残留);Android 包名 `com.heart.calmtilematch` → `com.felixliu.calmtilematch`;§2 在命名空间声明处增加占位命名 ⚠️ callout;§18 待定事项新增 #11"品牌/工作室名最终定稿"(`FelixLiu` 是占位,阶段 2 末 / 阶段 3 初 Closed Testing 上 Play Store 前必须定稿);LayoutType 注释中的 `Heart`(心形关卡布局)和 Demo 中 L0005 关卡名 "Tender Heart" 保留未动 |

---

## 附录 C：关键算法伪代码索引

为便于 AI 代码生成工具查阅，本附录列出本文档所有伪代码所在位置：

| 算法 | 章节 |
| :--- | :--- |
| 启动序列时序 | 3.3 |
| 存档版本迁移流程 | 4.6 |
| 服务初始化时序 | 6.4 |
| AdaptiveDifficulty SweetSpotScore 计算 | 7.3 |
| EncouragementTemplate 上下文匹配 | 7.4 |
| SmartHint 评分算法 | 7.5 |
| 端侧 LLM 设备检测 | 7.6 |
| EventBus 分发流程 | 9.1 |

---

## 附录 D：本文档与其他文档的关系

| 关联文档 | 关系 | 状态 |
| :--- | :--- | :--- |
| 《Calm Tile Match 项目规划 v2》 | 业务上游：定义阶段、市场、合规 | ✅ 已完成 |
| 《AI 协作开发指南》（计划中） | 工具配套：如何让 AI 生成符合本架构的代码 | 🟡 待编写 |
| 《运营与增长策略》（计划中） | 业务下游：ASO、获客、病毒机制 | 🟡 待编写 |
| 《UI/UX 设计参考》（计划中） | 设计配套：线框图、设计系统 | 🟡 待编写 |
| 《关卡设计与求解器规格》（计划中） | 内容配套：关卡库、生成器 | 🟡 待编写 |

---

**文档结束**

本纲要锁定阶段 1-3 必须先想清楚的架构决策，颗粒度到「规格 + 契约 + 关键算法伪代码」即止。任何具体实现代码不在本文档定义范围。后续如需就某个子模块做更深入的细化（如关卡求解器算法、Mind Stats UI 草图、ASO 关键词清单等），将作为独立子文档发布。
