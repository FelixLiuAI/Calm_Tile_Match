# LayoutType 标准坐标模板 · v1

13 种 LayoutType 的标准坐标模板，供阶段 1 / B1（27 关蓝图）做关卡设计时直接套用。

## 文件清单

| 文件 | LayoutType | 张数 | 层数 | 难度 | 同构关卡 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Line.json` | Line · 单行 | 8 | 1 | Easy | L0001 |
| `DoubleRow.json` | DoubleRow · 双排 | 16 | 1 | Easy | — |
| `Stairs.json` | Stairs · 台阶 | 10 | 1 | Easy | — |
| `Diamond.json` | Diamond · 菱形 | 18 | 1 | Easy | — |
| `Heart.json` | Heart · 心形 | 32 | 1 | Standard | (L0005) |
| `Pyramid.json` | Pyramid · 金字塔 | 32 | 2 | Standard | — |
| `Cross.json` | Cross · 十字 | 28 | 1 | Standard | — |
| `Lotus.json` | Lotus · 莲花 | 36 | 1 | Standard | L0010 |
| `Star.json` | Star · 星形 | 28 | 1 | Standard | — |
| `Dragon.json` | Dragon · 龙形 | 36 | 1 | Standard | — |
| `Mountain.json` | Mountain · 山形 | 42 | 1 | Standard | — |
| `Forest.json` | Forest · 林地 | 40 | 1 | Standard | (L0014 Demo) |
| `Garden.json` | Garden · 庭院（多层） | 60 | 3 | Mindful | L0030 |

> 与架构纲要 §4.4.1 LayoutType 枚举对齐。`CustomFlat` / `CustomLayered` 不在此列（它们是占位类，不是具体形状）。

## 可视化预览

双击 `../preview.html` 在浏览器打开，可看到全部 13 种 LayoutType + 3 个示例关卡（L0001/L0010/L0030）的 SVG 俯视图，支持 Light/Dark 主题切换、坐标显示开关、多层阴影开关。

## 文件格式

每个 JSON 是一个纯坐标模板（**不包含 tile.type 字段**，type 由具体关卡填）。字段说明：

```jsonc
{
  "layoutType": "Lotus",              // 与架构纲要 LayoutType 枚举对应
  "displayName": "Lotus · 莲花",
  "description": "莲花型布局…",
  "tileCount": 36,                    // 必须偶数
  "layers": 1,
  "boundingBox": { "minX":0, "maxX":7, "minY":0, "maxY":5, "maxZ":0 },
  "suggestedDifficulty": "Standard",  // 仅推荐值，可被具体关卡覆盖
  "suggestedAdaptiveBand": "R2",      // R1/R2/R3 见架构 §4.4.2
  "suggestedSecondsRange": [200, 320],
  "tiles": [
    { "x": 2, "y": 0, "z": 0 },
    // ... 仅 x/y/z，不填 type
  ],
  "exampleLevels": ["L0010"],         // 已有同构正式关卡的 ID
  "notes": "对称型 lotus…"            // 设计师提示，不进运行时包
}
```

## 使用方式（B1 关卡蓝图开发流程）

1. **选模板**：从上表挑一个匹配的 LayoutType
2. **复制坐标**：把 `tiles` 数组复制到新建的 `L00XX.json` 中
3. **填 tile.type**：给每个 tile 配麻将牌类型（bamboo_N / dot_N / character_N / wind_X / dragon_X / season_X / flower_X / 主题特殊牌）。**每种 type 必须出现偶数次**
4. **填元信息**：`id`/`nameKey`/`displayName`/`difficulty`/`adaptiveBand`/`recommendedSeconds`/`targetMoves` 等（参考 `../level_template.json` 完整 schema）
5. **可视化检查**：把数据贴进 `preview.html` 的 `EXAMPLES` 数组临时增加一项，刷新看渲染效果
6. **求解器验证**：阶段 1 Unity 端有编辑器工具后跑求解器（详见架构 §4.4.4）

## 升级路径

- **Easy → Standard**：tile 数从 8-20 → 28-40
- **Standard → Mindful**：在中心区域加 z=1 / z=2 层（参考 Pyramid → Garden）
- **横屏适配**：Dragon 在 16 列横向，竖屏紧张时需缩小 tile 尺寸或改 12 列 3 行版

## 设计建议（避坑）

- ❌ 不要在多层布局中让某个 z>0 的 tile 没有可释放路径（验关时求解器会暴毙）
- ❌ 不要在 Mindful 关卡用 SimpleBacktracking 求解器（求解空间过大）
- ❌ 不要让 tileCount 为奇数（连连看死规则）
- ✅ Easy 关卡保持单层；Standard 偶尔引入 1-2 层；Mindful 才大量用 z=2/z=3
- ✅ tile 数与时长比例建议保持在 1 张 ≈ 6-10 秒推荐时长
- ✅ 同形状不同关卡可通过 tile.type 配对策略制造难度差异（例如同样 Lotus 36 张，全 bamboo 系 vs 跨大类混搭，难度天差地别）
