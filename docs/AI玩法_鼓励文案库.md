> **适用范围（2026-12-03）**：本文保留早期设计参考，其中海外人群、Unity/C#、Firebase、Google Play、14/30 关规模与平台数值不是当前微信首发要求。当前方向与规则以 [产品规划](项目规划_v2.md)、[架构纲要](架构纲要.md) 和 [项目状态](../PROJECT_STATUS.md) 为准；采用具体视觉或交互规格前核对当前实现，不把历史检查结果当作微信真机验收。

# Calm Tile Match · AI玩法鼓励文案库

**最后更新**: 2026-05-28  
**用途**: 为阶段 1 的本地“每日鼓励”功能提供可直接落地的模板库。  
**适用范围**: `LocalAiProvider.GenerateDailyEncouragementAsync`

---

## 1. 使用原则

* App 内不出现 `AI` 字样
* 不使用医学声明
* 单条文案建议 `<= 80` 英文字符
* 优先使用“陪伴、节奏、安静、呼吸、今天、回来”这类温和词
* 避免评判感过强的词,如 `failed`, `weak`, `smart enough`, `train harder`

---

## 2. 模板族定义

本库按 8 个模板族组织:

1. `first_time`
2. `morning`
3. `streak`
4. `returning`
5. `slow_pace`
6. `weekend`
7. `evening`
8. `default`

字段约定:

* `TemplateId`: 全局唯一 key
* `Group`: 模板族 ID
* `EN`: 英文文案
* `ZH`: 中文参考文案
* `Placeholders`: 可替换变量
* `UseWhen`: 建议触发语境

---

## 3. 模板总表

| TemplateId | Group | EN | ZH | Placeholders | UseWhen |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `enc.first.01` | first_time | Welcome. Take your time today. | 欢迎你。今天慢慢来。 | 无 | 首次进入 |
| `enc.first.02` | first_time | A quiet start is more than enough. | 安静地开始,就很好。 | 无 | 首次进入 |
| `enc.first.03` | first_time | Begin with one gentle match. | 从一对轻松的牌开始。 | 无 | 首次进入 |
| `enc.first.04` | first_time | Nothing to rush. Just one calm board. | 不必着急,先玩一局安静的牌。 | 无 | 首次进入 |
| `enc.morning.01` | morning | Good morning. A few mindful minutes ahead. | 早上好。前面有几分钟安静时光。 | 无 | 早晨首次进入 |
| `enc.morning.02` | morning | A gentle board for a clear morning. | 一局轻柔的牌,配一个清爽的早晨。 | 无 | 早晨首次进入 |
| `enc.morning.03` | morning | Start soft. Let the day arrive slowly. | 轻轻开始,让今天慢慢展开。 | 无 | 早晨首次进入 |
| `enc.morning.04` | morning | Morning light, quiet tiles, your own pace. | 晨光、安静的牌、你的节奏。 | 无 | 早晨首次进入 |
| `enc.streak.01` | streak | Day {streak_days}, still showing up. That counts. | 第 {streak_days} 天,你仍然来了。这很珍贵。 | `{streak_days}` | 连续登录 3+ 天 |
| `enc.streak.02` | streak | Day {streak_days}. A steady rhythm suits you. | 第 {streak_days} 天。稳定的节奏很适合你。 | `{streak_days}` | 连续登录 3+ 天 |
| `enc.streak.03` | streak | {streak_days} days in a row. Quiet effort adds up. | 连续 {streak_days} 天。安静的坚持会累积成力量。 | `{streak_days}` | 连续登录 5+ 天 |
| `enc.streak.04` | streak | Day {streak_days} — your little ritual is growing. | 第 {streak_days} 天——你的小小仪式正在成形。 | `{streak_days}` | 连续登录 5+ 天 |
| `enc.returning.01` | returning | Welcome back. Today's board awaits. | 欢迎回来。今天的牌局在等你。 | 无 | 回流用户 |
| `enc.returning.02` | returning | Back again. We can take it gently today. | 又见到你了。今天也可以慢慢来。 | 无 | 回流用户 |
| `enc.returning.03` | returning | A fresh board, a fresh moment. Welcome back. | 新的一局,新的片刻。欢迎回来。 | 无 | 回流用户 |
| `enc.returning.04` | returning | No pressure. Just pick up where it feels good. | 没有压力,从你觉得舒服的地方继续就好。 | 无 | 回流用户 |
| `enc.slow.01` | slow_pace | Just a few minutes? That's plenty. | 只玩几分钟? 这已经很好了。 | 无 | 昨日时长短 |
| `enc.slow.02` | slow_pace | Small moments still count. | 短短的片刻,也算数。 | 无 | 昨日时长短 |
| `enc.slow.03` | slow_pace | Even one calm board can reset the day. | 只要一局安静的牌,也能让一天缓下来。 | 无 | 昨日时长短 |
| `enc.slow.04` | slow_pace | There is room for a gentle pause today. | 今天也给自己留一点轻柔的停顿。 | 无 | 昨日时长短 |
| `enc.weekend.01` | weekend | Slow weekend. Let's match a few tiles. | 慢一点的周末,来配几张牌吧。 | 无 | 周末 |
| `enc.weekend.02` | weekend | A quiet weekend board is waiting. | 周末的一局安静牌局在等你。 | 无 | 周末 |
| `enc.weekend.03` | weekend | Weekend pace. No rush, no score, just calm. | 周末的节奏,不赶时间,不看分数,只管安静。 | 无 | 周末 |
| `enc.weekend.04` | weekend | Let the weekend stay soft for a little longer. | 让这个周末再柔和一会儿。 | 无 | 周末 |
| `enc.evening.01` | evening | Evening calm. Pick up where you left off. | 夜晚安静下来,从上次停下的地方继续吧。 | 无 | 傍晚/夜晚 |
| `enc.evening.02` | evening | A soft ending for the day. | 给今天一个柔和的收尾。 | 无 | 傍晚/夜晚 |
| `enc.evening.03` | evening | Let the day settle with a quiet board. | 用一局安静的牌,让今天慢慢落下。 | 无 | 傍晚/夜晚 |
| `enc.evening.04` | evening | A few unhurried matches before rest. | 休息前,来几对不慌不忙的牌。 | 无 | 傍晚/夜晚 |
| `enc.default.01` | default | A quiet moment for you. | 留一段安静给自己。 | 无 | 默认 |
| `enc.default.02` | default | Play at your own pace. | 按自己的节奏来玩。 | 无 | 默认 |
| `enc.default.03` | default | One calm board at a time. | 一次只专注一局安静的牌。 | 无 | 默认 |
| `enc.default.04` | default | Settle in. Today's pace can be gentle. | 安定下来。今天也可以慢慢来。 | 无 | 默认 |

