> **适用范围（2026-12-03）**：本文保留早期设计参考，其中海外人群、Unity/C#、Firebase、Google Play、14/30 关规模与平台数值不是当前微信首发要求。当前方向与规则以 [产品规划](项目规划_v2.md)、[架构纲要](架构纲要.md) 和 [项目状态](../PROJECT_STATUS.md) 为准；采用具体视觉或交互规格前核对当前实现，不把历史检查结果当作微信真机验收。

# Calm Tile Match · 设计 Token 索引

**版本**:v1.4(2026-05-27 B 任务 — §4.3 间距 token 段新增"棋盘专用 space"子表 6 项(`space.board.*`)+ §4.8 不透明度段新增"Tile 被遮挡专用 opacity"子表 5 项(`opacity.tile.*` Light/Dark 双值);源 UI规格 §3.4 / §2.7.1)
**编写日期**:2026-05-27
**适用阶段**:阶段 1 起永久维护
**关联文档**:《UI规格》§1(色彩/字号/间距/圆角原始定义)、《动效规格》§3(动效 token 原始定义)
**主要受众**:Unity 实装的 AI 工具 + 开发者 + 设计协作者

> **本文档定位**:把分散在 UI规格 §1 与 动效规格 §3 的所有 token **集中索引**,提供:
> ① 统一命名规范(点分式)
> ② Unity C# 实现的代码骨架
> ③ Light/Dark 主题映射规则
> ④ 待定 token 追踪
>
> **原始值**仍由各源文档定义,本文档**冲突以源文档为准**——但日常查找以本文档为入口。

---

## 一、为什么需要 Token 索引

Token 分散在多份文档里:
- 颜色 / 字号 / 间距 / 圆角 → UI规格 §1.2-§1.6
- 动效时长 / 缓动 / 距离 / 缩放 → 动效规格 §3
- 触感反馈 → 动效规格 §5
- 音效音量 → 动效规格 §5(分散在各动画里)

实装时,开发会问:"`#7A9E7E` 是 success 还是 accent?"、"按钮按下用哪个 ease?"、"对话框圆角和按钮圆角是同一个 token 吗?" —— 没集中索引就靠记忆,易出现"同一种颜色用了 3 种名字"的漂移。

**本文档解决**:一张索引表 + 命名规范 + Unity 实现骨架 = 所有 token 单点查找。

---

## 二、命名规范(Token Naming Convention)

### 2.1 形式

```
{category}.{subcategory}[.{variant}][.{state}]
```

**示例**:
- `color.bg.primary`
- `color.text.disabled`
- `color.accent.primary.dark`(深色主题下)
- `font.body.size.default`
- `dur.short`
- `ease.soft-pop`
- `space.4`
- `radius.md`

### 2.2 规则

| # | 规则 | 反例 |
|:--|:--|:--|
| 1 | 全部小写,词与词用 `-`(连字符) | ❌ `color.bgPrimary` / ❌ `color.bg_primary` |
| 2 | 层级用 `.` 分隔,**不超过 4 层** | ❌ `color.theme.light.bg.surface.primary` |
| 3 | category 是名词(color/font/space/dur/ease/radius/touch/opacity/shadow) | ❌ `colors.*`(复数) |
| 4 | 颜色/字号 token 永远跟语义,**不跟实现** | ❌ `color.green` / ✅ `color.success` |
| 5 | 数值型 token 用 1-6 编号或 sm/md/lg/full,**不用具体像素** | ❌ `space.16px` / ✅ `space.3` |
| 6 | 状态变体用 `.state`(disabled/hover/pressed),不用前缀 | ❌ `color.disabled.text` / ✅ `color.text.disabled` |

### 2.3 Token 的"语义层"与"原值层"

```
语义层(本文档定义)       原值层(UI规格 §1.2 定义)
color.bg.primary    →    #F7F4ED  (Light 主题)
                    →    #1F2820  (Dark 主题)
```

