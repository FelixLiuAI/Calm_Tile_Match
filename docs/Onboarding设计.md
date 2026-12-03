> **适用范围（2026-12-03）**：本文保留早期设计参考，其中海外人群、Unity/C#、Firebase、Google Play、14/30 关规模与平台数值不是当前微信首发要求。当前方向与规则以 [产品规划](项目规划_v2.md)、[架构纲要](架构纲要.md) 和 [项目状态](../PROJECT_STATUS.md) 为准；采用具体视觉或交互规格前核对当前实现，不把历史检查结果当作微信真机验收。

# Calm Tile Match · Onboarding(首次启动)设计

**版本**:v1.0
**编写日期**:2026-05-27
**适用阶段**:阶段 1 MVP
**关联文档**:《UI规格》(8 屏主流程)、《架构纲要》§12 可访问性、《项目规划 v2》(目标用户)
**主要受众**:AI 代码生成工具 + 开发者 + 未来的 UX 测试志愿者

---

## 一、为什么单独有这份文档

当前 Web Demo 与 UI 规格的 8 屏(启动 / 主菜单 / 选关 / 游戏 / 暂停 / 通关 / Mind Stats / 设置)**默认用户已经知道怎么玩麻将连连看**。这对中老年(尤其 60+)首次打开 App 的用户不成立。

目标用户里有相当比例:
- 完全没接触过任何休闲游戏
- 没见过现代 App 的 UI 范式("汉堡菜单"、"卡片"、"长按"等)
- 不知道"自由牌"概念(只有顶上没遮挡且左/右至少一边空的牌才能消)
- 视觉/触控能力不如年轻用户

如果他们打开 App 的前 30 秒没有体验到"成功消掉两张牌"的快感,**80% 概率不会再打开**(根据 Appsflyer 中老年用户留存数据)。

这份文档定义首次启动到进入第一关之间的**所有屏幕、动效、文案、跳过逻辑**。

---

## 二、设计原则

| # | 原则 | 怎么落地 |
|:--|:--|:--|
| 1 | **30 秒内体验第一次成功** | Welcome 屏 ≤ 1 屏文字 + 1 个按钮;教学屏直接上手不超过 3 次点击就能完成第一对消除 |
| 2 | **教学通过"做"而非"看"** | 不放视频、不放说明书、不放图文教程;**第一关本身就是教学关** |
| 3 | **一次只引入一个概念** | 教学只教"两张相同的牌互相消除",不引入"自由牌"、"提示"、"洗牌"、"连击" |
| 4 | **永远可跳过** | 每屏右上角"Skip"按钮始终可见;跳过后直接进 Level 1 真实关 |
| 5 | **设定 zen 基调** | 第一屏文案就明示 "no timer · no losing · take your time" |
| 6 | **舒适设置快速过、不强加偏好** | 字号/暗色/音效**仅 3 项**,默认值合理,可一键过 |
| 7 | **永不催促升级/付费/账号** | Onboarding 中绝对不出现广告、内购、登录提示;Google Play 评分弹窗推迟到第 10 次完成关卡后 |
| 8 | **失败不可能** | 教学关无计时、点错牌只是温柔抖动 + 不消除,不扣分不退出 |

---

## 三、用户细分(影响流程分支)

| 类型 | 占比估计 | 特征 | 期望流程 |
|:--|:--|:--|:--|
| A. 完全新手 | 50% | 没玩过任何麻将连连看;可能没玩过移动游戏 | **走完整教学**,Welcome → Tutorial → Comfort → Level 1 |
| B. 玩过类似游戏 | 35% | 知道连连看怎么玩,只是换了款新游戏试试 | Welcome 屏点 "Skip" → Comfort → Level 1 |
| C. 替别人下载 | 10% | 自己玩两关再决定要不要给父母 | 同 B,跳过教学 |
| D. 重新打开(误删/换机) | 5% | 检测到云存档 → 应跳过 onboarding 直接进上次关卡 | **整个 onboarding 不显示** |

**判定逻辑**(伪代码):

```
on_app_first_launch():
    if has_cloud_save_marker():
        # D 类:回归用户,直接进主菜单
        skip_onboarding_entirely()
        return

    show_welcome_screen()
    # 用户选 Begin → 教学,选 Skip → 直接进 Comfort
```

---

## 四、流程总览

