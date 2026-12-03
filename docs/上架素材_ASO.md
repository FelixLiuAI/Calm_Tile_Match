> **适用范围（2026-12-03）**：本文保留早期设计参考，其中海外人群、Unity/C#、Firebase、Google Play、14/30 关规模与平台数值不是当前微信首发要求。当前方向与规则以 [产品规划](项目规划_v2.md)、[架构纲要](架构纲要.md) 和 [项目状态](../PROJECT_STATUS.md) 为准；采用具体视觉或交互规格前核对当前实现，不把历史检查结果当作微信真机验收。

# Calm Tile Match · 上架素材 ASO

**最后更新**: 2026-05-28  
**用途**: 统一 Google Play 商店关键词、短描述、长描述、截图脚本与 Feature Graphic 生成提示。  
**适用阶段**: 阶段 2-3

---

## 1. ASO 方向

核心原则:

* 不走“脑训练”“预防痴呆”这类高风险词
* 主打 `relaxing`, `calm`, `offline`, `mahjong puzzle`
* 同时兼顾“给父母下载”的购买决策心智

---

## 2. 关键词候选

### 2.1 EN 候选

| Keyword | 热度 | 竞争度 | 备注 |
| :--- | :--- | :--- | :--- |
| mahjong solitaire | 高 | 高 | 主词 |
| mahjong puzzle | 高 | 中高 | 主词 |
| relaxing puzzle | 中高 | 中 | 主词 |
| calm game | 中 | 中 | 主词 |
| offline puzzle game | 中 | 中 | 主词 |
| zen puzzle | 中 | 中低 | 长尾 |
| quiet game | 中低 | 低 | 长尾 |
| mindful puzzle | 中低 | 低 | 长尾 |
| tile matching | 高 | 中高 | 长尾 |
| mahjong match | 中高 | 中高 | 长尾 |
| stress relief game | 中 | 中 | 长尾 |
| peaceful game | 中低 | 低 | 长尾 |
| daily calm game | 低 | 低 | 长尾 |
| senior friendly game | 低 | 低 | 长尾 |
| no timer puzzle | 低 | 低 | 长尾 |

### 2.2 ZH 候选

| Keyword | 热度 | 竞争度 | 备注 |
| :--- | :--- | :--- | :--- |
| 麻将连连看 | 高 | 高 | 主词 |
| 麻将纸牌 | 高 | 中高 | 主词 |
| 休闲益智 | 高 | 高 | 泛词 |
| 放松游戏 | 中高 | 中 | 主词 |
| 禅意游戏 | 中 | 中低 | 长尾 |
| 离线游戏 | 高 | 中 | 主词 |
| 安静小游戏 | 中低 | 低 | 长尾 |
| 慢节奏游戏 | 中低 | 低 | 长尾 |
| 无压力游戏 | 低 | 低 | 长尾 |
| 老年友好游戏 | 低 | 低 | 长尾 |
| 大字版游戏 | 低 | 低 | 长尾 |
| 解压拼图 | 中高 | 中 | 长尾 |
| 治愈系游戏 | 中高 | 中 | 长尾 |
| 每日放松 | 中 | 低 | 长尾 |
| 离线益智 | 中 | 中低 | 长尾 |

### 2.3 推荐主词

英文主词:

1. `mahjong solitaire`
2. `mahjong puzzle`
3. `relaxing puzzle`
4. `calm game`
5. `offline puzzle game`

中文主词:

1. `麻将连连看`
2. `麻将纸牌`
3. `放松游戏`
4. `禅意游戏`
5. `离线游戏`

---

## 3. 短描述

### 3.1 EN 短描述

候选 1:

`A relaxing Mahjong puzzle with calm visuals, offline play, and no pressure.`

候选 2:

`Match tiles at your own pace in a quiet, offline Mahjong puzzle game.`

推荐使用:

`Match tiles at your own pace in a quiet, offline Mahjong puzzle game.`

### 3.2 ZH 短描述

候选 1:

`一款安静放松、可离线游玩的麻将连连看。`

候选 2:

`按自己的节奏来玩,轻松无压力的离线麻将连连看。`