实装时**只引用语义层名字**(`color.bg.primary`),不引用原值。主题切换由 ThemeManager 在原值层做映射。

---

## 三、Unity C# 实现约定

### 3.1 推荐骨架

```csharp
// 文件:Assets/_Project/Scripts/UI/Tokens/DesignTokens.cs
namespace FelixLiu.CalmTileMatch.UI
{
    public static class Tokens
    {
        public static class Color
        {
            public static class Bg
            {
                public static UnityEngine.Color Primary  => Theme.Get("color.bg.primary");
                public static UnityEngine.Color Card     => Theme.Get("color.bg.card");
                public static UnityEngine.Color Surface  => Theme.Get("color.bg.surface");
            }
            public static class Text
            {
                public static UnityEngine.Color Primary   => Theme.Get("color.text.primary");
                public static UnityEngine.Color Secondary => Theme.Get("color.text.secondary");
                public static UnityEngine.Color Disabled  => Theme.Get("color.text.disabled");
            }
            public static class Accent
            {
                public static UnityEngine.Color Primary   => Theme.Get("color.accent.primary");
                public static UnityEngine.Color Secondary => Theme.Get("color.accent.secondary");
            }
            public static UnityEngine.Color Success => Theme.Get("color.success");
            public static UnityEngine.Color Warning => Theme.Get("color.warning");
            public static UnityEngine.Color Error   => Theme.Get("color.error");
        }

        public static class Font
        {
            public static class Size
            {
                // 单位:sp(已考虑系统字号缩放)
                public static float Display => Scale.Apply(32f);
                public static float H1      => Scale.Apply(24f);
                public static float H2      => Scale.Apply(20f);
                public static float Body    => Scale.Apply(18f);
                public static float Caption => Scale.Apply(14f);
                public static float Button  => Scale.Apply(20f);
            }
        }

        public static class Space
        {
            public const float _1 = 4f;
            public const float _2 = 8f;
            public const float _3 = 16f;
            public const float _4 = 24f;
            public const float _5 = 32f;
            public const float _6 = 48f;
        }

        public static class Radius
        {
            public const float Sm   = 8f;
            public const float Md   = 12f;
            public const float Lg   = 20f;
            public const float Full = 999f;
        }

        public static class Touch
        {
            public const float MinTarget = 48f;  // dp
            public const float MinSpacing = 8f;
        }

        public static class Dur  /* 见 动效规格 §3.1,这里只索引 */
        {
            public const float Instant       = 0f;
            public const float Micro         = 0.08f;
            public const float Short         = 0.15f;
            public const float Base          = 0.30f;
            public const float Relaxed       = 0.45f;
            public const float Signature     = 0.60f;
            public const float Ambient       = 4.00f;
            public const float LongAmbient   = 6.00f;
        }

        public static class Ease  /* 见 动效规格 §3.2,这里只索引 */
        {
            public const DG.Tweening.Ease Enter    = DG.Tweening.Ease.OutCubic;
            public const DG.Tweening.Ease Exit     = DG.Tweening.Ease.InCubic;
            public const DG.Tweening.Ease Through  = DG.Tweening.Ease.InOutCubic;
            public const DG.Tweening.Ease SoftPop  = DG.Tweening.Ease.OutBack;
            public const DG.Tweening.Ease Gentle   = DG.Tweening.Ease.OutSine;
            public const DG.Tweening.Ease Tactile  = DG.Tweening.Ease.OutQuart;
            // ease.shake 是自定义 AnimationCurve,在 ShakeCurve.asset
        }
    }
}
```

### 3.2 反模式