```
                     ┌─────────────────────────────┐
[首次启动] ─────────→│ 屏幕 0a · Welcome           │
                     │ "Play at your own pace."     │
                     │ [Begin]  [Skip tutorial →]   │
                     └─────────────┬───────────────┘
                                   │
                  Begin ↓          │ Skip ↘
                                   │
                     ┌─────────────┴───────────────┐         
                     │ 屏幕 0b · Mini Tutorial      │
                     │ (6 牌、3 对、guided pulse)   │
                     │   Step 1 → Step 2 → Step 3   │
                     │ [Skip ×] 右上始终可见         │
                     └─────────────┬───────────────┘
                                   │
                                   ↓
                     ┌─────────────────────────────┐
                     │ 屏幕 0c · Comfort Settings   │
                     │ 字号 / 主题 / 音效(3 项)    │
                     │ [Sounds good →]              │
                     └─────────────┬───────────────┘
                                   │
                                   ↓
                     ┌─────────────────────────────┐
                     │ Level 1 · 真实第一关         │
                     │ (UI规格 §4「游戏屏」)        │
                     └─────────────────────────────┘
```

**关键决定**:Comfort 屏对所有人都显示(包括跳过教学的人),只显示一次,可一键过。原因:中老年用户的字号需求差异巨大,在他们第一次看到"小字"时设定比事后改更顺手。

---

## 五、屏幕详细规格

### 屏幕 0a · Welcome

**目的**:1 秒内让用户知道这是什么 App 以及基调,然后立刻让他们决定开始还是跳过。

**布局**(竖屏 9:16 为基准,横屏自动居中):

```
┌─────────────────────────────────┐
│                                 │
│          [Skip tutorial →]      │ ← 右上,字号 14sp,弱化但可见
│                                 │
│                                 │
│            🎴                   │ ← App 图标 96×96dp,微呼吸光晕
│                                 │
│      Calm Tile Match            │ ← 字号 28sp,Serif,中线对齐
│                                 │
│   Play at your own pace.        │ ← 字号 18sp,Sans,正下方
│                                 │
│   No timer. No losing.          │ ← 字号 14sp,灰 60% 透明度
│   Take your time.               │
│                                 │
│                                 │
│        ┌──────────────┐         │
│        │    Begin     │         │ ← 主按钮,宽 240dp 高 56dp
│        └──────────────┘         │   品牌色实心,字号 18sp
│                                 │
│                                 │
└─────────────────────────────────┘
```

**交互**:
- 进入此屏:背景从纯黑淡入到 Default 主题色(800ms,缓动 ease-out)
- 图标轻微脉动(scale 1.0 ↔ 1.03,周期 4s)
- 点 `Begin` → 流向屏幕 0b(滑动过渡,300ms 右出 / 新屏右入)
- 点 `Skip tutorial` → 流向屏幕 0c
- 设备返回键(Android):无响应(不允许返回到"上一屏",因为没有)

**可访问性**:
- 所有按钮触控区 ≥ 56×56dp(超过 WCAG 推荐的 48dp)
- 文案 + 图标对比度 ≥ WCAG AA(4.5:1)
- 屏幕阅读器朗读顺序:Title → Subtitle → Begin 按钮 → Skip 链接
- 默认字号已对当前系统字号缩放敏感(`scaledSp` / `dp`)

**文案库**(英语主,中文/日语后续补):

| 元素 | 英语 | 中文 | 日语 |
|:--|:--|:--|:--|
| Title | Calm Tile Match | 静心连方 | カームタイル |
| Tagline | Play at your own pace. | 慢慢来,不催促。 | あなたのペースで。 |
| Subtagline 1 | No timer. No losing. | 没有计时。不会失败。 | タイマーなし。負けなし。 |
| Subtagline 2 | Take your time. | 慢慢享受。 | ゆっくりどうぞ。 |
| CTA | Begin | 开始 | はじめる |
| Skip | Skip tutorial → | 跳过教学 → | チュートリアルをスキップ → |

**埋点**:
```
onboarding_welcome_shown      (params: {locale, font_scale, theme})
onboarding_begin_tapped       (params: {time_on_screen_ms})
onboarding_skip_tapped        (params: {time_on_screen_ms})
```

---

### 屏幕 0b · Mini Tutorial(教学关)

**目的**:用最少的牌 + 引导脉动,让用户在 30-60 秒内完成 3 次成功匹配,体验"消除 → 反馈 → 进度感"完整闭环。

**牌局设计**(6 张牌、3 对、全平铺无堆叠):

```
        ┌────┬────┬────┬────┬────┬────┐
        │    │ 🌸 │    │ 🌿 │    │ 🌸 │   ← 行 1
        ├────┼────┼────┼────┼────┼────┤
        │ 🌿 │    │ 🍃 │    │ 🍃 │    │   ← 行 2
        └────┴────┴────┴────┴────┴────┘
```