---

## 4. 选择规则建议

### 4.1 优先级

建议按以下优先级命中:

1. `first_time`
2. `streak`
3. `weekend`
4. `morning`
5. `evening`
6. `slow_pace`
7. `returning`
8. `default`

### 4.2 加权建议

* 同族内均匀随机即可
* 同一天用固定种子,保证重复打开不跳句
* 连续两天避免同 `TemplateId`

---

## 5. 可直接补到本地化表的 Key 建议

建议后续同步进 [docs/本地化文案表.md](/Users/liudefu/workspace_plaud/Calm_Tile_Match/docs/%E6%9C%AC%E5%9C%B0%E5%8C%96%E6%96%87%E6%A1%88%E8%A1%A8.md):

* `menu.encouragement.first.01` ... `menu.encouragement.first.04`
* `menu.encouragement.morning.01` ... `menu.encouragement.morning.04`
* `menu.encouragement.streak.01` ... `menu.encouragement.streak.04`
* `menu.encouragement.returning.01` ... `menu.encouragement.returning.04`
* `menu.encouragement.slow.01` ... `menu.encouragement.slow.04`
* `menu.encouragement.weekend.01` ... `menu.encouragement.weekend.04`
* `menu.encouragement.evening.01` ... `menu.encouragement.evening.04`
* `menu.encouragement.default.01` ... `menu.encouragement.default.04`

---

## 6. 禁词复核

下列方向禁止出现在任何模板中:

* improve cognitive
* prevent dementia
* brain training
* clinically proven
* fix your memory
* sharpen your mind fast

允许方向:

* calm
* quiet
* gentle
* steady
* take your time
* welcome back
* a few minutes
