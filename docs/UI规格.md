> **适用范围（2026-12-03）**：本文保留早期设计参考，其中海外人群、Unity/C#、Firebase、Google Play、14/30 关规模与平台数值不是当前微信首发要求。当前方向与规则以 [产品规划](项目规划_v2.md)、[架构纲要](架构纲要.md) 和 [项目状态](../PROJECT_STATUS.md) 为准；采用具体视觉或交互规格前核对当前实现，不把历史检查结果当作微信真机验收。

# Calm Tile Match · UI 规格文档

**版本**：v1.3(2026-05-27 B — §3.4 棋盘 Safe Area + 横屏适配 + Z-Layer 段新增;§2.7 Tile 加 §2.7.1 多档被遮挡规范 + Light/Dark 双主题 opacity 数值 + Unity 实装契约)
**编写日期**：2026-05-26
**适用阶段**：阶段 1 MVP（8 屏覆盖）
**关联文档**：《架构纲要》第十二章（可访问性）、第十三章（本地化）
**配套文件**：`../design/prototypes/UI原型.html`（可交互原型）
**主要受众**：AI 代码生成工具 + 开发者本人

---

## 一、设计原则

### 1.1 视觉语言

* **禅意（Zen）**：低饱和、自然色调、留白充分、动效柔和
* **治愈（Calm）**：避免红色 / 闪烁 / 急促动画，颜色趋向米白、淡绿、暖橙、雾蓝
* **老年友好**：大字号、大触控、高对比度、不依赖颜色传达信息
* **极简**：每屏一个核心任务，避免多层菜单嵌套（> 3 层为禁忌）

### 1.2 色彩系统

**主色板（Default 主题：自然山水）**：

| Token | Hex | 用途 |
| :--- | :--- | :--- |
| `--bg-primary` | `#F7F4ED` | 全局背景（米白） |
| `--bg-card` | `#FFFFFF` | 卡片背景 |
| `--bg-surface` | `#EDE8DC` | 次级表面 |
| `--text-primary` | `#2E3A2C` | 主文本（深绿黑） |
| `--text-secondary` | `#6B7567` | 次级文本 |
| `--text-disabled` | `#A9AFA7` | 禁用文本 |
| `--accent-primary` | `#7A9E7E` | 主强调（柔和绿） |
| `--accent-secondary` | `#D9B98E` | 次强调（暖沙） |
| `--success` | `#7A9E7E` | 成功（同 accent） |
| `--warning` | `#D9B98E` | 警告（同次强调） |
| `--error` | `#C77B5B` | 错误（柔和赭红，不刺眼） |
| `--divider` | `#E0DDD4` | 分割线 |
| `--shadow` | `rgba(46,58,44,0.08)` | 阴影 |

**深色模式色板（Dark Theme,A5 lock-down v1.1 完整版)**：

| Token | Hex / 值 | 实测对比度(vs `--bg-primary` dark) | 用途 |
| :--- | :--- | :--- | :--- |
| `--bg-primary` | `#1F2820` | (基准) | 全局背景(深森林) |
| `--bg-surface` | `#243025` | — | 次级表面(分组背景) |
| `--bg-card` | `#2A3329` | — | 卡片背景 |
| `--bg-elevated` ✨ | `#353F33` | — | 卡片之上的卡片 / 模态容器(dark 模式因阴影弱,用色阶区分层级) |
| `--text-primary` | `#E5E2D6` | **11.72:1** ✅ | 主文本(米色) |
| `--text-secondary` | `#9DA89B` | **6.15:1** ✅ | 次级文本(WCAG AA 正文通过) |
| `--text-disabled` ✨ | `#5A6259` | 2.41:1(WCAG 豁免) | 禁用文本(仅不可交互元素) |
| `--accent-primary` | `#9CC4A0` | — | 主强调(更亮的绿,Light 的 jade `#7A9E7E` 在 dark 下提亮) |
| `--accent-secondary` ✨ | `#C9A87E` | — | 次强调(amber 略降饱和度,深色模式视觉舒适) |
| `--error` ✨ | `#D89376` | **6.05:1** ✅(作为正文) | 错误(柔和赭红,亮度提升以在深色背景上可读) |
| `--border-subtle` ✨ | `#3A4439` | 1.50:1(分割线豁免) | 分割线 / 卡片边缘(等同 Light 的 `--divider`) |
| `--shadow-sm` ✨ | `0 1px 2px rgba(0,0,0,0.30)` | — | 小阴影:牌面、Toggle |
| `--shadow-md` ✨ | `0 2px 8px rgba(0,0,0,0.40)` | — | 中阴影:卡片、Hint 气泡 |
| `--shadow-lg` ✨ | `0 8px 24px rgba(0,0,0,0.50)` | — | 大阴影:Modal / 通关面板 |
| `--overlay-modal` ✨ | `rgba(0,0,0,0.60)` | — | Modal 背后黑色蒙层(比 Light 的 0.40 加深,适配深色背景) |

> ✨ = A5 锁定的新值或正式化(v1.1,2026-05-27);之前在《设计Token索引》§4.1 标注 ⚠️"估算值"的 5 项已全部去除标记。

**对比度自检规则**：
* 所有正文 ≥ 4.5:1(WCAG AA)
* 大字(≥18pt 或 ≥14pt bold)≥ 3:1
* 非文本 UI 组件(按钮边框 / 图标 / focus 环)≥ 3:1
* 禁用元素 / 装饰性分割线 WCAG 豁免,但仍保持视觉可识别(≥ 1.5:1)

#### 1.2.1 深色模式色阶层级图

```
亮度 ─────────────────────────────────────►
#1F2820        #243025      #2A3329       #353F33
bg.primary     bg.surface   bg.card       bg.elevated
全屏背景        分组背景      卡片          卡片上的卡片/模态
        ↑              ↑            ↑
        分组容器        放卡片        放升级卡片
                                     (避免阴影在暗底失效)
```

**Light 模式的 elevated 等价物**:Light 主题不需要 `bg.elevated` 单独色值(全部 `#FFFFFF`),用更大阴影 `--shadow-lg` 区分层级。Dark 模式由于阴影在深色背景上几乎不可见,必须**用色阶提亮**才能让"被抬起"的卡片读起来"在上面"(Material Design 称之为 elevation tinting)。

#### 1.2.2 禁用态 / 状态色映射(无需新增 token,用既有组合)

| 状态 | Light | Dark |
| :--- | :--- | :--- |
| Primary 按钮启用 | bg=`#7A9E7E` text=`#2E3A2C` | bg=`#9CC4A0` text=`#1F2820` |
| Primary 按钮禁用 | bg=`#A9AFA7`(text.disabled)text=`#FFFFFF` | bg=`#5A6259`(text.disabled)text=`#2A3329`(bg.card) |
| Toggle 开 | bg=`#7A9E7E` | bg=`#9CC4A0` |
| Toggle 关 | bg=`#A9AFA7` | bg=`#5A6259` |
| Slider 已选段 | `#7A9E7E` | `#9CC4A0` |
| Slider 未选段 | `#E0DDD4`(divider)| `#3A4439`(border.subtle)|
| Tile 选中描边 | `#7A9E7E` 1.5dp | `#9CC4A0` 1.5dp |
| Modal 蒙层 | `rgba(46,58,44,0.40)`| `rgba(0,0,0,0.60)` |

> **不引入独立的 `accent.disabled.dark` token**:禁用按钮 = `text.disabled` 作为 bg + `bg.card` 作为 text,Light/Dark 各自的两个 token 已涵盖。引入第三个 token 反而增加维护负担。

### 1.3 字体系统

| 用途 | 字体 | 默认字号（Normal 档） | Large 档 | XLarge 档 |
| :--- | :--- | :--- | :--- | :--- |
| 主标题（Display） | Inter Bold / Noto Sans CJK Bold | 32sp | 40sp | 48sp |
| 屏幕标题（H1） | 同上 | 24sp | 30sp | 36sp |
| 段落标题（H2） | 同上 Semibold | 20sp | 25sp | 30sp |
| 正文（Body） | Inter Regular / Noto Sans CJK Regular | 18sp | 24sp | 30sp |
| 次级正文 | 同上 | 16sp | 20sp | 24sp |
| 标签（Caption） | 同上 | 14sp | 18sp | 22sp |
| 按钮文字 | Inter Semibold | 20sp | 25sp | 30sp |