- 3 对图案:**樱花 / 竹叶 / 嫩芽**(都是温柔自然元素,避开数字牌和符号牌)
- 全部水平铺开,**没有堆叠**——所以"自由牌"概念暂不需要解释
- 每张牌足够大(112×140dp),老年用户能看清

**分步引导**(state machine):

| Step | 状态 | 引导动画 | 文案(屏幕底部气泡) | 转入条件 |
|:--|:--|:--|:--|:--|
| 1 | 等待第一对 | 两张樱花同时柔光脉动(`0.6 ↔ 1.0` opacity,周期 2s) | "Tap these two — they're a pair." | 用户依次点中两张樱花 → 消除动画 → Step 2 |
| 2 | 等待第二对 | 无额外引导(让用户自己找) | "Lovely. Find another pair." | 用户消除任意第二对 → Step 3 |
| 3 | 等待最后一对 | 无额外引导 | "One more." | 用户消除最后一对 → Step 4 |
| 4 | 完成 | 全屏花瓣轻落 + 柔和钟声 | "That's all there is to it. ✨" → 2 秒后自动进入屏幕 0c | 自动 |

**容错处理**:
- 点错牌(两张不同图案):温柔水平抖动(8px,150ms,2 次)+ 不消除 + 不消耗任何"次数"。文案微调:"Try a different pair."
- 一直不操作 5 秒:第一对脉动加强(更亮但不闪烁,避免触发癫痫敏感)。15 秒还不操作:气泡多加一行 "Take your time. Tap two that look the same."
- 点中第一张但 10 秒不点第二张:第一张轻微"待命光晕";不取消选中。

**永远可跳过**:
- 屏幕右上角 `Skip ×`,字号 14sp,灰色但点击区 ≥ 48×48dp
- 点击 → 显示一个温和的二级确认:"Skip and start playing?" [Yes, skip] / [No, keep going]
- 选 Yes → 跳到屏幕 0c

**性能预算**:
- 6 张牌总渲染开销 < 5ms(单帧)
- 引导脉动用 GPU Shader,不消耗 CPU
- 屏幕 0b 进入到可交互 < 300ms

**埋点**:
```
onboarding_tutorial_started        (params: {time_since_welcome_ms})
onboarding_tutorial_step_completed (params: {step: 1|2|3, time_taken_ms, mistakes})
onboarding_tutorial_skipped        (params: {at_step: 1|2|3|4})
onboarding_tutorial_completed      (params: {total_time_ms, total_mistakes})
```

---

### 屏幕 0c · Comfort Settings

**目的**:让用户在第一次看到主游戏 UI **之前**,调整最影响体验的 3 个偏好。**只显示一次,不强迫,可一键过**。

**布局**:

```
┌─────────────────────────────────┐
│                                 │
│    Make it yours.               │ ← 字号 24sp,Serif
│    You can change these         │ ← 字号 14sp,灰 60%
│    anytime in Settings.         │
│                                 │
│    ┌─────────────────────────┐  │
│    │ Aa  Text size           │  │ ← 卡片高 80dp
│    │     ○ Smaller           │  │
│    │     ◉ Default           │  │ ← 默认选中
│    │     ○ Larger            │  │
│    └─────────────────────────┘  │
│                                 │
│    ┌─────────────────────────┐  │
│    │ 🌗  Theme               │  │
│    │     ◉ Light             │  │ ← 默认 Light
│    │     ○ Dark              │  │
│    │     ○ Auto (system)     │  │
│    └─────────────────────────┘  │
│                                 │
│    ┌─────────────────────────┐  │
│    │ 🔔  Sounds              │  │
│    │     [ ON / OFF ]        │  │ ← 默认 ON,大开关 64dp
│    └─────────────────────────┘  │
│                                 │
│         [Sounds good →]         │ ← 主按钮
│                                 │
└─────────────────────────────────┘
```

**交互**:
- 调任何选项 → **立即生效**(字号变化、主题切换、音效预览),让用户即时看到效果
- 字号变化时,本屏文字平滑过渡(150ms)
- 主题切换时,背景色淡入淡出(300ms)
- 音效开关切换时,播放一声轻柔风铃(`comfort_preview.wav`)
- 点 `Sounds good →` → 进入 Level 1

**默认值的选择理由**:
- **Default 字号**(中等):覆盖大多数人,极端再调
- **Light 主题**:中老年眼睛对深色背景里的白字反而疲劳;Light 默认更友好
- **Sounds ON**:风铃 + 钟声是核心 zen 体验的一部分;让用户先听到再决定关掉

