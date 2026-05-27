# Icon v3 · Midjourney / DALL-E Prompt

**用途**:基于变体 3 的 SVG 设计稿,生成真实手绘质感的最终 App 图标
**目标尺寸**:1024×1024 PNG(适合 Google Play / App Store 提交)

---

## Midjourney v6 Prompt(推荐)

复制下面整段粘贴到 Midjourney:

```
App icon for a relaxing Mahjong puzzle game called "Calm Tile Match",
square 1024x1024 with soft rounded corners.

Composition: two Chinese Mahjong tiles overlapping at angles in the center.
Front tile (tilted left): single bold black Chinese character "發" hand-brushed
in deep forest jade ink on a warm cream tile face. The tile has subtle washi
paper texture and a thin gold-brown border.
Back tile (tilted right, partially visible): the classic "一索" (yao-ji)
mahjong tile showing a peacock-style sparrow perched on a bamboo branch.
The bird has a warm sienna body, sage green wing, and a long flowing
peacock-style tail with a golden eye-spot at the tip. Tile face is cream
colored.

Background: deep forest jade green (#2a5a45) with a soft pale moon glowing
in the upper right corner. Faint bamboo silhouette on the left side.
A few drifting cherry petals in honey-beige and cream. Subtle atmospheric
glow halo behind the tiles.

Below the tiles, the italic serif wordmark "Calm" in warm honey-beige,
elegant and small.

Style: hand-painted Japanese woodblock print aesthetic, soft washi paper
texture, gentle morning light, Studio Ghibli warmth, Hasui Kawase mood,
sumi-e brushwork on the character, NOT digital perfect, NOT 3D rendered.
Soft warm shadows, no harsh edges, generous breathing space.

Mood: zen, mindful, calm, contemplative, designed for older adults
seeking a peaceful puzzle moment.

--ar 1:1 --style raw --v 6 --s 250
```

### 负面提示词(在 SD/Flux 里单独添加)

```
no neon, no electric colors, no harsh red, no saturated green like Vita Mahjong,
no 3D rendering, no plastic look, no metallic shine, no cartoon characters,
no chibi style, no kawaii mascot, no harsh lighting, no dramatic shadows,
no busy patterns, no text overlay other than 發 and Calm wordmark,
no anime style, no gaming UI elements, no medical symbols
```

---

## DALL-E 3 Prompt(自然语言版本)

```
Create a 1024x1024 app icon with rounded corners for a relaxing Mahjong
puzzle game. The background is a deep forest jade green color, with a
soft glowing pale moon in the upper right corner and faint bamboo
silhouettes on the left.

In the center, two Chinese Mahjong tiles overlap at slight angles. The
front tile, tilted slightly left, shows the bold Chinese character 發
(meaning "fortune" or "green dragon" in Mahjong) hand-brushed in deep
forest jade ink on a warm cream paper-textured tile. The back tile,
tilted slightly right and partially visible behind, shows the classic
Mahjong "one bamboo" tile illustrated as a peacock-style sparrow with
a warm sienna body, sage green wing, and a long flowing tail with a
golden eye-spot, perched on a bamboo branch.

Below the tiles, the word "Calm" appears in elegant italic serif
typography in warm honey-beige color.

A few cherry blossom petals drift gently in the air. The overall style
is reminiscent of Japanese woodblock prints by Hasui Kawase, with soft
washi paper texture, hand-painted brushwork, Studio Ghibli warmth, and
a meditative zen atmosphere. The image avoids any digital, 3D, neon,
or saturated commercial colors.
```

---

## Stable Diffusion XL Prompt

```
(masterpiece:1.3), (zen mahjong app icon:1.4), (deep forest jade background:1.2),
two mahjong tiles overlapping at angles, front tile bold black 發 character
hand-brushed sumi-e style on cream washi paper tile, back tile classic 一索
yao-ji peacock-style sparrow on bamboo branch warm sienna body sage green wing,
soft glowing pale moon upper right, bamboo silhouette left, drifting cherry
petals honey-beige cream, "Calm" italic serif wordmark warm honey beige below,
hand-painted, washi paper texture, hasui kawase mood, studio ghibli warmth,
soft warm shadows, generous negative space, mindful atmosphere

Negative prompt: neon, electric colors, saturated red, vita mahjong style green,
3D, plastic, metallic, photorealistic, cartoon, chibi, harsh lighting,
busy patterns, text overlay, anime, gaming UI, medical symbols
```

---

## 迭代建议

**第一轮(8 张)**:用上面 prompt 跑 4-8 张候选
**第二轮(4 张)**:挑 1-2 个方向最对的,用 vary / remix 微调
**第三轮(终稿)**:用 upscale 或在 Photoshop / Figma 里微调最终版

**最常见的问题与修正**:
* 發 字写错或变形 → 加 `chinese calligraphy 發 character` 强调,或后期 Figma 把字替换为正确版本
* 鸟太复杂导致小尺寸糊 → 加 `minimalist bird illustration`、降低 `--s` 参数
* 背景太亮 → 加 `low key lighting`、`deep dark green background`
* 牌面文字位置偏 → 用 inpainting 局部修

---

## 输出后的处理

1. 用 Photoshop / Affinity Designer 打开生成的 1024×1024 PNG
2. 检查 發 字是否正确(如果不正确,**自己用 Songti 字体重新打上去**——AI 经常写错汉字)
3. 导出多个尺寸用于不同场景:
   - 1024×1024:Google Play / App Store 主图标
   - 512×512:商店列表缩略图
   - 192×192:Android 自适应图标前景
   - 128×128 / 96×96 / 48×48:不同 dpi 设备适配
4. iOS 自适应图标:需要圆角 mask 自适应

---

## 参考:本地 SVG 版本

`icon_concept_v3_forest_jade.svg` 是设计师手工绘制的参考版本——
**精确遵循了项目的色板和构图**。当 AI 输出不达预期时,以此 SVG 为基准回归。

**色板锚点**:
- 背景 Forest Jade: `#2a5a45`
- 牌面 Cream: `#FFFFFF → #F0EBD8`(渐变)
- 牌面 Sage Cream: `#F5EFD8 → #E5DCC2`(背面牌略偏黄)
- 發 字 Forest Jade: `#2a5a45`(同背景)
- 鸟身 Sienna: `#C77B5B`
- 鸟翅 Sage: `#7A9E7E`
- 鸟尾 Deep Sage: `#3a5c40`
- 金色 Honey: `#D9B98E`
- 月光 Cream Light: `#F5EFD8`
- Wordmark Calm: `#D9B98E`

---

**文档结束**。生成后第一时间发给我截图,我帮您看哪一版最对、需要怎么微调。