```csharp
// ✗ 错误 1:直接硬编码颜色
image.color = new Color(0xF7 / 255f, 0xF4 / 255f, 0xED / 255f);

// ✗ 错误 2:语义错位
errorBanner.color = Tokens.Color.Accent.Primary;  // 错误应该用 Error

// ✗ 错误 3:绕过主题系统
image.color = Tokens.Color.Bg.Primary;
// 后来在 Dark Theme 下不变 —— 因为缓存了 Light 值
// 应该订阅 ThemeChanged 事件,主题变化时刷新

// ✗ 错误 4:用具体像素
RectTransform.anchoredPosition = new Vector2(16f, 0);  // 不要硬编码
RectTransform.anchoredPosition = new Vector2(Tokens.Space._3, 0);  // ✓
```

---

## 四、Token 索引总表

### 4.1 颜色 Token(`color.*`)

| Token 名 | Light 主题值 | Dark 主题值 | 用途 | 源文档 |
|:--|:--|:--|:--|:--|
| `color.bg.primary` | `#F7F4ED` | `#1F2820` | 全局背景 | UI规格 §1.2 |
| `color.bg.surface` | `#EDE8DC` | `#243025` | 次级表面 | UI规格 §1.2 |
| `color.bg.card` | `#FFFFFF` | `#2A3329` | 卡片背景 | UI规格 §1.2 |
| `color.bg.elevated` 🆕 | `#FFFFFF`(同 card,靠阴影区分) | `#353F33` | 卡片之上的卡片 / 模态容器 | UI规格 §1.2(A5 新增) |
| `color.text.primary` | `#2E3A2C` | `#E5E2D6` | 主文本 | UI规格 §1.2 |
| `color.text.secondary` | `#6B7567` | `#9DA89B` | 次级文本 | UI规格 §1.2 |
| `color.text.disabled` | `#A9AFA7` | `#5A6259` ✅ | 禁用文本(WCAG 豁免) | UI规格 §1.2(A5 锁定) |
| `color.accent.primary` | `#7A9E7E` | `#9CC4A0` | 主强调(jade) | UI规格 §1.2 |
| `color.accent.secondary` | `#D9B98E` | `#C9A87E` ✅ | 次强调(amber,深色下略降饱和) | UI规格 §1.2(A5 锁定) |
| `color.success` | `#7A9E7E` | `#9CC4A0` | 成功 = accent.primary 别名 | UI规格 §1.2 |
| `color.warning` | `#D9B98E` | `#C9A87E` | 警告 = accent.secondary 别名 | UI规格 §1.2 |
| `color.error` | `#C77B5B` | `#D89376` ✅ | 错误(柔和赭红,深色下提亮) | UI规格 §1.2(A5 锁定) |
| `color.border.subtle`(原 `color.divider`)| `#E0DDD4` | `#3A4439` ✅ | 分割线 / 卡片细边 | UI规格 §1.2(A5 锁定 + 改名) |
| `color.tile.bg.default` | `#FFFFFF` | `#2A3329` | 牌面默认 = bg.card 别名 | 待显式定义,**待定 #2** |
| `color.tile.bg.selected` | `#7A9E7E15` | `#9CC4A025` | 牌面选中(accent + 15% 不透明) | 待显式定义,**待定 #2** |
| `color.tile.border.selected` | `#7A9E7E` | `#9CC4A0` | 牌面选中描边 | 待显式定义,**待定 #2** |
| `color.overlay.modal` | `rgba(0,0,0,0.40)` | `rgba(0,0,0,0.60)` | 模态背后黑色蒙层 | UI规格 §1.2(A5 正式收录) |

> **A5 lock-down 状态**:✅ = 2026-05-27 A5 任务正式定值,UI规格 §1.2 同步;🆕 = A5 新增 token。**所有 ⚠️ "估算值"标记已清除**。
>
> **改名说明**:原 `color.divider` 更名为 `color.border.subtle`,语义更清晰(既用于分割线也用于卡片细边);旧名作为 alias 在迁移期保留,阶段 1 实装时统一用新名。

#### 4.1.1 文字-背景搭配规则(WCAG AA 强制)

详细审计见 [[可访问性自检报告]]。下表为**实装时必须遵守**的搭配约束:

| 文字 | 背景 | 对比度(Light)| 状态 | 适用范围 |
|:--|:--|:--|:--|:--|
| `text.primary` | `bg.primary` / `bg.card` / `bg.surface` | 10-12:1 | ✅ | 所有正文首选 |
| `text.secondary` | `bg.primary` / `bg.card` | ~4.5:1 | ⚠️ 边缘 | **最小字号锁定 16sp**,小于 16sp 必须改用 `text.primary` |
| `text.primary` | `accent.primary`(jade) | ~4.0:1 | ✅ | Primary 按钮文字首选(按钮字号 ≥20sp,过大文本 3:1 阈值) |
| 白色 `#FFFFFF` | `accent.primary` | 2.95:1 | ❌ **禁用** | 任何字号均不通过 |
| `text.primary` | `accent.secondary`(amber) | ~6.4:1 | ✅ | Amber 卡片/标签上的文字 |
| 白色 `#FFFFFF` | `accent.secondary` | 1.85:1 | ❌ **禁用** | 任何字号均不通过 |
| 白色 `#FFFFFF` | `color.error` | 3.28:1 | ⚠️ 仅 ≥18pt | 异常状态 UI 规格已不使用 error 色,此项仅作底线 |
| `text.disabled` | 任何 bg | 2-3:1 | WCAG 豁免 | **仅用于真正不可交互元素**,禁止用作正文/占位 hint |

**两条铁律**:
1. **白色文字永远不能直接放在 `accent.*` 色面上**——若产品视觉确需"白底深色按钮"风格,把白色文字放在 `bg.card` 上,把强调用边框/图标体现
2. **`text.disabled` 仅用于灰显的不可点元素**,不能用作"次要正文"——次要正文统一用 `text.secondary` 并配 ≥16sp

### 4.2 字体 Token(`font.*`)

| Token 名 | 值 | 用途 | 源文档 |
|:--|:--|:--|:--|
| `font.family.latin` | `Inter` | 拉丁字符 | UI规格 §1.3 |
| `font.family.cjk` | `Noto Sans CJK` | 中文/日文/韩文 | UI规格 §1.3 |
| `font.weight.regular` | 400 | 正文 | UI规格 §1.3 |
| `font.weight.semibold` | 600 | H2 / 按钮 | UI规格 §1.3 |
| `font.weight.bold` | 700 | Display / H1 | UI规格 §1.3 |
| `font.size.display` | 32sp(N)/40sp(L)/48sp(XL) | 主标题 | UI规格 §1.3 |
| `font.size.h1` | 24sp/30sp/36sp | 屏幕标题 | UI规格 §1.3 |
| `font.size.h2` | 20sp/25sp/30sp | 段落标题 | UI规格 §1.3 |
| `font.size.body` | 18sp/24sp/30sp | 正文 | UI规格 §1.3 |
| `font.size.body-sm` | 16sp/20sp/24sp | 次级正文 | UI规格 §1.3 |
| `font.size.caption` | 14sp/18sp/22sp | 标签(底线 14sp) | UI规格 §1.3 |
| `font.size.button` | 20sp/25sp/30sp | 按钮文字 | UI规格 §1.3 |
| `font.size.min-absolute` | 16sp | 绝对最小字号(Caption 在 Normal 档也必须 ≥) | UI规格 §1.3 |
| `font.line-height.tight` | 1.2 | 大标题 / display | 本索引新增,**待定 #7** |
| `font.line-height.normal` | 1.5 | 正文(WCAG 1.4.12 推荐底线)| 本索引新增,**待定 #7** |
| `font.line-height.relaxed` | 1.7 | 老年友好长段落 / Comfort 屏说明文字 | 本索引新增,**待定 #7** |

**字号档位 N/L/XL** 对应 Comfort 设置的 Smaller/Default/Larger(实际:N=18sp 是 Default,L=24sp 是 Larger,XL=30sp 是更大档,需在 Comfort 屏增加)。**待定 #3**:档位数与文案最终对齐。

### 4.3 间距 Token(`space.*`)

