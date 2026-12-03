> **适用范围（2026-12-03）**：本文保留早期设计参考，其中海外人群、Unity/C#、Firebase、Google Play、14/30 关规模与平台数值不是当前微信首发要求。当前方向与规则以 [产品规划](项目规划_v2.md)、[架构纲要](架构纲要.md) 和 [项目状态](../PROJECT_STATUS.md) 为准；采用具体视觉或交互规格前核对当前实现，不把历史检查结果当作微信真机验收。

# 异常状态 UI 规格 v1.0

> **配套文档**:[UI规格](./UI规格.md) · [Onboarding设计](./Onboarding设计.md) · [动效规格](./动效规格.md) · [设计Token索引](./设计Token索引.md)
>
> **本文档定位**:UI 规格只覆盖"一切正常"的 8 屏主流程,本文档补齐"出意外/没数据/边界条件"下的全部用户面表现。所有异常 UI 都遵循同一套设计契约,实装时按本表对照即可,Unity 代码不下沉到这里。
>
> **总原则(违反任一项视为失败)**:
> 1. **永远不向用户暴露技术细节**:不出现 NullReferenceException、HTTP 500、SDK 名、堆栈、文件路径
> 2. **永远不出现"AI"字样**:即使 AI 模块报错,文案也用"this level / today's suggestion"等隐形说法
> 3. **永远给用户至少一个动作**:不展示"死路"(只有"OK"按钮的弹窗除外,且必须能继续游戏)
> 4. **永远不打断当前关卡进度**:除断电级故障,任何错误都不能让正在进行的关卡丢失
> 5. **永远不评判用户**:避免"You failed""You ran out""Error"等负面词;用"Let's try / take a moment / pick another"
> 6. **永远不闪烁**:错误提示用 [[动效规格]] 的 `enter`(OutCubic 300ms)进场,不抖动、不红色闪烁

---

## 一、异常状态总览

按"用户能否在当前屏直接解决"分两类:

| 分类 | 处理方式 | 视觉强度 |
| :--- | :--- | :--- |
| **A. 用户可立即操作** | 行内 Banner / 行内 Inline 提示 / 行动按钮 | 低(不打断) |
| **B. 必须中断当前操作** | 全屏 Modal / 拦截层 | 中-高(必要时才中断) |

**绝不使用**:Toast 气泡(老年用户来不及看)、震动反馈、红色感叹号图标。

---

## 二、12 种异常状态目录

| # | 场景 | 触发条件 | 出现位置 | 处理类型 | 紧急度 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| E01 | 网络离线(主菜单加载) | 启动时无网 + 需拉 Remote Config | 主菜单顶部 Banner | A | 低 |
| E02 | 网络离线(广告无法加载) | 用户点"看广告复活/提示" | 弹窗按钮区 | A | 低 |
| E03 | 关卡数据加载失败 | ScriptableObject 读取异常 | 选关屏 / 进入关卡时 | B | 中 |
| E04 | 关卡求解器判定无解 | 玩到一半发现 Free 牌全无匹配 | 游戏页底部 Banner | A | 中 |
| E05 | Mind Stats 空数据 | 新用户 / 卸载重装 / 数据迁移失败 | Mind Stats 屏 | A(空状态) | 低 |
| E06 | Weekly Garden 数据不足 | 本周活跃日 < 2 | Mind Stats Weekly Garden 卡 | A(空状态) | 低 |
| E07 | 云存档冲突 | 本地与云端均有进度且不一致 | 启动后首次同步时全屏 | B | 中 |
| E08 | Firebase 初始化失败 | SDK Init 抛错 | 静默降级,首次内 Settings 显示 Banner | A | 低 |
| E09 | 存储空间不足 | 写入存档失败 | 写存档时全屏 | B | 高 |
| E10 | 强制更新提示 | Remote Config min_version > 当前版本 | 启动后全屏 | B | 高 |
| E11 | 可选更新提示 | Remote Config recommended_version > 当前 | 主菜单底部 Banner | A | 低 |
| E12 | 应用进入后台 → 恢复时关卡过期 | 后台 > 60 分钟 + 当前关卡有进度 | 恢复时半屏 Modal | B | 低 |

---

## 三、通用视觉与文案规范

### 3.1 视觉 Token(引用 [[设计Token索引]])