**可访问性**:
- 三张卡片之间垂直间距 16dp,卡内 padding 16dp
- 单选按钮触控区扩展到整张卡片高度(80dp)
- 屏幕阅读器:卡片标题 + 当前选中值合并朗读("Text size, currently default. Tap to change.")

**文案库**:

| 元素 | 英语 | 中文 | 日语 |
|:--|:--|:--|:--|
| Title | Make it yours. | 调整成你喜欢的样子。 | 自分好みに。 |
| Subtitle | You can change these anytime in Settings. | 设置里随时可改。 | 設定でいつでも変更できます。 |
| Text size card | Text size | 字号 | 文字サイズ |
| Theme card | Theme | 主题 | テーマ |
| Sounds card | Sounds | 音效 | 音 |
| Smaller / Default / Larger | Smaller / Default / Larger | 小 / 默认 / 大 | 小 / 標準 / 大 |
| Light / Dark / Auto | Light / Dark / Auto (system) | 浅色 / 深色 / 跟随系统 | ライト / ダーク / システム |
| CTA | Sounds good → | 就这样 → | これで OK → |

**埋点**:
```
onboarding_comfort_shown
onboarding_comfort_changed       (params: {field: "font"|"theme"|"sound", from, to})
onboarding_comfort_completed     (params: {final_font, final_theme, final_sound, time_on_screen_ms})
```

---

## 六、跳过逻辑总表

| 在哪一屏跳过 | 流向 | 是否记录 |
|:--|:--|:--|
| Welcome → Skip tutorial | 屏幕 0c (Comfort) | `onboarding_skip_tapped` |
| Tutorial → 右上 Skip × → 确认 Yes | 屏幕 0c (Comfort) | `onboarding_tutorial_skipped` |
| Comfort → 没有 Skip,只能 Sounds good | Level 1 | `onboarding_comfort_completed` |

**关键约束**:Comfort 屏无 Skip 按钮,但默认值合理 + 一键过(`Sounds good →`),所以不构成阻力。这样能保证**每个用户都至少看了一次自己的字号/主题/音效偏好**——这对中老年用户极重要。

**已经完成 onboarding 的用户**:
- 在 `PlayerProfile.json` 写入 `onboarding_completed_at: <timestamp>`
- 下次启动直接进主菜单(跳过 0a/0b/0c)
- 即使用户卸载重装,只要 GPGS 云存档没删,也会读到这个标记 → 仍跳过

---

## 七、不引入的概念(MVP 阶段克制)

下面的概念在 onboarding 阶段**不出现**,留到游戏过程或 Stats / Settings 屏自然展示:

| 概念 | 为什么不在 onboarding 出现 | 在哪里第一次出现 |
|:--|:--|:--|
| 自由牌(free tile)规则 | Level 1 全是平铺;Level 5 起加堆叠时,点错堆叠的牌会有轻微提示气泡 | Level 5 第一次触发 |
| 提示(Hint)功能 | 第一次卡 > 30 秒,游戏自动柔光提示一对可消的牌(不显示 Hint 按钮) | 任意关 stuck 30 秒 |
| Mind Stats / Weekly Garden | 第一次通关完后,通关屏弹"Track your calm minutes"小卡片 | 通关屏 |
| 关卡难度 / 关卡数 | 主菜单 "For You Today" 推荐第一关,不显示难度数字 | 选关屏 |
| 设置项的高级开关(色弱模式、动效减弱) | Comfort 只放 3 个核心项,其他都在主 Settings 屏 | Settings 屏 |
| 广告 / 内购 / 评分 | 完全不出现 | 阶段 2 接入后,从第 5 关起出现激励视频(可选) |

---

## 八、可访问性总检查清单

| # | 项 | 验证方法 | 备注 |
|:--|:--|:--|:--|
| 1 | 所有触控目标 ≥ 48dp | Layout 调试模式 | 主按钮做到 56dp+ |
| 2 | 文字与背景对比度 ≥ 4.5:1 (WCAG AA) | WebAIM Contrast Checker | 灰色辅助文字需特别检查 |
| 3 | 不依赖颜色传递信息 | 单色滤镜审视 | 教学脉动用透明度变化,不用颜色 |
| 4 | 系统字号缩放生效 | 设备字体放大 1.5x 测试 | 卡片高度自动适配 |
| 5 | 屏幕阅读器朗读顺序合理 | TalkBack / VoiceOver | 见每屏「可访问性」节 |
| 6 | 动画可被系统"动效减弱"禁用 | 系统设置 → 减少动态效果 | 脉动 / 淡入淡出降级为瞬时切换 |
| 7 | 触控反馈不依赖纤细手势 | 单指、无长按、无滑动 | 整个 onboarding 只用单击 |
| 8 | 暗色模式对比度足够 | 暗色主题下复检 | 注意 0c 屏字号示例字色 |

