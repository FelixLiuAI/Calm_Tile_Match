# Calm Tile Match · 视觉设计生成指南

**版本**：v1.0
**编写日期**：2026-05-26
**适用范围**：阶段 1-3 所有视觉资产生成
**主要受众**：**图像生成 AI 模型**(Midjourney v6+ / DALL-E 3 / Stable Diffusion XL / Flux 等),以及负责操作这些模型的人
**关联文档**：《UI 规格 v1.0》、《项目规划 v2》第一节(品牌定位)
**使用方式**：把本指南整篇或对应章节喂给图像 AI 工具,让它按规范生成图

---

## 前言:这份文档的用法

本文档是**给图像生成 AI 看的视觉生产规范**。它不是设计稿,而是**让 AI 生成设计稿的"提示词指南"**。

### 工作流程

```
1. 您挑一个要生成的资产(如"App 图标")
   ↓
2. 复制本指南的"通用风格块" + 对应资产的具体提示词
   ↓
3. 粘贴到 Midjourney / DALL-E / SD 等
   ↓
4. 生成多个候选,挑一个最符合的
   ↓
5. 用 SD 等工具放大 / 修图 / 调色
   ↓
6. 资产入库
```

### 重要原则

* **永远先喂"通用风格块"**——它定义品牌的整体调性
* **再附加具体资产提示词**——它定义这个资产特有的内容
* **必须包含负面提示词**——告诉 AI 不要做什么
* **多次迭代**——一次生成成功率很低,准备生 5-10 次再挑

---

## 一、品牌精神(必读)

在生成任何视觉前,先让 AI 理解品牌:

> **Calm Tile Match** is a relaxing Mahjong puzzle game for older adults (35-70) seeking moments of mindful focus.
>
> Visual essence: **Zen, natural, soft, warm, unhurried**.
> Emotional core: **a quiet morning in a Japanese tea garden** — slow, attentive, gentle.
> Anti-aesthetic: avoid anything that feels **techy, urgent, gamey, bright, or commercial**.

这段英文可以直接作为任何 prompt 的开头。

---

## 二、通用风格块(每个 prompt 必加)

把这段复制到每次生成的 prompt 开头:

```
Style: zen minimalist, soft warm natural palette, washi paper texture,
gentle morning light, low saturation, organic composition, calming mood,
elegant Japanese aesthetic, hand-painted feel, generous negative space.

Color palette: soft cream (#F7F4ED), warm sand (#EDE8DC), muted sage (#7A9E7E),
honey beige (#D9B98E), deep forest (#2E3A2C), no neon or bright primary colors.

Lighting: diffused soft morning light, no harsh shadows, no high contrast.

Mood keywords: serene, tranquil, mindful, breathing, slow, intentional, warm.
```

### 各模型的语法适配

| 模型 | 提示词风格特点 | 调整建议 |
| :--- | :--- | :--- |
| **Midjourney v6+** | 喜欢逗号分隔 + 风格关键词 + `--ar 比例 --style raw --v 6` | 加 `--style raw` 避免过度风格化;参数放结尾 |
| **DALL-E 3** | 喜欢自然语言长描述 | 把通用风格块改写成 1-2 段散文,自然描述 |
| **Stable Diffusion XL** | 喜欢权重括号 `(keyword:1.3)` | 重点关键词加权重,负面提示词单独写 |
| **Flux** | 同 SD,但理解能力更强 | 可用 SD 同款提示词 |
| **Imagen / Gemini** | 自然语言为主 | 同 DALL-E |

---

## 三、按资产分类的提示词清单

### 资产 1:App 图标 (Launcher Icon)

**用途**:Google Play 商店 + 设备主屏
**规格**:1024×1024 PNG,圆角自适应(Android)/ iOS 圆角

**完整 prompt**:

```
[通用风格块]

App icon for a relaxing Mahjong puzzle game called "Calm Tile Match".
Design: a single elegant Mahjong tile (the bamboo "1" pattern, 一索) seen
from a slightly tilted angle, centered against a soft cream background.
The tile has gentle warm shadow underneath suggesting it floats slightly
above the surface. Tile face shows a single hand-painted bamboo stalk
with one leaf, brushwork style, deep forest green ink.

Behind the tile: a faint sketched ginkgo leaf or maple leaf as background
accent, very low opacity (~15%), suggesting nature without distracting.

Style: flat-ish but with subtle dimension, like a Muji or Studio Ghibli
product illustration. NOT 3D-rendered. NOT photorealistic. Feels like
hand-crafted.

Format: 1024x1024, centered composition with generous padding (no element
touches the edge within 80px), suitable for circular cropping (Android)
and rounded-square cropping (iOS).

--ar 1:1 --style raw --v 6
```

**负面 prompt**:

```
no text, no letters, no numbers visible on the tile face, no 3D rendering,
no plastic look, no neon, no gradient backgrounds, no shadows that are too dark,
no glow effects, no metallic finishes, no busy patterns, no multiple tiles,
no UI elements, no game screenshots
```

**迭代提示**:
* 生成 6-8 个候选
* 挑选标准:60 岁老人一眼看到要觉得"温暖" + "想玩"
* 用 Figma 或 Photoshop 微调位置和颜色

---

### 资产 2:启动屏背景 (Boot Screen Background)

**用途**:00_Boot 场景的全屏背景
**规格**:1080×1920 PNG(或 SVG 矢量更佳)

**完整 prompt**:

```
[通用风格块]

A serene minimal background for an app's loading screen. Pale cream colored
washi paper texture covers the entire surface. In the lower third, a very
faint horizontal brushstroke suggesting a misty mountain horizon, painted
in muted sage green ink with sumi-e brushwork style. In the upper area,
empty space with maybe one or two tiny stylized cherry blossom petals
drifting (very small, low opacity).

The whole image should feel like dawn — soft, calm, unhurried, almost
empty but with intentional artistry.

No characters, no UI, no logos, no text. Pure abstract zen background.

--ar 9:16 --style raw --v 6
```

**负面 prompt**:

```
no characters, no humans, no animals, no text, no logos, no UI elements,
no buttons, no game elements, no tiles, no high contrast, no saturated colors,
no urban scenery, no modern objects
```

---

### 资产 3:Default 主题背景(自然山水)

**用途**:阶段 1 默认主题的游戏背景 / 主菜单背景
**规格**:1080×1920 PNG,可平铺

**完整 prompt**:

```
[通用风格块]

A landscape background suitable as wallpaper for a meditation app. View:
distant misty mountains layered in soft greens and beiges, with a calm
lake or river in the foreground reflecting the sky. Subtle bamboo or pine
silhouettes on the side. Style of a Chinese ink-wash painting (shanshui)
but softer and warmer, NOT pure black-and-white — uses the cream/sage/honey
beige palette throughout.

The image should be calming when used as a backdrop behind tiles and UI.
Avoid any focal point that competes with foreground content. The composition
should have a wide middle area that's relatively empty (where game tiles
will sit).

--ar 9:16 --style raw --v 6
```

**负面 prompt**:

```
no people, no animals, no buildings except maybe a tiny distant pagoda,
no harsh lighting, no dramatic colors, no busy detail in the middle of the
image, no text
```

**变体生成**:同一 prompt 用不同 seed 生 5-8 张,挑构图最干净的。

---

### 资产 4:BambooMorning 主题背景(阶段 2 解锁)

**用途**:解锁主题之一
**规格**:同上

**完整 prompt**:

```
[通用风格块]

A close-up perspective of a bamboo grove at early morning. View through
slender bamboo stalks reaching upward, with soft golden morning light
filtering through the leaves. Mist between the stalks. Style: minimalist
Japanese landscape painting (similar to Hasui Kawase woodblock prints
but in our color palette).

Composition: vertical stalks on left and right, open misty middle suitable
for game content. Light from upper-left.

--ar 9:16 --style raw --v 6
```