| 元素 | Token | Light 值 | Dark 值 |
| :--- | :--- | :--- | :--- |
| Banner 背景 | `color.bg.surface-elevated` | `#F5EFE6` | `#2D332B` |
| Banner 边框 | `color.accent.warm-amber-soft` | `#E8D4B8` | `#5A4A38` |
| Modal 遮罩 | `color.overlay.modal` | `rgba(0,0,0,0.45)` | `rgba(0,0,0,0.65)` |
| Modal 容器 | `color.bg.primary` | `#FAF6EE` | `#1F2420` |
| 主行动按钮 | `color.accent.forest-jade` | `#7A9E7E` | `#8FB394` |
| 次行动文字 | `color.text.secondary` | `#6B7567` | `#A8B0A3` |
| 提示图标颜色 | `color.text.tertiary`(中性灰) | `#8A8F84` | `#8E948A` |

**关键约束**:
- **禁用**:`#D9534F` 红、`#F0AD4E` 警告橙、感叹号 ⚠️ 图标(过于焦虑)
- 用图标:`leaf`(自然/温和)、`compass`(指引)、`umbrella`(保护)、`cloud-off`(离线)、`refresh-cw`(重试),线条粗 1.5pt,色 `color.text.tertiary`
- 图标尺寸:Banner 内 20px,Modal 内 48px,自检在 Reduced Motion 下仍清晰

### 3.2 字体 Token

| 用途 | Token | Normal 字号 |
| :--- | :--- | :--- |
| Modal 标题 | `font.size.title` | 24sp |
| Banner / Modal 正文 | `font.size.body` | 18sp |
| 按钮文字 | `font.size.body-bold` | 18sp |
| 辅助说明 | `font.size.caption` | 16sp(不更小) |

字号档随用户设置自动放大到 Large / XLarge(详见 [[设计Token索引]])。

### 3.3 文案语气准则

| ❌ 避免 | ✅ 改用 |
| :--- | :--- |
| Error / Failed / Crashed | Hmm / Just a moment / Let's try |
| Please retry / Try again | Tap to try once more |
| Network unavailable | You're offline right now |
| Cannot load data | This didn't come through |
| Insufficient storage | Your device is almost full |
| Force quit / Restart app | Close and reopen the app |

**句长**:Modal 标题 ≤6 词,Modal 正文 ≤20 词,Banner ≤14 词。

### 3.4 动效

| 元素 | 进场 | 出场 |
| :--- | :--- | :--- |
| 行内 Banner | `enter` 滑入 + 淡入(300ms, OutCubic) | `exit` 淡出(150ms, InCubic) |
| 全屏 Modal | 遮罩淡入(150ms)+ 容器 `soft-pop`(300ms, OutBack 1.05) | 遮罩 + 容器同步淡出(150ms) |
| 错误图标 | 仅入场时 `gentle` 缩放 0.85→1.0(450ms),**永不抖动** | 无 |

Reduced Motion 下:所有进出场降级为纯淡入淡出(150ms / 100ms),无缩放、无位移。

### 3.5 可访问性

- 所有 Banner 与 Modal 必须有 `aria-live="polite"`(屏幕阅读器朗读但不打断)
- 主行动按钮 ≥ `touch.recommended`(56dp)
- 次行动(关闭/取消)≥ `touch.min-target`(48dp)
- 自动焦点:Modal 打开时焦点落在第一个行动按钮
- ESC / 系统返回键:仅"非阻塞型 Modal"可关闭;阻塞型(E07/E09/E10)不响应

---

## 四、12 种异常状态详细规格

### E01 · 网络离线(主菜单加载)

| 项 | 规格 |
| :--- | :--- |
| 触发 | App 启动时检测到无网 + 上次成功拉取 Remote Config 已超 24h |
| 位置 | 主菜单顶部 Banner(标题栏下方,选关按钮上方) |
| 类型 | A — 行内 Banner,可继续玩 |
| 持续 | 直到网络恢复或用户手动 ✕ 关闭 |
| 行动 | 单按钮"Tap to retry" |

**布局**:
```
┌─────────────────────────────────────────┐
│  🌥  You're offline right now.          │
│      Daily picks may not be fresh.   ✕ │
└─────────────────────────────────────────┘
```

**EN 文案**:
- Title: `You're offline right now.`
- Body: `Daily picks may not be fresh. You can still play any level.`
- Action: `Tap to retry`

**ZH 文案**:
- Title: `当前没有网络`
- Body: `今日推荐可能不是最新的。所有关卡仍可正常游玩。`
- Action: `点击重试`

**埋点**:`error_shown` { type: "offline_main", action_taken: "dismiss" | "retry" | "ignore" }