**最小字号绝对底线**：16sp（即使 Caption 在 Normal 档也不能更小，避免老年用户看不清）。

**字重选择**：避免 Light（重量 < 400）字体，老年用户会觉得"虚"。

### 1.3.1 字号 ×2 Reflow 规则（WCAG 1.4.4 + 1.4.10 强制)

> **背景**:老年用户大量在 Android 系统设置里把"字体大小"或"显示大小"拉到 200% 或更高。本节定义 App 在系统字体放大 ×2 时的视觉契约。**所有 8 屏均须遵守**;不能依赖"应用内字号档"绕过(应用内 Normal/Large/XLarge 是叠加在系统字号之上的)。

#### 1.3.1.1 总原则(8 条铁律)

1. **永远不出现横向滚动**(WCAG 1.4.10 Reflow):viewport ≥ 320dp CSS 像素时,所有内容必须在垂直方向流式排版,横向 scroll 视为缺陷。
2. **永远不截断关键文本**:按钮文字、关卡名、错误提示在 ×2 字号下必须完整可见;允许换行,禁止 `...` 省略号截断(WCAG 1.4.5 例外:logo/装饰文字)。
3. **永远不重叠**:任意两个文本元素 / 按钮 / 卡片在 ×2 字号下边界距离 ≥ 4dp。
4. **按钮高度自适应**:固定 56dp 高度的 PrimaryButton 在 ×2 字号下若文字超出,**改为自适应高度**(min-height 56dp,padding-vertical ≥ 12dp);宽度仍受屏宽约束。
5. **多行文本顺势换行**:行高跟随 `font.line-height.normal` (1.5) 自动撑高容器;不允许 `overflow: hidden`。
6. **数字与单位不分割**:"10 minutes" 换行时必须整段下移,不允许 "10" 留在上行、"minutes" 换到下行。
7. **触控目标不缩水**:按钮文字撑大后,触控区域跟随增大不缩小;最小仍保持 48dp × 48dp 净点击区。
8. **棋盘区域独立缩放**:游戏页棋盘不受系统字体影响,棋盘内 Tile 尺寸 + 间距用 `dp` 计算独立 token,但棋盘外的 HUD(关卡名 / 计数 / 按钮)必须遵守上述 7 条。

#### 1.3.1.2 验收测试矩阵

| 测试条件 | 必须通过 | 验证方式 |
| :--- | :--- | :--- |
| 系统字号 100% + 应用 Normal | 基准 | 默认行为 |
| 系统字号 200% + 应用 Normal | ✅ 全 8 屏无横向滚动 / 无截断 / 无重叠 | Android Settings → Display → Font size → Largest |
| 系统字号 200% + 应用 XLarge | ✅ 同上(极端档,允许牺牲单屏信息量但不能崩) | 同上 + 设置页字号档拉满 |
| 系统字号 130%(默认大字模式) | ✅ 同上 | Android Settings 默认偏右 1 档 |
| 横屏 480dp 宽 + 系统 ×2 | ✅ 同上 | 模拟器横屏强制 |

> **测试触发清单**:Pixel 6 / 三星 Galaxy A53 / 红米 Note 系列(三机覆盖国内外主流屏宽)各跑一次,任一未通过视为阶段 1 Definition of Done 未达成。

#### 1.3.1.3 三屏关键 Reflow 示意

> **图示约定**:左侧为系统字号 100%(基准),右侧为系统字号 200%(目标态);均为竖屏 360dp 宽。

##### A. 主菜单(`01_Menu.unity`)

```
基准(100%)                     字号 ×2(200%)
┌──────────────────────┐       ┌──────────────────────┐
│ [⚙]   Calm Tile      │       │ [⚙]                  │
│       Match          │       │   Calm Tile          │
│                      │       │   Match              │
├──────────────────────┤       │                      │
│                      │       ├──────────────────────┤
│ "Good morning,       │       │                      │
│  friend. Day 5..."   │       │ "Good                │
│                      │       │  morning,            │
├──────────────────────┤       │  friend.             │
│                      │       │  Day 5               │
│ ┌────────────────┐   │       │  still showing       │
│ │ ▶ Start Playing│   │       │  up. Today's         │
│ └────────────────┘   │       │  sweet spot is       │
│                      │       │  ready."             │
│ ┌────────────────┐   │       │                      │
│ │ ⊞ Levels       │   │       ├──────────────────────┤
│ └────────────────┘   │       │                      │
│                      │       │ ┌──────────────────┐ │
│ ┌────────────────┐   │       │ │ ▶ Start          │ │  ← 按钮高度自适应
│ │ ✦ My Progress  │   │       │ │   Playing        │ │     文字换行
│ └────────────────┘   │       │ └──────────────────┘ │
│                      │       │                      │
├──────────────────────┤       │ ┌──────────────────┐ │
│ 关于 · 隐私 · 反馈     │       │ │ ⊞ Levels         │ │
└──────────────────────┘       │ └──────────────────┘ │
                               │ ↓(屏幕变为可滚动)    │
                               └──────────────────────┘
```

**关键 Reflow 决策**:
- 顶部栏 Logo 从右浮变成换行到下行,设置图标保持左上
- AI 鼓励卡片高度撑高(原 6 行,×2 后 11 行),不截断
- 3 个按钮全部撑高,文字"Start Playing"在 ×2 下换 2 行,按钮 padding-vertical 增加
- 底部链接整体下移,**主菜单首次出现 vertical scroll**(允许);底部链接需用户向下滑可见
- 设置入口 IconButton **绝不缩小**,保持 48dp 触控区

##### B. 游戏页(`02_Game.unity`)

```
基准(100%)                     字号 ×2(200%)
┌──────────────────────┐       ┌──────────────────────┐
│ L0042 · Easy    [⏸]  │       │ L0042 · Easy         │
├──────────────────────┤       │              [⏸]     │  ← HUD 单行放不下
│                      │       ├──────────────────────┤     换两行
│                      │       │                      │
│   [棋盘 6×8]         │       │   [棋盘 6×8]         │  ← 棋盘尺寸不变
│                      │       │                      │     用 dp 独立
│                      │       │                      │
│                      │       │                      │
├──────────────────────┤       ├──────────────────────┤
│ [💡 3] [↶ 3] [⇄ 1]   │       │ [💡 3]               │
│ Hint   Undo  Shuffle │       │  Hint                │  ← 三个辅助按钮
└──────────────────────┘       │                      │     竖排
                               │ [↶ 3]                │
                               │  Undo                │
                               │                      │
                               │ [⇄ 1]                │
                               │  Shuffle             │
                               └──────────────────────┘
```

**关键 Reflow 决策**:
- 顶部 HUD 关卡名 + 暂停按钮在 ×2 下若单行装不下,**关卡名优先**,暂停按钮换行下移
- **棋盘区域用独立 dp 计算,不参与字号 reflow**(否则 Tile 撑大会破坏布局);棋盘内 Tile 文字字号档由应用内 Normal/Large/XLarge 控制
- 底部 3 个辅助按钮在 ×2 下从横排改为**竖排**,每个按钮独占一行,触控区不缩水
- 牌底空间不够时,棋盘垂直方向压缩 ≤ 10%,优先保证按钮区

##### C. Mind Stats 页(`03_Stats.unity`)

```
基准(100%)                     字号 ×2(200%)
┌──────────────────────┐       ┌──────────────────────┐
│ [←]  My Progress     │       │ [←]                  │
├──────────────────────┤       │  My Progress         │
│                      │       ├──────────────────────┤
│ ─── Today ───        │       │                      │
│                      │       │ ─── Today ───        │
│ ┌──────────────┐     │       │                      │
│ │ Mindful      │     │       │ ┌──────────────────┐ │
│ │ Minutes      │     │       │ │ Mindful          │ │  ← 卡片标题
│ │   10         │     │       │ │ Minutes          │ │     换 2 行
│ └──────────────┘     │       │ │                  │ │
│                      │       │ │   10             │ │  ← 数字
│ ─── This Week ───    │       │ └──────────────────┘ │     字号也跟着大
│                      │       │                      │
│ ┌──────────────┐     │       │ ─── This            │
│ │ 5 days 🔥    │     │       │     Week ───         │  ← 分组标题
│ └──────────────┘     │       │                      │     换 2 行
│                      │       │ ┌──────────────────┐ │
│ ─── 7-Day Trend ─── │       │ │ 5 days           │ │
│ [折线图]              │       │ │   in a row 🔥    │ │
│                      │       │ └──────────────────┘ │
└──────────────────────┘       │                      │
                               │ ─── 7-Day            │
                               │     Trend ───        │
                               │ [折线图              │  ← 趋势图等比缩放
                               │  高度+30%]           │     用 viewport 比例
                               │ ↓(本屏总高 3 倍)     │
                               └──────────────────────┘
```