---

### 资产 5:LakeSunset 主题背景(阶段 2 解锁)

**用途**:解锁主题之一
**规格**:同上

**完整 prompt**:

```
[通用风格块]

A calm lake at golden hour, water perfectly still and reflecting the warm
honey-beige and muted sage colors of an unseen sky. A few distant reeds
or a single small boat silhouette far in the background. The image should
feel like the moment just before sunset — warm, contemplative, peaceful.

Painterly, soft brushwork, NOT photorealistic.

--ar 9:16 --style raw --v 6
```

---

### 资产 6:麻将牌面图案(30 种)

**用途**:游戏中的麻将牌
**规格**:每张 256×384 PNG (3:4 比例) 透明背景

**说明**:这是最关键也最容易出问题的资产。AI 生成准确的麻将牌面非常难——建议直接使用 Kenney 等开源 CC0 资源,或自己用 Figma 绘制。**只有当您要换"风格化"牌面时才用 AI 生成**。

**风格化牌面 prompt 模板**(以 1-9 万为例):

```
A single Mahjong tile face design, hand-painted style. The face shows the
Chinese character "[一/二/三/...]萬" centered, painted in deep forest green
ink (#2E3A2C) on a soft cream tile background (#F7F4ED). The character has
a calligraphic brushstroke style, NOT digital perfect. Below the character,
a tiny decorative element (like a small ginkgo leaf or single brushstroke
accent) in muted sage.

Background: solid cream tile face, slight washi paper texture, very subtle
warm shadow on the bottom edge to suggest dimension. No frame, no border
beyond the tile shape itself. Transparent outside the tile.

Format: 256x384 (3:4 aspect ratio), centered character, generous padding.

--ar 3:4 --style raw --v 6
```

**类型列表**(共 ~30 种,生成时按系列批量做):

| 类型 | 数量 | 提示词关键描述 |
| :--- | :--- | :--- |
| 万 Wan (1-9) | 9 | 中文字 "一萬"-"九萬" |
| 条 Bamboo (1-9) | 9 | 1 用 1 只小鸟,2-9 用对应数量的竹枝 |
| 筒 Dots (1-9) | 9 | 圆点排列,1=单大圆点,2=两点,9=九点 |
| 风 Winds (4) | 4 | 中文字 "東"、"南"、"西"、"北" |
| 中发白 Dragons (3) | 3 | "中"红字 / "發"绿字 / 空白(白板) |

**警告**:AI 生成中文字时**极容易写错或变形**。建议用 AI 生成"卡片设计"(无字),然后用 Figma 手工加规整的中文字。

---

### 资产 7:UI 通用元素

#### 7.1 加载图标(Loading Spinner)

**规格**:200×200 PNG / SVG

**prompt**:

```
A simple zen loading icon — a slowly rotating brushstroke circle, like a
single ink brushstroke forming an incomplete enso (Japanese zen circle).
Color: muted sage green. Center: empty. Style: hand-painted brushstroke,
not vector-perfect. Suitable for animation as it rotates.

--ar 1:1 --style raw --v 6
```

#### 7.2 按钮按下涟漪(Ripple)

阶段 1 不用 AI 生成,用 CSS 动画即可。

#### 7.3 空状态插画(Empty Mind Stats)

**规格**:600×400 PNG 透明背景

**用途**:当用户还没玩过任何关卡时,Mind Stats 页显示

**prompt**:

```
[通用风格块]

A small minimalist illustration of an empty meditation cushion sitting on
a wooden floor, viewed from above. Soft warm light from upper-right.
Beside the cushion, a single tea cup with steam rising. Style: simple
flat illustration with soft shading, in our cream/sage/honey palette.

Conveys: "Your seat is here, waiting for you."
Composition: centered, generous padding, transparent background outside.

--ar 3:2 --style raw --v 6
```

---

### 资产 8:Mind Stats 趋势图背景纹理