---

### E02 · 网络离线(广告无法加载)

| 项 | 规格 |
| :--- | :--- |
| 触发 | 用户点击"Show me a hint"(广告解锁)/ Continue(广告复活) |
| 位置 | 替换原"看广告"按钮 |
| 类型 | A — 按钮内嵌提示 |
| 行动 | 双按钮:"Try again" + "Use a star instead"(若用户有星币) |

**EN 文案**:
- Body: `Couldn't load right now. Try again or use a star.`

**ZH 文案**:
- Body: `暂时加载不出来。再试一次,或用一颗星星。`

**埋点**:`ad_load_failed` { feature: "hint" | "continue", fallback: "retry" | "star" | "cancel" }

---

### E03 · 关卡数据加载失败

| 项 | 规格 |
| :--- | :--- |
| 触发 | ScriptableObject 反序列化异常 / Addressable 加载失败 |
| 位置 | 选关屏点击关卡后,或游戏页加载中 |
| 类型 | B — 全屏 Modal |
| 行动 | 主"Pick another level" + 次"Try again" |

**布局**:
```
       ┌────────────────────────┐
       │        🍃               │
       │                        │
       │  Couldn't load this    │
       │      level.            │
       │                        │
       │  Let's try another,    │
       │  or come back to this  │
       │  one in a moment.      │
       │                        │
       │  [ Pick another level ]│
       │     Try again          │
       └────────────────────────┘
```

**EN 文案**:
- Title: `Couldn't load this level.`
- Body: `Let's try another, or come back to this one in a moment.`
- Primary: `Pick another level`
- Secondary: `Try again`

**ZH 文案**:
- Title: `这一关暂时打不开`
- Body: `先换一关,或稍后再来试试这一关。`
- Primary: `换一关`
- Secondary: `再试一次`

**埋点**:`level_load_failed` { level_id, retry_count, action: "switch" | "retry" }

---

### E04 · 关卡判定无解(死局)

| 项 | 规格 |
| :--- | :--- |
| 触发 | 求解器在玩家无操作 8 秒后扫描发现:无任何可消的牌对 |
| 位置 | 游戏页底部 Banner(暂停按钮上方) |
| 类型 | A — 行内 Banner |
| 行动 | 主"Shuffle"(免费/广告) + 次"Restart level" + 三"Back to menu" |

**重要**:用"Take a breath"等温和词,**不说**"Stuck"/"No moves"等评判词。

**EN 文案**:
- Body: `Take a breath — no matches left for now.`
- Primary: `Shuffle the board`
- Secondary: `Start over`
- Tertiary: `Back to menu`

**ZH 文案**:
- Body: `深呼吸——目前没有可消的牌对了。`
- Primary: `重新洗牌`
- Secondary: `重新开始`
- Tertiary: `回到主菜单`

**埋点**:`level_no_moves` { level_id, tiles_remaining, time_spent_sec, action }

---

### E05 · Mind Stats 空数据

| 项 | 规格 |
| :--- | :--- |
| 触发 | 完成关卡数 = 0 |
| 位置 | Mind Stats 屏整页 |
| 类型 | A — 空状态插画 |
| 行动 | 单按钮"Play your first level" |

**布局**:
```
       ┌────────────────────────┐
       │                        │
       │         🌱             │
       │                        │
       │   Your story begins    │
       │     after one quiet    │
       │       session.         │
       │                        │
       │  [ Play your first     │
       │       level ]          │
       │                        │
       └────────────────────────┘
```

**EN 文案**:
- Body: `Your story begins after one quiet session.`
- Action: `Play your first level`

**ZH 文案**:
- Body: `从第一次安静的对局开始,记录你的轨迹。`
- Action: `开始第一关`

**埋点**:`stats_empty_shown`(无 action,仅曝光)

---

### E06 · Weekly Garden 数据不足

| 项 | 规格 |
| :--- | :--- |
| 触发 | 本周活跃日 < 2(进入 Mind Stats 时) |
| 位置 | Mind Stats 中的"View this week"卡片位置 |
| 类型 | A — 占位卡 |
| 行动 | 无按钮(纯提示) |

**EN 文案**:
- Body: `Your garden grows after two days of play this week.`

**ZH 文案**:
- Body: `本周再玩一天,小花园就会展开。`

**埋点**:无(避免噪音)

---

### E07 · 云存档冲突