**关键 Reflow 决策**:
- 返回按钮 + 标题在 ×2 下若单行装不下,**返回按钮优先,标题换到下行**(避免标题被截断)
- StatCard 内"标题(14sp)+ 主数据(32sp)+ 副标"全部跟随系统字号放大,卡片高度自适应
- "5 days in a row 🔥" 这类带 emoji + 数字 + 文字的复合文本,**整段视为一个不可断开的语义单元**,换行从单词边界断,数字与单位不分割
- 7 日趋势图(LineChart)的**坐标轴标签字号跟随放大**,但图表区域高度按 viewport 比例缩放(不等于字号 ×2 就把图表撑到 2 倍)
- 整页变为可滚动,无横向滚动

#### 1.3.1.4 实现契约(Unity 端)

> **TextMeshPro 配置**:所有 TMP_Text 组件必须设置 `enableAutoSizing = false`(应用内字号档 + 系统字号已经够控制了,Auto Size 会和 reflow 冲突);使用 `overflowMode = Overflow`(允许溢出后撑高容器)+ `alignment = TopLeft` 或 `MidlineLeft`(避免居中模式下换行漂移)。

| Unity 组件 | 关键设置 | 原因 |
| :--- | :--- | :--- |
| `LayoutElement` | `flexibleHeight = 1, preferredHeight = -1` | 让容器跟随子内容撑高 |
| `VerticalLayoutGroup` | `childControlHeight = true` | 允许子元素改变高度 |
| `ContentSizeFitter` | `verticalFit = PreferredSize` | 自动按 TMP 实际高度调容器 |
| `ScrollRect` | `vertical = true, horizontal = false` | 强制只允许竖向滚动 |
| `Button` | 用 `LayoutElement.minHeight = 56` 而非固定 `RectTransform.sizeDelta` | 保留可撑大的空间 |
| `Canvas Scaler` | `UI Scale Mode = Scale With Screen Size, reference 360×640, match = 0.5` | viewport 自适应基准 |

