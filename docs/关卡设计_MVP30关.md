> **适用范围（2026-12-03）**：本文保留早期设计参考，其中海外人群、Unity/C#、Firebase、Google Play、14/30 关规模与平台数值不是当前微信首发要求。当前方向与规则以 [产品规划](项目规划_v2.md)、[架构纲要](架构纲要.md) 和 [项目状态](../PROJECT_STATUS.md) 为准；采用具体视觉或交互规格前核对当前实现，不把历史检查结果当作微信真机验收。

# Calm Tile Match · 关卡设计 MVP30关

**最后更新**: 2026-05-28  
**用途**: 定义阶段 1 MVP 的 30 关手工关卡蓝图,让后续 Unity `LevelData`、求解器验证和 AI 难度推荐都能按统一表落地。  
**适用阶段**: 阶段 1

---

## 1. 设计目标

阶段 1 的 30 关需要同时满足 4 个目标:

1. 让首次用户在前 10 关建立安全感
2. 让 11-20 关开始出现“需要想一下”的轻挑战
3. 让 21-30 关进入 Calm Tile Match 的标准节奏
4. 为 `Adaptive Difficulty` 提供足够平滑的候选池

---

## 2. 难度与分档规则

### 2.1 三档难度

* `Easy`: 新手引导档,牌数更少,外露牌更多,首解路径更短
* `Standard`: 主体体验档,需要观察与规划,但不制造强挫败
* `Mindful`: 慢节奏思考档,布局更宽、更深或更分散

### 2.2 SweetSpotScore 推荐映射

与 [docs/架构纲要.md](/Users/liudefu/workspace_plaud/Calm_Tile_Match/docs/%E6%9E%B6%E6%9E%84%E7%BA%B2%E8%A6%81.md) §7.3 保持一致:

* `0.00 - 0.45` → 优先推荐 `Easy`
* `0.46 - 0.75` → 优先推荐 `Standard`
* `0.76 - 1.00` → 优先推荐 `Mindful`

### 2.3 AI 自适应权重档

为了让推荐器更平滑,每关额外给一个 `adaptive_weight_band`:

* `R1 Gentle`: 推荐给数据不足、失败偏多、回流用户
* `R2 Steady`: 常规主流池
* `R3 Stretch`: 稍高一档,只在状态稳定时给

---

## 3. 关卡字段定义

本表中的列含义如下:

* `LevelId`: 全局唯一字符串,格式 `L0001-L0030`
* `Name`: 英文工作名,后续进入 Localization
* `ShapeWord`: 形状词,用于设计沟通与布局分类
* `TileCount`: 牌数量
* `Layers`: 层数,`1` 表示纯平面
* `Difficulty`: `Easy / Standard / Mindful`
* `PathLen`: 估算主解路径长度,不是精确求解步数
* `SweetSpot`: 该关理想承接的舒适区区间
* `AdaptiveBand`: `R1 / R2 / R3`
* `Notes`: 关卡意图,说明它在曲线中的作用

---

## 4. MVP30 关蓝图总表