| Token 名 | 值 | 用途 | 源文档 |
|:--|:--|:--|:--|
| `space.1` | 4dp | 元素内紧贴 | UI规格 §1.4 |
| `space.2` | 8dp | 元素间小间距 | UI规格 §1.4 |
| `space.3` | 16dp | 段落 / 卡片内 padding | UI规格 §1.4 |
| `space.4` | 24dp | 卡片间 / 页面 padding | UI规格 §1.4 |
| `space.5` | 32dp | 大段间隔 | UI规格 §1.4 |
| `space.6` | 48dp | 屏幕级分区 | UI规格 §1.4 |

**棋盘专用 space**(B 任务 2026-05-27 新增,源 UI规格 §3.4 棋盘 Safe Area 段):

| Token 名 | 值 | 用途 |
|:--|:--|:--|
| `space.board.safe.top` | 16dp + `safe-area-inset-top` | 棋盘容器顶部内边距(让位刘海 / 状态栏)|
| `space.board.safe.bottom` | 24dp + `safe-area-inset-bottom` | 棋盘容器底部内边距(让位 home indicator,故比顶部大)|
| `space.board.safe.x` | 16dp + `safe-area-inset-left/right`(竖屏)/ 48dp(横屏)| 棋盘容器左右内边距 |
| `space.board.tile-gutter` | 12dp | **最外圈 Tile 到容器圆角内边的最小距离**(Demo v0.1 此值为 0,本 token 是修补依据)|
| `space.board.topbar-height` | 56dp(字号 ×2 时弹性增至 80dp)| 顶部栏(关卡名 + ⏸)固定高度 |
| `space.board.bottombar-height` | 96dp(字号 ×2 时弹性增至 120dp)| 底部辅助按钮区(Hint / Undo / Shuffle)固定高度 |

### 4.4 圆角 Token(`radius.*`)

| Token 名 | 值 | 用途 | 源文档 |
|:--|:--|:--|:--|
| `radius.sm` | 8dp | 小按钮 / 标签 | UI规格 §1.5 |
| `radius.md` | 12dp | 卡片 / 输入框 / 牌面 | UI规格 §1.5 |
| `radius.lg` | 20dp | 大按钮 / 弹窗 | UI规格 §1.5 |
| `radius.full` | 999dp | 圆形按钮 | UI规格 §1.5 |

**禁用 `radius.none`(0dp)** —— 详见 UI规格 §1.5。

### 4.5 触控 Token(`touch.*`)

| Token 名 | 值 | 用途 | 源文档 |
|:--|:--|:--|:--|
| `touch.min-target` | 48dp | 所有可点击元素最小尺寸 | UI规格 §1.6 |
| `touch.recommended` | 56dp | 主 CTA 按钮推荐尺寸 | Onboarding §五屏 0a |
| `touch.min-spacing` | 8dp | 相邻可点击元素最小间距 | UI规格 §1.6 |

### 4.6 时长 Token(`dur.*`) — **完整定义见动效规格 §3.1**

| Token | 值 | 索引 |
|:--|:--|:--|
| `dur.instant` | 0ms | Reduced Motion |
| `dur.micro` | 80ms | 按钮按下 |
| `dur.short` | 150ms | 牌选中、Toggle |
| `dur.base` | 300ms | 屏幕转场 |
| `dur.relaxed` | 450ms | 牌消除、卡片浮现 |
| `dur.signature` | 600ms | 通关、Welcome |
| `dur.ambient` | 4000ms | 呼吸光晕周期 |
| `dur.long-ambient` | 6000ms | 背景渐变呼吸 |

### 4.7 缓动 Token(`ease.*`) — **完整定义见动效规格 §3.2**