**禁用项清单**(出现即视为 Bug):
- `TMP_Text.enableAutoSizing = true`(应用内字号档失效)
- 任何 `text.text = text.text.Substring(0, 20) + "..."` 手动截断(违反原则 #2)
- `LayoutElement.preferredHeight` 写死数字 ≥ 1(违反原则 #4)
- `Canvas.overrideSorting = true` 同时 `ScrollRect.horizontal = true`(违反原则 #1)

#### 1.3.1.5 与应用内字号档的关系

> **三层叠加模型**:实际显示字号 = 设计字号 × 应用档系数 × 系统字号系数。

| 层 | 控制方 | 示例(以正文 18sp 为基准) |
| :--- | :--- | :--- |
| L1 设计字号 | 本文档 §1.3 | 18sp |
| L2 应用档 | 设置页"字号"滑块(Normal=1.0 / Large≈1.33 / XLarge=1.67) | Large 档 → 24sp |
| L3 系统字号 | Android Settings / iOS Dynamic Type(0.85 - 2.0) | ×2 → 48sp |

**极端组合**:XLarge 档 + 系统 ×2 = 18 × 1.67 × 2 ≈ **60sp** 正文,本节验收矩阵的"系统 ×2 + 应用 XLarge"用例就是覆盖这一组合;允许牺牲单屏信息量(主菜单可能仅显示 1 个按钮),但**不允许截断 / 重叠 / 横向滚动**。

### 1.4 间距系统

8dp 网格：

| Token | 像素 | 用途 |
| :--- | :--- | :--- |
| `--space-1` | 4dp | 元素内紧贴 |
| `--space-2` | 8dp | 元素间小间距 |
| `--space-3` | 16dp | 段落间 / 卡片内 padding |
| `--space-4` | 24dp | 卡片间 / 页面 padding |
| `--space-5` | 32dp | 大段间隔 |
| `--space-6` | 48dp | 屏幕级分区 |

### 1.5 圆角系统

| Token | 像素 | 用途 |
| :--- | :--- | :--- |
| `--radius-sm` | 8dp | 小按钮 / 标签 |
| `--radius-md` | 12dp | 卡片 / 输入框 |
| `--radius-lg` | 20dp | 大按钮 / 弹窗 |
| `--radius-full` | 999dp | 圆形按钮 |

**禁止 0 圆角**——直角对老年用户视觉过于"硬"。

### 1.6 触控区域

* 所有可点击元素：最小 48dp × 48dp
* 牌块的物理视觉可以小于 48dp，但**点击区域用透明 BoxCollider 扩展到 48dp**
* 相邻可点击元素间距 ≥ 8dp
* 重要破坏性操作（如"重玩本关"）需要二次确认

### 1.7 动效

> **本节为速查概要**。完整的 Design Token 体系、DOTween 枚举映射、粒子参数、性能预算、Reduced Motion 降级表见 [`动效规格.md`](./动效规格.md);**冲突以动效规格为准**。

| 动效类型 | 时长 | 缓动 | 用途 |
| :--- | :--- | :--- | :--- |
| 页面切换 | 300ms | ease-in-out | Scene 间过渡 |
| 卡片浮现 | 250ms | ease-out | Mind Stats 卡片入场 |
| 按钮按下 | 100ms | ease-out | 按下反馈 |
| 牌选中高亮 | 150ms | ease-out | 用户点击牌 |
| 牌消除 | 400ms | ease-in | 消除时缩放淡出 |
| 弹窗弹出 | 250ms | spring（轻弹） | 暂停 / 通关面板 |

**禁止瞬时弹出**（< 100ms）——老年用户视觉处理偏慢，会觉得"突然"。
**禁止超长动画**（> 500ms）——会显得拖沓。
**提供 "减少动效" 开关**——开启后所有 transition 直接跳到末态。

### 1.8 图标系统

* 用线性图标（line icons），不用填充图标
* 线宽 2dp（在小尺寸下保持清晰）
* 推荐图标库：Phosphor Icons（开源 / CC-BY）或 Tabler Icons（MIT）
* 图标颜色跟随文本颜色 token

---

## 二、组件库

### 2.1 PrimaryButton

**用途**：每屏最多 1 个主按钮，引导用户进行核心动作。

| 属性 | 值 |
| :--- | :--- |
| 高度 | 56dp |
| 宽度 | 屏宽 - 48dp（左右各 24dp 边距）；或固定 280dp |
| 背景 | `--accent-primary` |
| 文字颜色 | `--bg-primary`（米白） |
| 文字字号 | 按钮文字字号（Normal: 20sp） |
| 圆角 | `--radius-lg` 20dp |
| 阴影 | `0 2dp 8dp --shadow` |
| 按下态 | 背景色变深 10%、阴影消失、缩放 0.98 |
| 禁用态 | 背景 `--text-disabled`、文字 `--bg-card`、无阴影 |

### 2.2 SecondaryButton

**用途**：辅助操作。

| 属性 | 值 |
| :--- | :--- |
| 高度 | 56dp |
| 背景 | 透明 |
| 边框 | 2dp `--accent-primary` |
| 文字颜色 | `--accent-primary` |
| 其他 | 同 PrimaryButton |

### 2.3 TextButton

**用途**：弱级操作（"跳过"、"取消"、"返回"）。

| 属性 | 值 |
| :--- | :--- |
| 高度 | 48dp |
| 背景 | 透明 |
| 文字颜色 | `--accent-primary` |
| 字号 | 18sp |
| 内边距 | 12dp 16dp |

### 2.4 IconButton

**用途**：纯图标按钮（暂停 / 设置入口 / 返回）。

| 属性 | 值 |
| :--- | :--- |
| 尺寸 | 48dp × 48dp |
| 图标尺寸 | 24dp × 24dp |
| 背景 | 透明（hover 时 `--bg-surface`） |
| 触控区 | 整个 48×48 |

### 2.5 StatCard

**用途**：Mind Stats 页面的数据卡片。

| 属性 | 值 |
| :--- | :--- |
| 背景 | `--bg-card` |
| 圆角 | `--radius-md` 12dp |
| 内边距 | 20dp |
| 阴影 | `0 1dp 4dp --shadow` |
| 内部结构 | 标题（14sp 次级文本）+ 主数据（32sp 主文本）+ 副标（14sp 次级文本，可选） |

### 2.6 LevelCard

**用途**：选关页的关卡卡片。

| 属性 | 值 |
| :--- | :--- |
| 尺寸 | 88dp × 88dp |
| 背景（已通关） | `--bg-card` + 边框 2dp `--accent-primary` |
| 背景（未通关） | `--bg-surface` |
| 背景（未解锁） | `--bg-surface` 透明度 60% |
| 圆角 | `--radius-md` 12dp |
| 内容 | 关卡编号（24sp 加粗） + 难度图标 + 通关状态图标（✓ 或 🔒） |

### 2.7 Tile（牌块）

**用途**：游戏中的麻将牌。

| 属性 | 值 |
| :--- | :--- |
| 尺寸 | 60dp × 80dp（标准）/ 50dp × 70dp（密集布局） |
| 背景 | `--bg-card` + 边框 1dp `--divider` |
| 圆角 | `--radius-sm` 8dp |
| 阴影 | `0 1dp 3dp --shadow`（可点击）/ 无（被遮挡） |
| 图案 | 居中渲染，占 60% 高度 |
| 选中态 | 边框 2dp `--accent-primary` + 上浮 4dp + 阴影加强 |
| **被遮挡态** | 见 §2.7.1 多档遮挡规范(B 任务 2026-05-27 lock-down) |
| 触控区 | 比视觉区域大 4dp 各方向(被遮挡态 → 触控完全 ignore,不消化 tap 事件) |

#### 2.7.1 Tile 被遮挡态多档规范

> 触发原因:实测 Demo L0014 Bamboo Forest 多层布局在 Dark 主题下,被压牌单一 opacity 0.5 几乎不可读;牌的状态实际分 3 档不是 2 档(可点击 / 不可点击但部分可见 / 完全被压几乎不可见),需分别给值。

| 状态 | 触发条件 | 视觉处理 | 触控 |
| :--- | :--- | :--- | :--- |
| **free**(可点击) | 上方无 Tile + 左或右至少一侧无 Tile(标准麻将规则) | 完全不透明 / 满色 / `shadow.sm` | 正常 |
| **blocked-partial**(部分被压) | 上方无 Tile + 左右**两侧都有** Tile;**或** 上方有 Tile 但本 Tile 至少 50% 可见 | 不透明度按下表 / 字符同步降色 / 阴影消去 | 完全禁用(`pointer-events: none` / Unity `Selectable.interactable = false`) |
| **blocked-covered**(完全被压) | 上方有 Tile 覆盖本 Tile ≥ 50% 面积 | 不透明度按下表(更低) / 阴影消去 / 字符灰度 +1 档 | 同上 |

**不透明度数值**(两主题分别给值):

| 状态 | Light 模式 | Dark 模式 | Token |
| :--- | :--- | :--- | :--- |
| free | 1.00 | 1.00 | — |
| blocked-partial | 0.55 | 0.65 | `opacity.tile.blocked-partial.{light,dark}` |
| blocked-covered | 0.35 | 0.50 | `opacity.tile.blocked-covered.{light,dark}` |

**为什么 Dark 模式要更高**:Dark 背景本身就深,Tile 用 `bg.card` 浅色;若 opacity 与 Light 同值,Tile 几乎融入背景几乎不可见(实测 0.35 在 #2E3A2C 上几乎黑)。Dark 模式将值整体抬高 0.10-0.15 仍能保持"被压"的语义弱化,但保留可读。

**禁止**:
* ❌ 用 `filter: grayscale()` 去色——Unity ShaderGraph 不支持后处理 per-Tile,**改用静态资产二级色板**:每个牌面提供 free / blocked 两套预渲染贴图(资产体积 +30%,但渲染零开销)
* ❌ Dark 模式下用 < 0.50 的 opacity——会失去可读性
* ❌ 在 Reduced Motion 模式下用 opacity 渐变切换 free ↔ blocked——必须瞬切(`dur.instant`)

**Unity 实装契约**:
```csharp
// 伪代码 — TileView.cs
public void SetBlockedState(BlockedState state) {
    var theme = ThemeManager.CurrentMode; // Light or Dark
    var alpha = state switch {
        BlockedState.Free            => 1.00f,
        BlockedState.BlockedPartial  => theme == Light ? 0.55f : 0.65f,
        BlockedState.BlockedCovered  => theme == Light ? 0.35f : 0.50f,
        _ => 1.00f
    };
    canvasGroup.alpha = alpha;
    canvasGroup.blocksRaycasts = (state == BlockedState.Free);
    canvasGroup.interactable   = (state == BlockedState.Free);

    // 主题切换时由 ThemeManager 重新触发,见 设计Token索引 §五
}
```



### 2.8 Toggle（开关）

**用途**：设置页的二元开关。

| 属性 | 值 |
| :--- | :--- |
| 尺寸 | 52dp × 32dp |
| 开 | 背景 `--accent-primary`，圆点靠右 |
| 关 | 背景 `--text-disabled`，圆点靠左 |
| 动画 | 200ms ease-in-out 切换 |

### 2.9 Slider（滑块）

**用途**：音量、字号档位选择。

| 属性 | 值 |
| :--- | :--- |
| 轨道高度 | 4dp |
| 滑块尺寸 | 24dp 圆 |
| 触控扩展 | 48dp |
| 已选段 | `--accent-primary` |
| 未选段 | `--divider` |

### 2.10 Modal（弹窗）

**用途**：暂停面板、通关面板、确认对话框。

| 属性 | 值 |
| :--- | :--- |
| 背景遮罩 | `rgba(46,58,44,0.5)` |
| 容器宽度 | 屏宽 - 48dp |
| 容器背景 | `--bg-card` |
| 圆角 | `--radius-lg` 20dp |
| 内边距 | 32dp |
| 阴影 | `0 8dp 32dp --shadow` |
| 入场 | 250ms spring，从 scale 0.9 + opacity 0 |

---

## 三、屏幕详细规格

### 3.1 启动页（Boot）

**Scene 文件**：`00_Boot.unity`
**显示时长**：1-3 秒（取决于 Firebase 初始化速度）
**核心目标**：让用户感受到禅意第一印象 + 等待初始化

**布局**（从上到下）：

```
┌──────────────────────────────┐
│                              │
│                              │
│         [Logo 居中]           │   ← 顶部 40% 留白
│                              │
│    "Calm Tile Match"         │   ← 主标题 32sp
│                              │
│    "Play at your own pace"   │   ← 副标 16sp 次级文本
│                              │
│                              │
│         [加载圈]              │   ← 中部稍下
│                              │
│                              │
└──────────────────────────────┘
```

**元素清单**：

| 元素 | 类型 | 位置 | 状态 |
| :--- | :--- | :--- | :--- |
| Logo | Image | 屏中靠上 | 渐入 600ms |
| 主标题 | TMP Text | Logo 下方 24dp | 字号 32sp 主文本 |
| 副标 | TMP Text | 主标下方 8dp | 字号 16sp 次级文本 |
| 加载圈 | Image（旋转动画） | 屏中央偏下 | 持续旋转 |

**行为**：
1. 进入时：背景 fade in 300ms，元素依次浮现（Logo → 主标 → 副标 → 加载圈）
2. 初始化完成：fade out 300ms 切换到主菜单
3. 初始化超时（> 10 秒）：弹错并允许重试

**无障碍**：屏幕阅读器读出"Calm Tile Match, loading"。

---

### 3.2 主菜单（Main Menu）

**Scene 文件**：`01_Menu.unity`
**核心目标**：让用户快速选择"开始游戏"，同时展示 AI 鼓励文案与 Mind Stats 入口

**布局**：

```
┌──────────────────────────────┐
│  [图标=设置]    Calm Tile     │   ← 顶部栏：设置入口 + Logo
│              Match            │
├──────────────────────────────┤
│                              │
│   "Good morning, friend.     │   ← AI 鼓励文案（卡片）
│    Day 5, still showing      │
│    up. Today's sweet spot    │
│    is ready."                │
│                              │
├──────────────────────────────┤
│                              │
│   ┌────────────────────┐     │
│   │   ▶  开始游戏       │     │   ← 主按钮
│   └────────────────────┘     │
│                              │
│   ┌────────────────────┐     │
│   │   ⊞  关卡选择       │     │   ← 次级按钮
│   └────────────────────┘     │
│                              │
│   ┌────────────────────┐     │
│   │   ✦  Mind Stats     │     │   ← 次级按钮
│   └────────────────────┘     │
│                              │
├──────────────────────────────┤
│                              │
│  关于   ·   隐私政策   ·  反馈  │   ← 底部文字链接
│                              │
└──────────────────────────────┘
```

**元素清单**：

| 元素 | 类型 | 内容 | 行为 |
| :--- | :--- | :--- | :--- |
| 设置图标 | IconButton | 齿轮图标 | 点击 → 设置页 |
| 标题 | TMP Text | "Calm Tile Match" | 静态 |
| AI 鼓励卡片 | StatCard 变体 | AI 生成的文案 | 每日首次打开变化；进入 1500ms fade in |
| 开始游戏按钮 | PrimaryButton | "▶ Start Playing" | 点击 → 进入推荐关卡（AI 推荐） |
| 关卡选择按钮 | SecondaryButton | "⊞ Levels" | 点击 → 关卡选择页 |
| Mind Stats 按钮 | SecondaryButton | "✦ My Progress" | 点击 → Mind Stats 页 |
| 底部链接 | TextButton（小） | 关于 / 隐私 / 反馈 | 各自跳转 |

**行为**：
* AI 鼓励文案在首次进入今天时（IsFirstAppOpenToday）展示；当天再次进入显示上次的
* "开始游戏"按钮 = 进入 AI 推荐的下一关；如果用户没玩过关，则进 L0001
* 顶部空间 1/4，给 AI 鼓励 1/4，按钮 1/2，底部链接固定

**状态变体**：
* 第一次打开 APP：AI 鼓励显示"Welcome. Take your time."；"开始游戏"按钮文案为"Start Your First Level"
* 没有网络：所有功能正常（纯单机），不显示任何"网络异常"提示

**无障碍**：
* 每个按钮的 ContentDescription / accessibilityLabel：完整描述（如"Start Playing button"）
* AI 鼓励卡片读出完整文案

---

### 3.3 关卡选择（Level Select）

**Scene 文件**：在 `01_Menu.unity` 内作为 Panel，或单独 `04_LevelSelect.unity`
**核心目标**：让用户浏览已通关 / 未通关 / 锁定的关卡

**布局**：

```
┌──────────────────────────────┐
│  [←]    Levels   30 / 30 ✓    │   ← 顶部栏：返回 + 标题 + 进度
├──────────────────────────────┤
│                              │
│  Easy  Standard  Mindful     │   ← 难度筛选 Tab（可滑动）
│  ────                        │
├──────────────────────────────┤
│                              │
│  ┌──┐ ┌──┐ ┌──┐ ┌──┐         │
│  │ 1│ │ 2│ │ 3│ │ 4│         │   ← LevelCard 网格（4 列）
│  │ ✓│ │ ✓│ │ ✓│ │ ✓│         │
│  └──┘ └──┘ └──┘ └──┘         │
│                              │
│  ┌──┐ ┌──┐ ┌──┐ ┌──┐         │
│  │ 5│ │ 6│ │ 7│ │ 8│         │
│  │ ✓│ │ ✓│ │  │ │🔒│         │
│  └──┘ └──┘ └──┘ └──┘         │
│                              │
│  ...                         │
│                              │
└──────────────────────────────┘
```

**元素清单**：

| 元素 | 类型 | 内容 | 行为 |
| :--- | :--- | :--- | :--- |
| 返回按钮 | IconButton | 左箭头 | 返回主菜单 |
| 标题 | TMP Text | "Levels" | 静态 |
| 进度显示 | TMP Text | "5 / 30 ✓" | 显示已通关 / 总数 |
| 难度 Tab | 横向 ScrollView | All / Easy / Standard / Mindful | 切换 Tab 过滤关卡 |
| 关卡网格 | GridLayout | 4 列 × N 行 | 滚动；点击 LevelCard 进入对应关卡 |

**LevelCard 三种状态**：
* **已通关**：背景白 + 边框绿 + 编号 + ✓ 图标
* **未通关已解锁**：背景米白 + 编号
* **未解锁**：背景米白透明 60% + 🔒 图标，不可点击

**行为**：
* 默认显示 All Tab；切换后只显示对应难度
* 点击未解锁卡片：轻微震动 + 提示"先完成前面关卡解锁"
* 点击已解锁卡片：进入游戏页，加载该关

**无障碍**：
* 每个 LevelCard 的 ContentDescription："Level 5, Easy, completed in 3 minutes"

---

### 3.4 游戏页（Game）

**Scene 文件**：`02_Game.unity`
**核心目标**：核心玩法体验，保持极简，最大化棋盘空间

**布局**：

```
┌──────────────────────────────┐
│  L0042 · Easy         [⏸]    │   ← 顶部栏：关卡名 + 难度 + 暂停按钮
├──────────────────────────────┤
│                              │
│                              │
│                              │
│      [棋盘区域]               │   ← 棋盘居中，留白足够
│      (Mahjong layout)        │
│                              │
│                              │
│                              │
├──────────────────────────────┤
│                              │
│   [💡 3]  [↶ 3]  [⇄ 1]      │   ← 底部三个辅助按钮
│   Hint    Undo   Shuffle     │
│                              │
└──────────────────────────────┘
```

**元素清单**：

| 元素 | 类型 | 内容 | 行为 |
| :--- | :--- | :--- | :--- |
| 关卡名 | TMP Text | "L0042 · Easy" | 静态 |
| 暂停按钮 | IconButton | ⏸ 图标 | 点击 → 弹出暂停面板 |
| 棋盘 | 自定义渲染 | N 张 Tile | 见 Tile 组件规格 |
| 提示按钮 | IconButton + Badge | 💡 + 剩余次数 | 用完置灰；点击使用 |
| 撤销按钮 | IconButton + Badge | ↶ + 剩余次数 | 同上 |
| 重排按钮 | IconButton + Badge | ⇄ + 剩余次数 | 同上 |

**棋盘 Safe Area 与布局约束**（B 任务 2026-05-27 lock-down）：

> 触发原因:Demo v0.1 初版棋盘容器圆角直接贴住最外圈 Tile,右上角的"東/筒"对、左下角的"一萬/筒"对都有视觉边缘截断;同时未考虑手机刘海与 home indicator 让位。本节作为 Unity 实装契约,**Game 场景棋盘容器必须满足下表所有数值**。

| 维度 | 值 | Token | 说明 |
| :--- | :--- | :--- | :--- |
| 棋盘容器顶部内边距 | 16dp + `safe-area-inset-top` | `space.board.safe.top` | 让位刘海 / 状态栏 |
| 棋盘容器底部内边距 | 24dp + `safe-area-inset-bottom` | `space.board.safe.bottom` | 比顶部大,让位 home indicator |
| 棋盘容器左/右内边距 | 16dp + `safe-area-inset-left/right` | `space.board.safe.x` | 横屏时此值仍生效 |
| **最外圈 Tile 到容器圆角的距离** | **≥ 12dp** | `space.board.tile-gutter` | 最关键的一条:Demo v0.1 此值为 0,导致截图中边角遮挡 |
| 顶部栏(关卡名 + ⏸)固定高度 | 56dp | — | 不计 safe-area |
| 底部辅助按钮区固定高度 | 96dp | — | Hint / Undo / Shuffle 三按钮(64dp 高 + 16dp 上下 padding) |
| **棋盘最大可用高度** | `100vh - 56dp - 96dp - safe-area-top - safe-area-bottom - 32dp` | — | 32dp = 上下各 16dp + 24dp 中减去重复 |
| 棋盘最大可用宽度 | `100vw - 32dp - safe-area-left - safe-area-right` | — | 留 32dp 左右合计 |

**Reflow 联动**(字号 ×2 时,见 §1.3.1):
* 顶部栏可弹性增至 80dp(关卡名换行),棋盘高度自适应缩减
* 底部辅助按钮区可弹性增至 120dp(按钮文案"Hint/Undo/Shuffle"换行),棋盘高度再缩减
* **若棋盘高度 < 屏宽 × 0.6,触发"棋盘整体等比缩放"机制**——所有 Tile 尺寸按比例缩到当前可容空间,但不允许 Tile 短边 < 36dp;若不足则**强制简化布局**(LayoutType 降级,见 关卡设计 schema)
* 任何时候**禁止**棋盘横向滚动(WCAG 1.4.10 Reflow)

**横屏适配**:
* 棋盘容器仍居中,左右各让出 48dp(比竖屏的 16dp 多)
* 顶部 + 底部辅助按钮区高度不变(竖屏 56 + 96 = 152dp;横屏短边 ≥ 360dp 时,可用棋盘高度仍 ≥ 208dp,够用)
* 横屏不推 fullscreen 沉浸——保留 Android 系统状态栏(老年用户需看时间)

**Z-Layer 约定**(详见 设计Token索引 §4.10 `layer.*`):
* 棋盘背景:`layer.background` (0)
* Tile 本体:`layer.board` (10)+ z-index 偏移 = `layer.board + tile.z-depth × 2`(同层不同 Tile 通过 z-depth 区分,每层 +2 避开焦点环 z=1)
* Tile 选中描边 / Hint 脉动光:`layer.tile-effects` (20)
* Hint 气泡:`layer.toast` (60,见 §3.4.1)

**棋盘交互**：
* 点击 Tile：选中态（边框 + 上浮）
* 再点击另一张可消除的：消除动画 400ms（缩放 + fade out）+ 音效
* 再点击同一张：取消选中
* 点击不可消除的：被选中 Tile 抖动提示 + 取消选中状态
* 双指 pinch：缩放棋盘（暂段 1 不实现，预留）

**辅助按钮**：
* 提示：自动选中智能推荐的两张 Tile，**带气泡文案显示推理**（来自 AI 智能提示推理；气泡规则见 §3.4.1）
* 撤销：回退到上一步状态（最多撤销 N 步，N = 用户购买的撤销次数）
* 重排：重新洗牌剩余 Tile（保证可解）

**状态变体**：
* 卡死（无可消除对）：自动提示"棋盘卡死了，要不要重排？"
* 即将通关（剩 < 10 张）：右上角小动画提示

**无障碍**：
* 所有 Tile 有 ContentDescription："Bamboo 5, top row, position 3, selected"
* 提示按钮按下后读出推理文案

---

### 3.4.1 Hint 推理气泡(HintBubble 组件规格)

> **背景**:Smart Hint 触发后弹出文案气泡解释"为什么推荐这两张牌"(来自 AI 智能提示推理模块)。本节定义气泡的视觉 + 关闭契约。Demo `design/prototypes/Demo.html` 中 `.hint-bubble` 是参考实装。

#### 3.4.1.1 视觉规格

| 属性 | 值 | Token |
| :--- | :--- | :--- |
| 位置 | 底部辅助按钮上方 24dp,水平居中 | — |
| 容器背景 | 深色文本色 | `color.text.primary`(暗底亮字保证 ≥ 4.5:1 对比度) |
| 文字颜色 | 米白主背景色 | `color.bg.primary` |
| 文字字号 | 正文次级,跟随系统字号 reflow(见 §1.3.1) | `font.size.body.secondary`(Normal=16sp) |
| 行高 | normal | `font.line-height.normal` (1.5) |
| 容器圆角 | md | `radius.md` (12dp) |
| 内边距 | 上下 14dp / 左 18dp / 右 44dp(给关闭按钮留位) | `space.3` 微调 |
| 最大宽度 | 320dp(超过则换行,不横向滚动) | — |
| 阴影 | md | `shadow.md` |
| 入场动画 | 300ms ease-out,opacity 0→1 + Y +8dp→0 | `dur.normal` + `ease.out` |
| 出场动画 | 180ms ease-in,opacity 1→0 + Y 0→+4dp | `dur.fast` + `ease.in` |

#### 3.4.1.2 关闭规则(铁律,A4 修复)

> **核心原则**:气泡是用户面信息提示,**不允许只靠"定时消失"作为唯一关闭方式**(WCAG 2.2.1 Timing Adjustable;老年用户可能阅读慢,被自动关掉会受挫)。

**必须同时支持以下 3 种关闭方式**(先到先得,先触发的赢):

1. **手动 × 按钮**(主要方式)
   * 位置:气泡右侧居中,距右边距 6dp
   * 触控区:32dp × 32dp 圆形 hit area(净视觉 18×18 字符,触控扩展)
   * 颜色:文字色 70% 不透明度,hover/focus 时升到 100% + 半透明背景圈
   * `aria-label = "Dismiss hint"`(本地化 key `a11y.hint_bubble.dismiss`)
   * 点击立即触发出场动画 → 移除元素

2. **点击气泡任意区域**(辅助方式)
   * 整个气泡容器 `cursor: pointer`,任意位置点击 = dismiss
   * 让用户"凭直觉关"(尤其老年用户对 × 小图标不敏感)
   * 按下态:整体下沉 1dp 给视觉反馈

3. **5 秒自动消失**(兜底)
   * 时长:**5000ms**(从入场动画结束起算,非元素创建时)
   * 用户已阅读完且未交互时优雅退场
   * 用户在 5s 内手动关闭则 `clearTimeout` 取消自动计时
   * Reduced Motion 开启时,跳过入出动画但**保留 5s 定时**(动效降级不等于交互降级)

**禁止项**:
- ❌ 用 `pointer-events: none` 让气泡完全不可交互(Demo v1.0 的旧实现,已修)
- ❌ 关闭时间 < 3 秒(老年用户来不及读)
- ❌ 关闭时间 > 8 秒(占屏过久影响后续操作)
- ❌ 同时显示多个气泡(新气泡触发时,先移除旧气泡)

#### 3.4.1.3 无障碍契约

| 项 | 要求 |
| :--- | :--- |
| ARIA role | `role="status"`(状态信息,屏幕阅读器自动播报但不打断当前焦点) |
| ARIA live | `aria-live="polite"`(等待当前播报完再说) |
| 焦点行为 | 气泡出现时**不抢焦点**(避免打断玩家正在选牌);× 按钮可 Tab 到达 |
| 屏幕阅读器播报 | 文案完整朗读 → 短暂停顿 → "Press dismiss to close" |
| 键盘关闭 | × 按钮支持 Enter / Space;焦点在气泡上时 Esc 也关闭 |
| 高对比度模式 | 容器边框降级显示 1dp `color.border.subtle` 强化轮廓 |

#### 3.4.1.4 状态机

```
              [Smart Hint 触发]
                     │
                     ▼
              [移除旧气泡(若有)]
                     │
                     ▼
              [创建容器 + × 按钮]
                     │
                     ▼
              [入场动画 300ms]
                     │
                     ▼
              [启动 5000ms 定时器]
                     │
       ┌─────────────┼─────────────┐
       ▼             ▼             ▼
   点击 × 按钮    点击气泡任意处   定时器到期
       │             │             │
       └─────────────┼─────────────┘
                     ▼
              [清除定时器]
                     │
                     ▼
              [出场动画 180ms]
                     │
                     ▼
              [DOM 移除]
```

#### 3.4.1.5 Unity 端实装契约

| 组件 | 实装方式 |
| :--- | :--- |
| 容器 | `Image` + `LayoutElement(minHeight=48)` + `ContentSizeFitter(vertical=PreferredSize)` |
| 文本 | `TMP_Text`,关闭 `enableAutoSizing`,允许 `overflowMode=Overflow` |
| × 按钮 | `Button` + 子节点 `TMP_Text("×")`;Button 添加 `BoxCollider2D` 或 `ImageBackgroundAlpha=0.01`(纯透明的话 RaycastTarget 失效) |
| 气泡可点 | 给容器加一个透明 `Button`,onClick = Dismiss();与 × 按钮共用同一个回调 |
| 入出场动画 | DOTween:`Sequence().Append(rectTransform.DOAnchorPosY(0, 0.3f).From(8)).Join(canvasGroup.DOFade(1, 0.3f))` |
| 定时器 | 用 `Coroutine` + `WaitForSecondsRealtime(5f)`(防 Time.timeScale=0 卡住) |
| Reduced Motion | 检测 `Settings.ReduceMotion`,跳过 DOTween 直接设末态 |

#### 3.4.1.6 本地化

| Key | EN | ZH |
| :--- | :--- | :--- |
| `a11y.hint_bubble.dismiss` | Dismiss hint | 关闭提示 |
| `a11y.hint_bubble.role` | Hint message | 提示信息 |

(气泡文案本体由 AI 智能提示推理模块生成,模板在《架构纲要》§7.4 + 《本地化文案表》§11)

---

### 3.5 暂停面板（Pause）

**显示方式**：Modal 覆盖在游戏页上方
**核心目标**：让用户随时暂停 / 离开

**布局**：

```
            ┌────────────────────┐
            │                    │
            │   Take a Breath    │   ← 标题
            │                    │
            │   ────────────     │
            │                    │
            │   ┌──────────────┐ │
            │   │   ▶  Resume   │ │   ← 主按钮
            │   └──────────────┘ │
            │                    │
            │   ┌──────────────┐ │
            │   │   ↺  Restart  │ │   ← 次级按钮
            │   └──────────────┘ │
            │                    │
            │   ┌──────────────┐ │
            │   │   ⌂  Menu     │ │   ← 次级按钮
            │   └──────────────┘ │
            │                    │
            └────────────────────┘
```

**元素清单**：

| 元素 | 类型 | 内容 |
| :--- | :--- | :--- |
| 标题 | TMP Text | "Take a Breath" |
| 继续按钮 | PrimaryButton | "▶ Resume" |
| 重玩按钮 | SecondaryButton | "↺ Restart" |
| 主菜单按钮 | SecondaryButton | "⌂ Menu" |

**行为**：
* 继续：关闭面板，回到游戏（动画 250ms）
* 重玩：弹二次确认 "Restart this level? Your progress will be lost"
* 主菜单：弹二次确认 "Go back to menu? Your progress is saved" → 然后回主菜单

**音效**：弹出时白噪音渐弱（如开了）；关闭时恢复

---

### 3.6 通关页（Level Complete）

**显示方式**：Modal 覆盖在游戏页上方
**核心目标**：庆祝完成 + 鼓励继续

**布局**：

```
            ┌────────────────────┐
            │                    │
            │      ✓             │   ← 大成功图标
            │                    │
            │   Level Complete   │   ← 标题
            │                    │
            │   ────────────     │
            │                    │
            │   "Steady focus,   │   ← AI 生成的庆祝文案
            │    steady you."    │
            │                    │
            │   Time: 2m 34s     │   ← 用时
            │   Matches: 30      │   ← 消除数
            │                    │
            │   ┌──────────────┐ │
            │   │  ▶  Next      │ │   ← 主按钮
            │   └──────────────┘ │
            │                    │
            │   ┌──────────────┐ │
            │   │  ⌂  Menu      │ │   ← 次级按钮
            │   └──────────────┘ │
            │                    │
            └────────────────────┘
```

**元素清单**：

| 元素 | 类型 | 内容 |
| :--- | :--- | :--- |
| 成功图标 | Image | ✓（大尺寸 80dp，--accent-primary） |
| 标题 | TMP Text | "Level Complete" |
| AI 文案 | TMP Text | 来自 LocalAiProvider |
| 数据 | TMP Text | 用时 + 消除数 |
| 下一关 | PrimaryButton | "▶ Next" |
| 主菜单 | SecondaryButton | "⌂ Menu" |

**行为**：
* 弹出动画：成功图标先弹出（scale 0 → 1 spring 400ms），然后文字依次浮现
* 点击下一关：加载 AI 推荐的下一关（fade transition 300ms）
* 点击主菜单：回到 01_Menu

**特殊状态**：
* 每完成 5 关：通关后展示插屏广告（如开了广告且阶段 ≥ 2）
* 完成每日挑战：标题改为 "Daily Challenge Done!"

---

### 3.7 Mind Stats 页

**Scene 文件**：`03_Stats.unity`
**核心目标**：让用户看到自己的进步，激发持续游玩

**布局**：

```
┌──────────────────────────────┐
│  [←]    My Progress           │   ← 顶部栏
├──────────────────────────────┤
│                              │
│  ─── Today ───               │   ← 分组标题
│                              │
│  ┌────────────────────────┐  │
│  │ Mindful Minutes        │  │   ← StatCard
│  │   10                   │  │
│  └────────────────────────┘  │
│                              │
│  ┌────────────────────────┐  │
│  │ Levels Completed       │  │
│  │   3                    │  │
│  └────────────────────────┘  │
│                              │
│  ─── This Week ───           │
│                              │
│  ┌────────────────────────┐  │
│  │ 5 days in a row 🔥     │  │
│  │   Keep going           │  │
│  └────────────────────────┘  │
│                              │
│  ┌────────────────────────┐  │
│  │ Total Minutes          │  │
│  │   70                   │  │
│  └────────────────────────┘  │
│                              │
│  ─── 7-Day Trend ───         │
│                              │
│  [折线图 - 每日游戏分钟]      │   ← 趋势图
│                              │
│  ─── Lifetime ───            │
│                              │
│  ┌────────────────────────┐  │
│  │ 120 levels completed   │  │
│  │ 3,400 matches made     │  │
│  └────────────────────────┘  │
│                              │
└──────────────────────────────┘
```

**元素清单**：

| 元素 | 类型 | 数据来源 |
| :--- | :--- | :--- |
| 今日游戏分钟 | StatCard | MindStats.DailyAggregates[today] |
| 今日通关数 | StatCard | 同上 |
| 连续登录天数 | StatCard 变体 | PlayerProfile.ConsecutiveLoginDays |
| 本周总分钟 | StatCard | 本周 DailyAggregates 汇总 |
| 7 日趋势图 | LineChart | 最近 7 天 DailyAggregates |
| 累计通关 | StatCard 变体 | LifetimeCounts.totalLevels |
| 累计消除 | StatCard 变体 | LifetimeCounts.totalMatches |

**关键约束（合规）**：
* 不显示"反应时间"等可能被解读为认知指标的数据（即使我们记录了）
* 不显示"高于平均水平"等比较性陈述
* 所有趋势图使用自然色（草绿 / 暖橙），避免红绿警示色

**周报弹窗**（周一首次打开时弹出）：

```
            ┌────────────────────┐
            │                    │
            │  Your Week with    │
            │  Calm Tile Match   │
            │                    │
            │  ────────────      │
            │                    │
            │  70 minutes        │
            │  18 levels         │
            │  5 days active     │
            │                    │
            │  ↑ +10 min from    │
            │    last week       │
            │                    │
            │  ┌──────────────┐  │
            │  │ Share my week│  │   ← 分享按钮
            │  └──────────────┘  │
            │                    │
            │  ┌──────────────┐  │
            │  │  Close        │  │
            │  └──────────────┘  │
            │                    │
            └────────────────────┘
```

---

### 3.8 设置页（Settings）

**Scene 文件**：在 `01_Menu.unity` 内作为 Panel，或单独 `05_Settings.unity`
**核心目标**：满足无障碍需求 + 让用户调整 AI / 主题

**布局**（分组显示）：

```
┌──────────────────────────────┐
│  [←]    Settings              │   ← 顶部栏
├──────────────────────────────┤
│                              │
│  ─── Audio ───               │
│                              │
│  Music             [━━○━━] 60│   ← Slider
│  Sound Effects     [━━━○━] 80│
│  Ambience          [━━○━━] 50│
│                              │
│  ─── Display ───             │
│                              │
│  Font Size                   │
│  ( ) Normal  (●) Large       │   ← Radio 三档
│  ( ) X-Large                 │
│                              │
│  Theme                       │
│  ( ) Auto  (●) Light  ( )Dark│
│                              │
│  High Contrast      [○====] OFF
│  Reduce Motion      [○====] OFF
│                              │
│  ─── Game ───                │
│                              │
│  Show Timer         [====○] ON
│                              │
│  ─── AI Features ───         │
│                              │
│  Adaptive Difficulty[====○] ON
│  Daily Encouragement[====○] ON
│  Smart Hints        [====○] ON
│                              │
│  ─── Language ───            │
│                              │
│  English          >          │   ← 跳转列表
│                              │
│  ─── About ───               │
│                              │
│  Privacy Policy   >          │
│  Contact Us       >          │
│  Version: 1.0.0              │
│                              │
└──────────────────────────────┘
```

**元素清单**（每个分组）：

| 分组 | 字段 | 控件 |
| :--- | :--- | :--- |
| Audio | Music / SFX / Ambience | Slider × 3 |
| Display | Font Size | Radio 三选一 |
| Display | Theme | Radio 三选一 |
| Display | High Contrast | Toggle |
| Display | Reduce Motion | Toggle |
| Game | Show Timer | Toggle |
| AI | Adaptive Difficulty / Encouragement / Smart Hints | Toggle × 3 |
| Language | 当前语言 | 列表项 → 进入语言选择页 |
| About | Privacy / Contact | 列表项 → 跳转 |
| About | Version | 文本（只读） |

**行为**：
* 任何设置变更立即保存到 SaveData.Settings
* Font Size 切换：立即应用到所有 UI（看到字号实时变化）
* Theme 切换：立即应用到当前页面
* AI 三个开关任一关闭：在主菜单不再显示对应 AI 输出（退化到默认）

**无障碍**：
* 所有控件有完整的 ContentDescription
* Toggle 状态变化时屏幕阅读器读出"Adaptive Difficulty turned on"

---

## 四、动画与转场规范

> **本章为速查概要**。完整规格(每条动画的 Token / DOTween Ease / 多阶段 sequence / 粒子参数 / 触感反馈 / Reduced Motion 降级)见 [`动效规格.md`](./动效规格.md)。



### 4.1 场景间转场

| 起始场景 | 目标场景 | 动画 |
| :--- | :--- | :--- |
| 00_Boot → 01_Menu | fade out + fade in，总 600ms |
| 01_Menu → 02_Game | 滑动（右 → 左），300ms ease-in-out |
| 02_Game → 01_Menu | 滑动（左 → 右），300ms ease-in-out |
| 任意 → 03_Stats | 上滑覆盖，300ms ease-out |

### 4.2 Modal 动画

| 类型 | 进入 | 退出 |
| :--- | :--- | :--- |
| 暂停 / 通关 / 确认 | 250ms spring，scale 0.9 → 1.0 + opacity 0 → 1 | 200ms ease-in，反向 |
| 全屏覆盖（如设置） | 上滑覆盖 300ms | 下滑离开 300ms |

### 4.3 牌交互动画

| 动作 | 动画 | 时长 |
| :--- | :--- | :--- |
| 选中 | 边框出现 + Y 上移 4dp | 150ms ease-out |
| 取消选中 | 反向 | 100ms ease-in |
| 消除 | scale 1 → 0 + opacity 1 → 0 + 闪光（accent 色） | 400ms ease-in |
| 重排 | 全部 Tile 随机位移 + 重组 | 500ms ease-in-out |
| 提示推荐 | 推荐的两张 Tile 脉冲呼吸（scale 1 → 1.05 → 1） | 持续到用户点击 |

### 4.4 状态变化动画

| 场景 | 动画 |
| :--- | :--- |
| StatCard 入场 | 错开 100ms 依次浮现（fade in + Y +20dp → 0） |
| 设置切换 Font Size | 所有文本 200ms transition |
| 主题切换 | 所有颜色 300ms transition |
| 加载圈 | 持续 360° 旋转 1.2 秒/圈 |

---

## 五、资源需求清单（阶段 1 必备）

### 5.1 图标（线性图标，2dp 线宽）

| 名称 | 用途 |
| :--- | :--- |
| `icon_settings` | 设置入口 |
| `icon_back` | 返回 |
| `icon_pause` | 暂停按钮 |
| `icon_play` | 开始 / 继续 |
| `icon_restart` | 重玩 |
| `icon_home` | 回主菜单 |
| `icon_hint` | 提示（💡 灯泡） |
| `icon_undo` | 撤销（↶） |
| `icon_shuffle` | 重排（⇄） |
| `icon_check` | 通关 ✓ |
| `icon_lock` | 锁定 🔒 |
| `icon_levels` | 关卡选择 ⊞ |
| `icon_stats` | 进步 ✦ |
| `icon_share` | 分享 |
| `icon_chevron_right` | 列表项箭头 |
| `icon_flame` | 连续登录 🔥 |

**资源来源**：Phosphor Icons (CC-BY) 或 Tabler Icons (MIT)。

### 5.2 牌面图案

* 30 种牌面图案（按麻将牌：万 / 条 / 筒 + 字牌 + 花牌）
* 资源来源：Kenney Mahjong Tile Set（CC0）或自绘
* 阶段 1 用免费资源，阶段 2 评估是否定制

### 5.3 背景（Default 主题：自然山水）

* 1 张主背景图，1080×1920 PNG，柔和、低饱和
* 资源来源：Unsplash CC0 山水照片 + Photoshop 处理

### 5.4 音效

| 文件 | 用途 |
| :--- | :--- |
| `sfx_tile_select.wav` | 牌被选中（很轻） |
| `sfx_tile_match.wav` | 消除（柔和的"叮"） |
| `sfx_button_click.wav` | 按钮按下 |
| `sfx_level_complete.wav` | 通关 |
| `sfx_hint_used.wav` | 提示触发 |

**资源来源**：freesound.org（CC0 优先）。

### 5.5 白噪音（Ambience）—— 阶段 2 加入

* `amb_rain.mp3` 雨声
* `amb_birds.mp3` 鸟鸣
* `amb_stream.mp3` 溪流声

**约束**：每个文件 ≤ 30 秒可循环，CC0 授权。

### 5.6 字体

* `Inter-Regular.ttf` / `Inter-SemiBold.ttf` / `Inter-Bold.ttf`（SIL OFL）
* `NotoSansSC-Regular.otf` / `NotoSansSC-Bold.otf`（SIL OFL）
* 打包到 TextMesh Pro Font Asset

---

## 六、本地化文案表（部分示例）

完整本地化表在 `Assets/_Project/Localization/` 下，按 locale 分文件。以下是阶段 1 关键文案示例（英文）：

| Key | English |
| :--- | :--- |
| `menu.title` | Calm Tile Match |
| `menu.subtitle` | Play at your own pace |
| `menu.button.start` | Start Playing |
| `menu.button.levels` | Levels |
| `menu.button.stats` | My Progress |
| `menu.about` | About |
| `menu.privacy` | Privacy |
| `menu.feedback` | Feedback |
| `game.button.hint` | Hint |
| `game.button.undo` | Undo |
| `game.button.shuffle` | Shuffle |
| `pause.title` | Take a Breath |
| `pause.button.resume` | Resume |
| `pause.button.restart` | Restart |
| `pause.button.menu` | Menu |
| `complete.title` | Level Complete |
| `complete.button.next` | Next |
| `stats.title` | My Progress |
| `stats.today` | Today |
| `stats.thisweek` | This Week |
| `stats.trend` | 7-Day Trend |
| `stats.lifetime` | Lifetime |
| `stats.minutes` | Mindful Minutes |
| `stats.levels_completed` | Levels Completed |
| `stats.streak` | {0} days in a row |
| `settings.title` | Settings |
| `settings.audio` | Audio |
| `settings.music` | Music |
| `settings.sfx` | Sound Effects |
| `settings.ambience` | Ambience |
| `settings.display` | Display |
| `settings.font_size` | Font Size |
| `settings.theme` | Theme |
| `settings.ai` | AI Features |
| `settings.ai.adaptive` | Adaptive Difficulty |
| `settings.ai.encouragement` | Daily Encouragement |
| `settings.ai.smart_hint` | Smart Hints |
| `weekly_recap.title` | Your Week with Calm Tile Match |
| `weekly_recap.share` | Share my week |

完整本地化表（阶段 2 完成时至少 200 条 key）会在阶段 2 单独整理。

---

## 七、阶段 1 UI 实现优先级

按 AI 协作开发指南第七章的开发顺序，UI 实现应该:

| 优先级 | 屏幕 | 备注 |
| :--- | :--- | :--- |
| P0 | 启动页 + 主菜单 | 第 6-8 天，跑通最小循环 |
| P0 | 游戏页 + 暂停 + 通关 | 第 9-14 天，核心玩法 |
| P1 | 关卡选择 | 第 15 天 |
| P1 | 设置（基础项） | 第 16 天 |
| P2 | Mind Stats（基础） | 第 19-22 天 |
| P3 | 设置完整版（含 AI 开关） | 第 23-25 天 |

---

## 八、版本历史

| 版本 | 日期 | 变更 |
| :--- | :--- | :--- |
| v1.0 | 2026-05-26 | 初版：8 屏 MVP UI 规格、色彩 / 字体 / 间距系统、10 个组件、动画规范、资源清单、本地化文案表 |

---

**文档结束**

本规格的所有视觉效果可在配套文件 `../design/prototypes/UI原型.html` 中查看交互演示。