| LevelId | Name | ShapeWord | TileCount | Layers | Difficulty | PathLen | SweetSpot | AdaptiveBand | Notes |
| :--- | :--- | :--- | ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| L0001 | Quiet Start | line | 8 | 1 | Easy | 4-5 | 0.00-0.35 | R1 | 首关,几乎不可能卡住 |
| L0002 | Two Paths | double-row | 12 | 1 | Easy | 6-8 | 0.00-0.35 | R1 | 引入左右选择,仍然安全 |
| L0003 | Gentle Stairs | stairs | 12 | 1 | Easy | 6-8 | 0.05-0.40 | R1 | 学会看“被压住/外露”关系 |
| L0004 | Morning Diamond | diamond | 16 | 1 | Easy | 8-10 | 0.10-0.45 | R1 | 第一关真正像“布局”而不只是排线 |
| L0005 | Tender Heart | heart | 22 | 1 | Easy | 10-12 | 0.10-0.45 | R1 | 以情绪价值承接前四关 |
| L0006 | Stone Pyramid | pyramid | 20 | 2 | Standard | 10-14 | 0.35-0.60 | R2 | 第一次引入明确层数 |
| L0007 | Crossroads | plus | 24 | 1 | Standard | 12-16 | 0.35-0.60 | R2 | 训练十字扩张式观察 |
| L0008 | Butterfly Wings | wings | 28 | 1 | Standard | 14-18 | 0.40-0.65 | R2 | 左右镜像,适合建立节奏感 |
| L0009 | Compass | compass | 32 | 1 | Standard | 16-20 | 0.40-0.65 | R2 | 引入更多端点判断 |
| L0010 | Lotus Bloom | lotus | 36 | 1 | Standard | 18-22 | 0.45-0.70 | R2 | 第一个完整“花形”目标关 |
| L0011 | Evening Star | star | 34 | 2 | Mindful | 18-22 | 0.65-0.82 | R3 | 第一次进入 Mindful 池 |
| L0012 | Cloud Dragon | dragon | 40 | 2 | Mindful | 20-24 | 0.65-0.85 | R3 | 横向拉长,阅读成本提高 |
| L0013 | Far Mountain | mountain | 54 | 2 | Mindful | 26-32 | 0.70-0.90 | R3 | 第一座大关,做阶段 1 中盘门槛 |
| L0014 | Bamboo Forest | forest | 58 | 2 | Mindful | 28-34 | 0.72-0.92 | R3 | Demo 终关,保留为阶段 1 前半段峰值 |
| L0015 | Open Gate | gate | 24 | 1 | Easy | 12-14 | 0.15-0.45 | R1 | 作为 L0014 后的回落缓冲关 |
| L0016 | River Bend | river | 28 | 1 | Standard | 14-18 | 0.35-0.60 | R2 | S 型流线,鼓励从边缘开解 |
| L0017 | Lantern Row | lantern | 30 | 1 | Standard | 16-20 | 0.40-0.65 | R2 | 均匀条带,适合作为 AI 稳态推荐 |
| L0018 | Tea Terrace | terrace | 32 | 2 | Standard | 16-20 | 0.42-0.68 | R2 | 台阶感 + 低层压牌 |
| L0019 | Crescent Bay | crescent | 34 | 1 | Standard | 18-22 | 0.45-0.70 | R2 | 弧线布局,视觉更柔和 |
| L0020 | Willow Bridge | bridge | 38 | 2 | Standard | 20-24 | 0.48-0.72 | R2 | 第一关强调中段断桥式解法 |
| L0021 | Twin Peaks | peaks | 40 | 2 | Mindful | 20-25 | 0.68-0.85 | R3 | 双峰结构,容易让人回看整局 |
| L0022 | Woven Mat | weave | 42 | 2 | Mindful | 22-26 | 0.68-0.86 | R3 | 交织路线,考验保留可解面 |
| L0023 | Round Courtyard | ring | 44 | 2 | Mindful | 22-28 | 0.70-0.88 | R3 | 环状包围,中空区域提供节奏变化 |
| L0024 | Pine Window | frame | 46 | 2 | Mindful | 24-28 | 0.70-0.88 | R3 | 先拆框再进中心,步骤感强 |
| L0025 | Quiet Harbor | harbor | 48 | 2 | Mindful | 24-30 | 0.72-0.90 | R3 | 左右不完全对称,防止机械消除 |
| L0026 | Sunlit Arch | arch | 50 | 2 | Mindful | 26-30 | 0.72-0.90 | R3 | 引入拱门外轮廓,便于截图展示 |
| L0027 | Garden Maze | maze | 52 | 2 | Mindful | 28-32 | 0.74-0.92 | R3 | 本阶段最强“路径感”关卡 |
| L0028 | Snow Pavilion | pavilion | 54 | 3 | Mindful | 30-34 | 0.76-0.94 | R3 | 首个 3 层关,但外露面保守 |
| L0029 | Horizon Steps | horizon | 56 | 3 | Mindful | 32-36 | 0.78-0.95 | R3 | 为最终关做热身,重在耐心 |
| L0030 | Moon Garden | garden | 60 | 3 | Mindful | 34-40 | 0.80-0.98 | R3 | 阶段 1 终关,需要“慢慢解也没关系”的完成感 |

---

## 5. 分段曲线说明

### 5.1 L0001-L0010: 建立信任

目标:

* 让用户相信“我能玩得懂”
* 减少前 10 分钟的退出率
* 给字号放大、深色模式、提示功能留下安全体验

规则:

* 以 `1` 层和平面布局为主
* 尽量保证开局外露对 >= `3`
* 尽量避免必须依赖提示才看见的深藏对

### 5.2 L0011-L0020: 稳定进入主体验

目标:

* 让用户开始需要规划,但不被惩罚
* 给 `Adaptive Difficulty` 提供更像样的 `Standard` 候选池

规则:

* 开始加入 `2` 层
* 允许局部短暂“只有 1-2 个好选择”
* 需要有至少 `3` 关适合日常推荐,不太尖锐

### 5.3 L0021-L0030: Calm Tile Match 的签名节奏

目标:

* 形成“慢下来也很好”的品牌体验
* 不靠计时或步数制造压力,而靠布局深度制造专注

规则:

* 以 `Mindful` 为主
* `L0028-L0030` 才引入 `3` 层
* 终关 `L0030` 必须可解且视觉上值得记住

---

## 6. 与 Demo14 关的映射

当前 `design/prototypes/Demo.html` 已有 `L0001-L0014`,它们直接视为 MVP30 的前 14 关基础样本:

* `L0001-L0005`: Easy 池
* `L0006-L0010`: Standard 池
* `L0011-L0014`: Mindful 池

后续 `L0015-L0030` 允许先以文档蓝图存在,阶段 1 创建 Unity 工程后再按本表补齐 `LevelData` 与求解器验证。

---

## 7. 实装约束

* 每关必须通过求解器验证 `100%` 可解
* `LevelId` 永不复用,即使废弃关卡也不改历史 ID
* `Name` 进入本地化前先保留英文工作名
* `TileCount` 与 `Layers` 是难度设计输入,不是纯展示字段
* `Difficulty` 用于选关筛选、AI 推荐池与埋点维度
* `AdaptiveBand` 仅用于推荐器加权,用户面不展示

---

## 8. 后续紧接事项

本文件完成后,建议按这个顺序继续:

1. 在 `docs/架构纲要.md` §4.4 补 `LevelData` / `LayoutType` schema
2. 新建 `design/levels/level_template.json`
3. 至少补 `L0001`、`L0010`、`L0030` 三个 JSON 示例
4. 把 `L0001-L0014` 从 Demo 数据映射成正式关卡资产