**用途**:Mind Stats 卡片背景的极淡纹理(几乎不可见)
**规格**:可平铺 PNG

**prompt**:

```
A very subtle seamless tileable texture for app background. Cream colored
base with extremely faint washi paper fiber texture, almost imperceptible.
Suitable for use behind text. No pattern that would compete with
foreground content.

--ar 1:1 --style raw --v 6 --tile
```

---

### 资产 9:Weekly Garden 分享卡模板

**用途**:Weekly Garden 周报的可分享图片底图
**规格**:1080×1920 PNG

**说明**:周报卡片是 Canvas API 实时渲染的(包含用户数据),但**底图模板**可以预先 AI 生成。

**prompt**:

```
[通用风格块]

A blank vertical poster template suitable for sharing on social media.
Top 20%: empty cream space with a delicate hand-drawn ginkgo leaf in the
top-right corner. Middle 50%: large clean cream area with a faint
horizontal sage green watercolor wash across the middle. Bottom 30%:
empty cream space with a small abstract brushstroke at the bottom-left.

The whole image should feel like elegant stationery — a Japanese letter
paper waiting to be written on. The middle 50% will have text overlaid
by code later, so keep that area visually quiet.

--ar 9:16 --style raw --v 6
```

---

### 资产 10:Style Insights 人格插画(阶段 3,共 5 张)

**用途**:玩家"游戏人格"的代表性插画
**规格**:每张 600×600 PNG

**5 个人格**:

#### The Methodical 深思熟虑型
```
A small minimalist illustration of a single Mahjong tile being slowly
turned over by an unseen hand, in soft morning light. Conveys patience
and attention. Style: gentle Studio Ghibli illustration.
```

#### The Quick 直觉型
```
Two Mahjong tiles in motion, suggesting a swift confident match, with
gentle motion blur in our palette. Conveys grace and intuition.
```

#### The Patient 耐心型
```
A single steaming tea cup beside a Mahjong tile, on a wooden surface.
Conveys waiting calmly. Soft morning light.
```

#### The Strategic 战略型
```
A tea-ceremony-like arrangement of a few Mahjong tiles forming a small
deliberate pattern. Conveys thoughtful planning. Top-down view.
```

#### The Explorer 探索型
```
A small bird (sparrow) perched on a Mahjong tile, looking outward.
Conveys curiosity and wandering. Soft watercolor style.
```

每张都加通用风格块。

---

### 资产 11:营销截图配图(8 张,商店上架用)

**用途**:Google Play 商店截图配图,每张 1080×1920,大字标语 + 截图元素

**说明**:实际截图来自 APP,但**背景层和装饰元素**可以用 AI 生成。每张分别有不同标语:

| # | 标语 | 视觉重点 |
| :--- | :--- | :--- |
| 1 | "Play at your own pace" | 一张孤独的 Mahjong 桌面照,无人 |
| 2 | "No timers. No pressure." | 一只茶杯旁边一些散落的 Mahjong 牌 |
| 3 | "A puzzle that knows your rhythm" | 抽象波浪 + 牌面元素 |
| 4 | "Mindful minutes, every day" | 沙漏 + 树叶 |
| 5 | "Your week, beautifully reflected" | 翻开的笔记本和墨水笔 |
| 6 | "Offline. Quiet. Yours." | 关掉的 Wi-Fi 图标 + 茶 |
| 7 | "Designed for older eyes" | 大字号 Mahjong 牌特写 |
| 8 | "Just you, the tiles, and a few quiet minutes" | 全场景禅意桌面 |

每张的 prompt 模板:

```
[通用风格块]

A clean vertical phone screenshot background for Google Play store.
Top 30%: hero illustration of [对应视觉重点].
Middle 40%: empty cream space (will overlay app screenshot here).
Bottom 30%: empty cream space with subtle decorative element.

Composition: vertical 9:16, clean, generous padding, no other text.

--ar 9:16 --style raw --v 6
```

---