| Token | DOTween Ease | 索引 |
|:--|:--|:--|
| `ease.enter` | `OutCubic` | 入场 |
| `ease.exit` | `InCubic` | 退场 |
| `ease.through` | `InOutCubic` | 状态切换 |
| `ease.soft-pop` | `OutBack`(overshoot=1.05) | 模态/通关 |
| `ease.gentle` | `OutSine` | 呼吸/脉动 |
| `ease.tactile` | `OutQuart` | 按钮触感 |
| `ease.shake` | 自定义 AnimationCurve | 错误抖动 |

### 4.8 距离 / 缩放 / 不透明度 Token — **完整定义见动效规格 §3.3**

| Token | 值 | 索引 |
|:--|:--|:--|
| `dist.nudge-x` | ±6dp | 抖动横向 |
| `dist.lift-y` | -4dp | 牌选中上浮 |
| `dist.drop-y` | +20dp → 0 | 卡片入场 |
| `scale.press` | 0.96 | 按钮按下 |
| `scale.pop` | 1.05 | 入场 overshoot |
| `scale.breath-min` | 1.00 | 呼吸下限 |
| `scale.breath-max` | 1.03 | 呼吸上限 |
| `opacity.idle-pulse-min` | 0.55 | 脉动最暗 |
| `opacity.disabled` | 0.40 | 不可用元素 |

**Tile 被遮挡专用 opacity**(B 任务 2026-05-27 新增,源 UI规格 §2.7.1):

| Token 名 | Light | Dark | 用途 |
|:--|:--|:--|:--|
| `opacity.tile.free` | 1.00 | 1.00 | 可点击牌(参考值,实际不应用 alpha)|
| `opacity.tile.blocked-partial.light` | 0.55 | — | Light 模式,部分被压牌(两侧有 Tile 但顶上无)|
| `opacity.tile.blocked-partial.dark` | — | 0.65 | Dark 模式同上(因 Dark 背景深需抬高)|
| `opacity.tile.blocked-covered.light` | 0.35 | — | Light 模式,完全被压牌(上方有 Tile 覆盖 ≥50%)|
| `opacity.tile.blocked-covered.dark` | — | 0.50 | Dark 模式同上 |

**为什么 Dark 值更高**:Dark 主题背景本身已深,Tile 用浅色 `bg.card`;若 Dark 沿用 Light 的 0.35,Tile 几乎融入背景不可见。Dark 整体抬高 0.10-0.15,保留"被压"语义弱化的同时维持可读。

### 4.9 阴影 Token(`shadow.*`)

A5 lock-down(2026-05-27):UI规格 §1.2 已正式收录 3 级阴影,本表为最终值。

| Token 名 | Light 值 | Dark 值 | 用途 |
|:--|:--|:--|:--|
| `shadow.sm` | `0 1px 2px rgba(46,58,44,0.06)` | `0 1px 2px rgba(0,0,0,0.30)` | 牌面、Toggle、小按钮 |
| `shadow.md` | `0 2px 8px rgba(46,58,44,0.08)` | `0 2px 8px rgba(0,0,0,0.40)` | 卡片、Hint 气泡 |
| `shadow.lg` | `0 8px 24px rgba(46,58,44,0.12)` | `0 8px 24px rgba(0,0,0,0.50)` | 弹窗、Modal、通关面板 |