---

## 九、埋点完整清单

总共 7 个事件,Firebase Analytics 标准格式:

```
onboarding_welcome_shown          { locale, font_scale, theme }
onboarding_begin_tapped           { time_on_screen_ms }
onboarding_skip_tapped            { time_on_screen_ms }

onboarding_tutorial_started       { time_since_welcome_ms }
onboarding_tutorial_step_completed{ step, time_taken_ms, mistakes }
onboarding_tutorial_skipped       { at_step }
onboarding_tutorial_completed     { total_time_ms, total_mistakes }

onboarding_comfort_shown
onboarding_comfort_changed        { field, from, to }
onboarding_comfort_completed      { final_font, final_theme, final_sound,
                                    time_on_screen_ms }
```

**关键指标**(阶段 2 关注):
- **教学完成率** = `tutorial_completed` / `tutorial_started`(目标 > 80%)
- **整体跳过率** = `skip_tapped` / `welcome_shown`(目标 < 30%)
- **平均教学耗时**(目标 30-90s,过短可能没好好玩,过长可能困惑)
- **教学第 1 步的平均错误次数**(> 1.0 说明引导不够明显)

---

## 十、阶段 2+ 的 A/B 测试候选

阶段 1 MVP **只发一个版本**,不做 A/B。阶段 2 Closed Testing 起,可基于 Firebase Remote Config 跑这些:

| 测试名 | 变体 A(对照) | 变体 B | 假设 |
|:--|:--|:--|:--|
| Welcome 文案 | "Play at your own pace." | "10 quiet minutes a day." | B 更具体可能转化率高 |
| 教学牌局大小 | 6 张 3 对 | 8 张 4 对 | A 更快完成,B 更扎实 |
| Comfort 必经 vs 可选 | 必经(无 Skip) | 可选(右上 Skip) | A 留存好;B 转化快 |
| Comfort 默认字号 | Default | Larger | B 适合 60+ 用户体感,可能减少早期流失 |

---

## 十一、与其他文档的关系

| 文档 | 关系 |
|:--|:--|
| `docs/UI规格.md` | onboarding 完成后**直接进入** UI规格 §4「游戏屏」(Level 1) |
| `docs/UI规格.md` §2 设计系统 | 本文档复用其字体、间距、色彩 token,**不重复定义** |
| `docs/架构纲要.md` §12 可访问性 | 第八节"可访问性总检查清单"与之对齐;落实层在该章 |
| `docs/架构纲要.md` §13 本地化 | 第五-六节文案库需进 LocalizationCatalog;首版仅英语,中/日预留 |
| `docs/架构纲要.md` §9 EventBus | 第九节埋点事件通过 EventBus 派发到 AnalyticsService |
| `docs/项目规划_v2.md` | 用户细分(本文档第三节)与项目规划「目标用户画像」对齐 |
| `design/prototypes/Demo.html` | 当前 Demo **没有** onboarding 屏;阶段 1 启动后用本文档实装到 Unity,Demo 不必反向加 |

---

## 十二、待定 / 阶段 1 启动前需决定

| # | 待定项 | 决定时机 | 影响 |
|:--|:--|:--|:--|
| 1 | 教学关 3 对图案的最终美术(樱花/竹叶/嫩芽是占位,需与主题包对齐) | 视觉资产生成后 | 替换占位即可 |
| 2 | 风铃声(`comfort_preview.wav`)与教学完成钟声的具体音频文件 | 阶段 1 Week 2 | 影响"zen 体感"质量 |
| 3 | 是否在 Welcome 屏加"Privacy in plain English"小链接 | 阶段 1 末 | 增加信任,但增加噪声 |
| 4 | 替别人下载场景是否加"Set up for someone older"分支 | 阶段 2 用户访谈后定 | 当前用 C 类共用 Skip 路径 |

---

## 十三、版本历史

| 版本 | 日期 | 变更 |
|:--|:--|:--|
| v1.0 | 2026-05-27 | 初版:3 屏完整流程(Welcome + Mini Tutorial + Comfort)、用户细分、跳过逻辑、可访问性清单、埋点、A/B 候选 |

---

**文档结束**

本文档是首次启动体验的**单一信息源**;实装到 Unity 时,代码直接对照本文档第五节屏幕规格 + 第八节可访问性清单。