## 四、负面提示词总清单

这些**永远不要出现**在 Calm Tile Match 的视觉里:

### 颜色避免
* `bright red`, `electric blue`, `neon green`, `vivid yellow`, `saturated`, `vibrant`
* `dark mode tech aesthetic`
* `pure black background` (用深森林绿替代)

### 风格避免
* `cyberpunk`, `futuristic`, `sci-fi`, `tech`, `digital`
* `3D rendered`, `cgi`, `plastic`, `metallic`
* `photorealistic` (除非特殊需要)
* `cartoon`, `chibi`, `kawaii`, `cute mascot character`
* `aggressive`, `bold`, `loud`, `urgent`
* `commercial`, `advertising`, `corporate`

### 元素避免
* `text overlay` (除非明确需要,且通常自己加文字效果更好)
* `multiple people`, `crowd`
* `screens`, `monitors`, `TVs`, `computers`
* `medical equipment`, `hospital`, `pills`, `medicine`
* `red cross`, `medical symbols` (合规红线)
* `clocks showing urgent time`, `stopwatches`
* `dollar signs`, `money`, `shopping`
* `warning icons`, `exclamation marks`

### 情绪避免
* `dramatic`, `intense`, `dark mood`
* `competitive`, `winning`, `loser`
* `productivity`, `efficiency` (这是反健康感的)
* `young trendy`, `gen z aesthetic`, `tiktok style`

---

## 五、视觉 Do / Don't 总清单

### ✅ DO (鼓励)

* 大量负空间,留白充裕
* 暖色调:奶油、米色、淡沙、雾绿、蜂蜜橙
* 手绘 / 水彩 / 水墨笔触感
* 自然元素:竹、银杏叶、樱花、茶具、湖、远山
* 柔和阴影,无锐利投影
* 不对称但平衡的构图
* 单一焦点 + 大量呼吸空间
* 缓慢、安静的动态(雾、水、光)

### ❌ DON'T (禁止)

* 满铺、密集的画面
* 高饱和度色块对撞
* 网格状刻板布局
* 多元素争夺注意力
* 鲜艳红色 / 蓝色 / 任何荧光色
* 数码 / 科技 / 未来感视觉
* 卡通 / 萌系角色
* 任何医学符号或仪器
* 大量装饰花纹堆积
* 商业广告气质(箭头、徽章、促销标签)

---

## 六、参考风格艺术家与视觉关键词

在 Midjourney / SD 等模型里加这些关键词能稳定提升符合度:

### 推荐艺术家(版权安全的方向)
* **Hasui Kawase** —— 日本风景版画,我们要的氛围接近他
* **Hokusai** —— 简洁线条
* **Studio Ghibli** (宫崎骏) —— 治愈系手绘感
* **Hiroshige** —— 季节景物
* **Wabi-sabi aesthetic** —— 残缺美 / 朴素
* **Sumi-e** —— 水墨技法

### 视觉风格关键词(英文 prompt 用)
* `washi paper texture`
* `sumi-e ink wash`
* `morning haze`
* `golden hour`
* `negative space composition`
* `breath of nature`
* `wabi-sabi`
* `mindful aesthetic`
* `tea ceremony atmosphere`
* `Japanese minimalism`

### 不要用的关键词(可能引发版权或风格漂移)
* 具体在世艺术家名(如 `Greg Rutkowski`)
* 商业品牌名(如 `Apple style`、`Instagram aesthetic`)
* 流行文化引用

---

## 七、测试与迭代流程

每个资产建议这样跑:

```
轮 1:粗放生成
   - 用本文档的 prompt,生成 8-12 个候选
   - 不调整,只看哪些方向对
   - 挑 2-3 个最对的方向

轮 2:精修
   - 对选中的方向,用 SD 或 Flux 做局部修改
   - 调整构图、颜色、笔触
   - 用 inpainting 去除不想要的元素

轮 3:终稿
   - 用 SDXL 1.5x-2x 放大
   - 在 Photoshop / Affinity 做最终调色
   - 导出对应格式
```