**Dark 模式补偿规则**:Dark 主题阴影的不透明度比 Light 高 4-5 倍(0.30/0.40/0.50 vs 0.06/0.08/0.12),但**仍然不足以让"卡片之上的卡片"可见**;Dark 模式额外用 `color.bg.elevated` (#353F33) 色阶提亮区分(见 UI规格 §1.2.1 色阶层级图)。

### 4.10 层级 Z-Order Token(`layer.*`) — **新增**

Unity Canvas 排序约定:

| Token 名 | 值 | 用途 |
|:--|:--|:--|
| `layer.background` | 0 | 棋盘背景、主题渐变 |
| `layer.board` | 10 | 牌面 |
| `layer.tile-effects` | 20 | 牌选中描边、粒子 |
| `layer.hud` | 30 | 顶部分数、Hint 按钮 |
| `layer.overlay` | 40 | 暂停 / 通关蒙层 |
| `layer.modal` | 50 | 暂停 / 通关面板 |
| `layer.toast` | 60 | 全局提示 |
| `layer.tutorial-guide` | 70 | Onboarding 引导脉动 |

**待定 #5**:架构纲要 §9 Render 章节落实。

### 4.11 描边 / 焦点 Token(`outline.*`)— **新增**

WCAG 2.1 SC 2.4.7 Focus Visible 强制要求,且 Unity UGUI 默认 ColorTint 不够明显。本索引锁定 outline token:

| Token 名 | 值 | 用途 |
|:--|:--|:--|
| `outline.focus.color` | `color.accent.secondary`(warm amber `#D9B98E`)| 键盘 / 遥控器焦点描边色 |
| `outline.focus.width` | 2dp | 焦点描边粗细 |
| `outline.focus.offset` | 2dp | 描边与元素之间的留白(防止贴边)|
| `outline.selected.color` | `color.accent.primary`(jade `#7A9E7E`)| 牌被选中描边色 |
| `outline.selected.width` | 1.5dp | 牌被选中描边粗细 |
| `outline.error.color` | `color.error`(`#C77B5B`)| 输入错误描边(MVP 没有输入框,预占)|
| `outline.error.width` | 2dp | 错误描边粗细 |

**为什么 focus 用 amber 而不是 jade**:jade 已用于"牌选中",amber 用于"键盘焦点",颜色冲突避免,且 amber 在两套主题下对所有 bg 对比度均 ≥3:1。

~~**待定 #8**:架构纲要 §12 需定义 `FocusManager` 与 Selectable 自定义 outline 的接入。~~ ✅ **2026-05-27 A3 完成**(架构纲要 §12.6 已锁定 FocusManager 完整契约)

---

## 五、Light → Dark 主题映射规则

实装时,ThemeManager 监听系统主题 + 用户偏好,变化时:

1. 遍历所有用 `Tokens.Color.*` 引用的组件
2. 触发 `OnThemeChanged` 事件
3. 各 UI 组件订阅事件,刷新颜色属性
4. 加 `dur.base`(300ms) `ease.through` 过渡

**禁止**:直接读取主题值后缓存(导致主题切换不响应)。

---

## 六、待定 Token 追踪

| # | 待定项 | 源 | 建议时机 |
|:--|:--|:--|:--|
| ~~1~~ | ~~Dark 主题 5 个颜色正式定值~~ | ~~UI规格 §1.2~~ | ✅ **2026-05-27 A5 完成**(text.disabled / accent.secondary / error / border.subtle / shadow.* 全部锁定 + 新增 bg.elevated)|
| 2 | `color.tile.bg.selected` 与 `color.tile.border.selected` 显式 token 化 | UI规格 §1.2 + §1.6 | 阶段 1 启动前 |
| 3 | 字号档位数(2 档 N/L 还是 3 档 N/L/XL),与 Onboarding §五屏 0c 文案对齐 | UI规格 §1.3 + Onboarding §五 | 阶段 1 Week 1 |
| ~~4~~ | ~~阴影 3 级(sm/md/lg)正式收录~~ | ~~UI规格 §1.2~~ | ✅ **2026-05-27 A5 完成**(UI规格 §1.2 已收录)|
| 5 | Layer Z-Order 在架构纲要 §9 Render 章节落实 | 架构纲要 §9 | 阶段 1 启动前 |
| 6 | 局部色调子系统(关卡难度色阶 / 主题包扩展色板) | 阶段 2 主题包功能时 | 阶段 2 启动时 |
| ~~7~~ | ~~`font.line-height.*` 三档在 UI规格 §1.3 正式收录~~ | ~~UI规格 §1.3~~ | ✅ **2026-05-27 A1 完成**(UI规格 §1.3.1 reflow 规则关联收录)|
| ~~8~~ | ~~`FocusManager` + Selectable 自定义 outline 在架构纲要 §12 落实~~ | ~~架构纲要 §12~~ | ✅ **2026-05-27 A3 完成**(架构纲要 §12.6 FocusManager 完整契约,含 FocusGroup/FocusTrap/RememberFocus 三件套 + 8 屏 Tab 顺序 + F01-F10 测试矩阵)|

**剩余待定**:#2 / #3 / #5 / #6 共 4 项。A 组完成 A3 后,Token 索引层已 5 项闭环(1/4/7/8 done + outline.focus.* 已被消费),剩 #5(layer Z-Order)是架构纲要域,#2/#3/#6 留阶段 1 关卡/字号/主题包真正动工时再定。

---

## 七、与其他文档的关系

| 文档 | 关系 |
|:--|:--|
| `docs/UI规格.md` §1.2-§1.6 | 颜色 / 字号 / 间距 / 圆角 / 触控 **原值定义**;本索引引用 |
| `docs/动效规格.md` §3 | 动效 token **原值定义**;本索引索引 |
| `docs/Onboarding设计.md` | 直接引用本索引,不重复定义 token |
| `docs/架构纲要.md` §13 本地化 | LocalizationCatalog 与 `font.family.*` 配合(CJK/Latin 字体切换) |
| `Assets/_Project/Scripts/UI/Tokens/DesignTokens.cs`(未来) | 本索引第三节是该文件的骨架 |

---

## 八、版本历史

| 版本 | 日期 | 变更 |
|:--|:--|:--|
| v1.4 | 2026-05-27 | **B 任务 棋盘 safe-area + 被压牌灰度规范**:§4.3 间距 token 段新增"棋盘专用 space"子表 6 项(safe.top/bottom/x + tile-gutter + topbar/bottombar height);§4.8 不透明度段新增"Tile 被遮挡专用"子表 5 项(free / blocked-partial.{light,dark} / blocked-covered.{light,dark}),Dark 整体抬高 0.10-0.15 解决 Demo 实测 Dark 主题下被压牌融入背景不可读问题 |
| v1.3 | 2026-05-27 | **A3 FocusManager 联动闭环**:§4.11 描边 token 段补"待定 #8 已闭环"标记;§六待定追踪 #8 划掉并标记完成,剩余待定从 5 项缩到 4 项(#2 tile / #3 字号 / #5 layer / #6 主题包,均不阻塞 §5.5 进度);本次仅状态联动,无 token 值改动 |
| v1.2 | 2026-05-27 | **A5 Dark 主题 lock-down**:§4.1 表去除所有 ⚠️ 估算值标记,5 处 dark 色值正式锁定(`text.disabled.dark` #5A6259 / `accent.secondary.dark` #C9A87E / `error.dark` #D89376 / `border.subtle.dark` #3A4439 改名自 divider / `shadow.dark.*` 三级);**新增 `color.bg.elevated`**(Light #FFFFFF / Dark #353F33,解决 Dark 模式阴影失效问题);§4.9 阴影正式化补充"Dark 补偿规则";§六待定追踪 #1/#4/#7 闭环(剩 #2/#3/#5/#6/#8) |
| v1.1 | 2026-05-27 | 应用 WCAG 自检反馈:**§4.1.1 新增文字-背景搭配规则表**(锁定"白色禁用于 accent 面"两条铁律);§4.2 新增 `font.line-height.*` 三档;**§4.11 新增描边 / 焦点 token**(`outline.focus.*` / `outline.selected.*`);§六待定追踪扩到 8 项 |
| v1.0 | 2026-05-27 | 初版:命名规范、Unity C# 骨架、9 类 token(color/font/space/radius/touch/dur/ease/dist + shadow + layer)完整索引、Light/Dark 映射规则、6 项待定追踪 |

---

**文档结束**

实装时:用 token 名查本索引第四节 → 知道当前值 → 知道源文档(若需修改) → 在源文档改 → 本索引同步;**禁止在代码里硬编码原值**。