| 项 | 规格 |
| :--- | :--- |
| 触发 | 启动登录 Google Play Games 后,本地与云端均有存档且 `lastModified` 时间差 > 5 分钟 + 关卡数不同 |
| 位置 | 全屏 Modal(主菜单加载前) |
| 类型 | B — 阻塞型 Modal |
| 行动 | 三按钮:"Keep this device" / "Use cloud version" / "Cancel"(继续用本地但不上传) |

**重要**:必须把两份数据用人话讲清楚,**不说**"conflict"/"merge"等技术词。

**布局**:
```
       ┌────────────────────────┐
       │        ☁              │
       │  Two versions found    │
       │                        │
       │  This device:          │
       │  ▸ 28 levels, 4h 12m  │
       │                        │
       │  Cloud (May 25):       │
       │  ▸ 35 levels, 5h 03m  │
       │                        │
       │  [ Use cloud version ] │
       │  [ Keep this device ]  │
       │       Decide later     │
       └────────────────────────┘
```

**EN 文案**:
- Title: `Two versions found`
- Body(动态): `This device: {N} levels, {Hh Mm}\nCloud ({date}): {N} levels, {Hh Mm}`
- Primary: `Use cloud version`
- Secondary: `Keep this device`
- Tertiary: `Decide later`(关闭弹窗,本次会话只用本地,不上传;下次启动再弹)

**ZH 文案**:
- Title: `找到两份存档`
- Body: `这台设备:{N} 关,{H 小时 M 分钟}\n云端({date}):{N} 关,{H 小时 M 分钟}`
- Primary: `使用云端版本`
- Secondary: `保留这台设备的`
- Tertiary: `稍后再决定`

**埋点**:`save_conflict_shown` { local_levels, cloud_levels, action: "cloud" | "local" | "later" }

**实装契约**:点 Primary → 用云端覆盖本地;点 Secondary → 用本地覆盖云端;点 Tertiary → 不动任何一边,本次会话用本地。

---

### E08 · Firebase 初始化失败

| 项 | 规格 |
| :--- | :--- |
| 触发 | FirebaseApp.CheckAndFixDependenciesAsync 返回非 Available 状态 |
| 位置 | 不打断启动;在 Settings → Diagnostics 子项显示一行 Banner |
| 类型 | A — 静默降级 + 设置项提示 |
| 行动 | 单按钮"Try again now" |

**核心策略**:Firebase 失败不影响核心玩法,埋点暂存本地,联网后重传。用户面 99% 感知不到。

**Settings 内 Banner 文案 EN**:
- Body: `Background syncing is off. Your play is saved on this device.`
- Action: `Try again now`

**Settings 内 Banner 文案 ZH**:
- Body: `后台同步暂时关闭。你的进度仍保存在本机。`
- Action: `立即重试`

**埋点**(本地暂存):`firebase_init_failed` { reason_code(脱敏), retry_count }

---

### E09 · 存储空间不足

| 项 | 规格 |
| :--- | :--- |
| 触发 | 写存档抛 IOException(disk full)/ 可用空间 < 20MB |
| 位置 | 全屏 Modal |
| 类型 | B — 阻塞型 |
| 行动 | 单按钮"OK"(关闭后用户去清理)+ 内嵌指引文字 |

**布局**:
```
       ┌────────────────────────┐
       │        📦              │
       │                        │
       │  Your device is almost │
       │         full.          │
       │                        │
       │  Free up some space to │
       │  keep your progress    │
       │  safe.                 │
       │                        │
       │       [ OK ]           │
       └────────────────────────┘
```

**EN 文案**:
- Title: `Your device is almost full.`
- Body: `Free up some space to keep your progress safe.`
- Action: `OK`

**ZH 文案**:
- Title: `设备存储空间快满了`
- Body: `请清理一些空间,以免进度丢失。`
- Action: `知道了`

**埋点**:`storage_full_shown` { free_mb }

**实装契约**:用户点 OK 关闭后,**禁止**让用户开新关卡(选关页所有关卡置灰),直到下次启动重新检测。

---

### E10 · 强制更新

| 项 | 规格 |
| :--- | :--- |
| 触发 | Remote Config 中 `min_supported_version` > 当前安装版本 |
| 位置 | 启动后全屏 Modal |
| 类型 | B — 阻塞型,不可关闭 |
| 行动 | 单按钮"Update now"(跳 Play Store) |

**EN 文案**:
- Title: `A new version is ready.`
- Body: `Please update to keep playing.`
- Action: `Update now`