**每个资产花费时间预期**:1-3 小时(包含选稿和精修)。
**每个资产 AI 调用成本**:约 $0.5 - $3(取决于模型和迭代次数)。

---

## 八、资产生成优先级

按阶段开发优先级排序:

### 阶段 1 必备(开发前必须有)

1. App 图标(1 个主版本 + 自适应版本)
2. 启动屏背景
3. Default 主题背景
4. 30 种麻将牌面(或直接用 Kenney CC0 资源)
5. 空状态插画(Mind Stats)

### 阶段 2 必备

6. BambooMorning 主题背景
7. LakeSunset 主题背景
8. Weekly Garden 分享卡模板
9. UI 装饰元素(加载图标等)

### 阶段 3 必备(上架前)

10. 营销截图 8 张配图
11. 宣传视频关键帧 5-10 帧
12. Style Insights 人格插画 5 张

### 阶段 4 必备

13. Yearly Story 分享卡模板
14. Gift Mode 插画

---

## 九、版权与合规

### 必须确认的

* AI 生成内容的商业使用许可(各平台政策不同,2026 年仍在变化)
* Midjourney:订阅用户拥有商用权(确认订阅档位)
* DALL-E:OpenAI 商用条款
* Stable Diffusion / Flux:开源模型本身无限制,但训练数据可能有问题——商用前咨询法律顾问

### 必须避免的

* 生成时不要提示词包含品牌名(除非是我们自己的"Calm Tile Match")
* 不要生成可识别的真实人物形象
* 不要使用受版权保护的艺术风格关键词(在世艺术家、知名 IP)

---

## 十、附录 A:可直接使用的 5 个起步 Prompt

如果您现在就想测试,这是开箱即用的 5 条 prompt(已含通用风格块):

### A1. App 图标快速测试

```
zen minimalist Mahjong tile app icon, single bamboo tile floating with soft
shadow, cream background #F7F4ED, sage green ink brushstroke leaf accent,
washi paper texture, hand-painted aesthetic, Studio Ghibli mood, no text,
no 3D, no neon, no harsh shadows. --ar 1:1 --style raw --v 6
```

### A2. 启动屏背景

```
serene zen background, pale cream washi paper, faint sumi-e mountain
horizon in muted sage, drifting cherry blossom petals, dawn light,
generous negative space, no characters, no text, peaceful empty
composition. --ar 9:16 --style raw --v 6
```

### A3. Default 主题山水

```
soft Chinese ink-wash mountains landscape, warm cream and sage palette,
calm lake reflection, distant misty peaks, painterly brushwork, generous
empty middle for content overlay, calming wallpaper. --ar 9:16 --style
raw --v 6
```

### A4. 空状态插画

```
minimalist illustration, empty meditation cushion on wooden floor with
steaming tea cup beside it, soft warm morning light from upper right,
cream and sage palette, Studio Ghibli style flat shading, transparent
background outside scene. --ar 3:2 --style raw --v 6
```

### A5. 周报分享卡底图

```
elegant blank vertical poster template, Japanese washi letter paper
aesthetic, ginkgo leaf decoration top-right, faint sage watercolor wash
middle, brushstroke accent bottom-left, quiet middle area for text
overlay, cream palette. --ar 9:16 --style raw --v 6
```

---

## 附录 B:版本历史

| 版本 | 日期 | 主要变更 |
| :--- | :--- | :--- |
| v1.0 | 2026-05-26 | 初版:品牌精神、通用风格块、负面提示词、各模型语法差异、11 类资产完整提示词清单、Do/Don't 视觉规范、参考艺术家、迭代流程、阶段优先级、版权合规、5 个起步 prompt |

---

**文档结束**

把整篇喂给图像 AI(Midjourney / DALL-E / SD / Flux),或按章节复制需要的部分。
每个资产生成后,**保留原始 prompt 截图**,便于复现和迭代。