推荐使用:

`按自己的节奏来玩,轻松无压力的离线麻将连连看。`

---

## 4. 长描述

### 4.1 EN 长描述

`Calm Tile Match is a relaxing Mahjong puzzle for people who want a quieter way to play.

There is no pressure to rush. No noisy score chase. No need to stay online. Just match tiles, clear the board, and enjoy a few peaceful minutes at your own pace.

Why players may love Calm Tile Match:

- Relaxing Mahjong puzzle gameplay
- Offline play for everyday moments
- Gentle visuals inspired by calm natural spaces
- Large text options and senior-friendly touch targets
- No-pressure pacing with optional help when you need it
- Mind Stats and weekly reflection features planned to help you notice your own rhythm

Designed for slower, more intentional play:

Calm Tile Match is built for players who want a puzzle game that feels warm, readable, and unhurried. Whether you play for five minutes in the morning or settle in for a longer evening session, the experience stays soft and welcoming.

Core features:

- Hand-crafted Mahjong puzzle levels
- Quiet and readable interface
- Offline-friendly core gameplay
- Theme options and accessibility-minded design
- A peaceful atmosphere with room to breathe

Play at your own pace, one calm board at a time.` 

### 4.2 ZH 长描述

`Calm Tile Match 是一款更安静、更放松的麻将连连看。

这里没有催促你的倒计时,没有吵闹的分数竞争,也不需要一直联网。你只需要配对牌面、清空棋盘,在自己的节奏里享受几分钟安静时光。

你可能会喜欢它的原因:

- 轻松放松的麻将连连看玩法
- 支持离线游玩
- 柔和自然、安静克制的视觉风格
- 更适合中老年用户的大字号与大点击区域
- 默认无压力的节奏,需要时再给你温和帮助
- 规划中的 Mind Stats 与 Weekly Garden,帮助你看见自己的节奏

这款游戏适合想要慢一点、柔和一点、读起来更轻松一点的玩家。无论你是在早晨玩五分钟,还是在晚上静静地多玩几局,它都会尽量保持安静、清晰、舒服。

核心特点:

- 手工设计的麻将关卡
- 易读、安静的界面
- 核心玩法支持离线
- 提供主题与无障碍友好设计
- 给自己留一点呼吸感和安静感

按自己的节奏来玩,一局一局慢慢放松。`

---

## 5. 截图脚本

| Shot | 屏幕 | 标题文案 | 副文案 | 背景建议 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | 主菜单 | `Play at your own pace` | `A quiet Mahjong puzzle for everyday calm` | 默认自然山水 |
| 2 | 游戏页 | `No pressure, just gentle focus` | `Match tiles and clear the board at your own rhythm` | 棋盘 + 柔和空白区 |
| 3 | 选关页 | `Hand-crafted levels` | `From light starts to deeper, mindful boards` | 选关卡片清晰展示 |
| 4 | 设置页 | `Readable and senior-friendly` | `Large text, calm themes, and simple controls` | 设置页浅色背景 |
| 5 | Mind Stats | `See your own rhythm` | `A soft reflection on your play, day by day` | Mind Stats 图表页 |
| 6 | Weekly Garden | `A gentle weekly reflection` | `Look back on your week in a calm, visual way` | Weekly Garden 分享卡 |

---

## 6. Feature Graphic Prompt

规格: `1024x500`

建议 prompt:

`Zen minimalist banner for a relaxing Mahjong puzzle game, soft cream and muted sage palette, one elegant Mahjong tile in foreground, distant misty mountains and bamboo silhouettes, large calm empty area for store text overlay, warm diffused morning light, low saturation, peaceful and senior-friendly mood, no neon, no UI, no extra objects`

负面 prompt:

`no text baked in, no crowded composition, no dark gaming aesthetic, no neon, no action scene, no multiple focal points`

---

## 7. 仍未完成项

这份文档已覆盖:

* `F1` 关键词候选
* `F2` 短描述与长描述
* `F3` 截图脚本
* `F6` Feature Graphic prompt

仍未覆盖:

* `F4` 隐私政策
* `F5` 使用条款