**ZH 文案**:
- Title: `新版本已准备好`
- Body: `请更新后继续游玩。`
- Action: `立即更新`

**埋点**:`force_update_shown` { current_version, required_version }

---

### E11 · 可选更新

| 项 | 规格 |
| :--- | :--- |
| 触发 | Remote Config 中 `recommended_version` > 当前 + 距上次提示 ≥ 7 天 |
| 位置 | 主菜单底部 Banner |
| 类型 | A — 可关闭 |
| 行动 | 主"Update" + 次"Later"(✕ 关闭) |

**EN 文案**:
- Body: `A new version is available with small improvements.`
- Primary: `Update`
- Secondary: `Later`(✕)

**ZH 文案**:
- Body: `新版本可用,带来一些小改进。`
- Primary: `更新`
- Secondary: `稍后`(✕)

**埋点**:`optional_update_shown` { action: "update" | "later" | "dismiss" }

---

### E12 · 后台过久 → 关卡过期

| 项 | 规格 |
| :--- | :--- |
| 触发 | App 在游戏页被切到后台 > 60 分钟,前台恢复时 |
| 位置 | 游戏页半屏 Modal(覆盖底部 60%,棋盘仍隐约可见) |
| 类型 | B — 必须确认 |
| 行动 | 主"Continue this level" + 次"Start fresh" |

**重要**:**不丢进度**,用户选 Continue 直接恢复;选 Start fresh 才重置。

**EN 文案**:
- Title: `Welcome back.`
- Body: `Pick up where you left off, or start this level fresh.`
- Primary: `Continue this level`
- Secondary: `Start fresh`

**ZH 文案**:
- Title: `欢迎回来`
- Body: `从中断处继续,或重新开始这一关。`
- Primary: `继续这一关`
- Secondary: `重新开始`

**埋点**:`session_resumed_long` { away_minutes, action: "continue" | "restart" }

---

## 五、未覆盖但需要在后续 v1.1 补充的场景

| 编号 | 场景 | 计划补充时机 |
| :--- | :--- | :--- |
| E13 | 内购失败 / Receipt 验证失败 | 阶段 3 加入内购前 |
| E14 | GPGS 登录失败 | 阶段 2 加云存档时 |
| E15 | 广告位被禁用国家 | 阶段 2 加广告时 |
| E16 | 系统级权限被拒(通知/存储) | 阶段 2 |
| E17 | 系统时间被篡改(每日鼓励失真) | 阶段 2 |
| E18 | 系统语言切换 → 应用需重启 | 阶段 3 多语言落地时 |

---

## 六、本地化文案表(占位,等本地化文案表 v1.0 接管)

本文档的所有 EN/ZH 文案,在 [[本地化文案表]] v1.0 完工后,以 string key 形式迁移过去;本文档只保留场景与契约。当前为加快进度先内嵌文案。

**Key 命名约定预占**:`error.{code}.title` / `error.{code}.body` / `error.{code}.action.primary` 等。例如 E07 = `error.save_conflict.title`。

---

## 七、Review 清单(给 AI 实装前自检)

在让 AI 写任何异常 UI 之前,把这个清单贴进提示词:

1. [ ] 是否暴露了任何技术词(Error / Failed / Exception / NULL / HTTP / SDK 名)?
2. [ ] 是否用了红色 / 闪烁 / 感叹号 / 抖动?
3. [ ] 是否说了"AI"两个字?
4. [ ] 是否用了医学/认知/治疗类词汇?
5. [ ] Modal 主按钮是否 ≥ `touch.recommended`(56dp)?
6. [ ] Banner 文案 ≤14 词 / Modal 正文 ≤20 词?
7. [ ] Reduced Motion 是否降级为纯淡入?
8. [ ] 是否给用户至少一个非"取消"的行动选项?
9. [ ] 是否触发了对应的 Firebase 埋点?
10. [ ] 是否用了 [[设计Token索引]] 中的 token,而不是 hex 硬编码?

---

## 八、版本历史

| 版本 | 日期 | 变更 |
| :--- | :--- | :--- |
| v1.0 | 2026-05-27 | 初版:12 种异常 + 通用规范 + 文案语气准则 + Review 清单;埋点字段定稿;Light/Dark 双值 |

---

**文档结束**

后续在 Unity 实装时,每实装一个 E* 编号,在 [[PROJECT_STATUS]] §3 记录"E0X 实装完成";有新场景就先在本文 §五加表格行,再补完整规格。
