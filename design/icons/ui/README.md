# UI 功能图标集 · v1

阶段 1 Unity UI 立即需要的 12 个核心矢量图标。

## 清单

| 名称 | 用途 | 出现位置 |
| :--- | :--- | :--- |
| `hint.svg` | 提示 | 游戏页底部工具栏 |
| `undo.svg` | 撤销 | 游戏页底部工具栏 |
| `shuffle.svg` | 重排 | 游戏页底部工具栏 |
| `pause.svg` | 暂停 | 游戏页右上角 |
| `play.svg` | 继续/开始 | 暂停面板、主菜单 |
| `settings.svg` | 设置 | 主菜单、暂停面板 |
| `sound-on.svg` | 声音开 | 设置页、快捷栏 |
| `sound-off.svg` | 声音关 | 设置页、快捷栏 |
| `theme.svg` | 主题切换 | 设置页 |
| `back.svg` | 返回 | 各子页面左上角 |
| `close.svg` | 关闭 | Modal、Hint 气泡 |
| `stats.svg` | Mind Stats 入口 | 主菜单 |

## 设计规格

- **画板**：24×24 viewBox（可任意缩放）
- **stroke-width**：1.5（圆角线性，呼应禅意松弛感）
- **stroke-linecap/linejoin**：round
- **颜色**：`stroke="currentColor"`，由消费方决定颜色
- **fill**：除少数语义需要外，全部 `none`

## 预览

双击 `index.html` 在浏览器打开，可看到全部 12 个图标在 Light/Dark 双主题下的效果，以及 5 种状态色（jade / amber / rust / sage / disabled）。

## Unity 集成

1. 确保已安装 UPM 包 `com.unity.vectorgraphics`（Unity 6 内置）
2. SVG 文件放到 `Assets/_Project/Art/UI/Icons/`
3. Inspector 中 Generated Asset Type 选 `Vector Sprite`
4. UI 中用 `Image` 组件，`Color` 字段绑定 token：
   - 主要操作 → `Tokens.Color.Icon.Primary`（Light: #2E3A2C / Dark: #E8E4D8）
   - 推荐/强调 → `Tokens.Color.Icon.Accent`（amber #D9B98E）
   - 警示 → `Tokens.Color.Icon.Warning`（rust #C77B5B）
   - 禁用 → `Tokens.Color.Icon.Disabled`（grey #9CA59B + opacity 0.6）

## 触控目标

虽然图标本身 24×24，**触控热区必须外包 ≥48×48 dp**（WCAG 2.5.5）。Unity 中可用透明 Button 包裹 Image 实现。

## 后续可扩展（按需添加）

| 名称 | 何时加 |
| :--- | :--- |
| `redo.svg` | 如果加重做功能 |
| `info.svg` | 帮助/关于入口 |
| `star.svg` | 成就/收藏 |
| `heart.svg` | 喜欢/收藏 |
| `share.svg` | Weekly Garden 分享卡 |
| `download.svg` | 分享卡下载 |
| `check.svg` | 设置项勾选 |
| `arrow-right.svg` | 列表项 disclosure |
| `calendar.svg` | 每日挑战 |
| `trophy.svg` | 成就/排行榜 |

## 设计原则（不要破坏）

- ❌ 不在图标内硬编码颜色
- ❌ 不把 stroke-width 改到 < 1.5（失去松弛感）
- ❌ 不给图标加阴影、渐变、立体效果
- ❌ 不在 24×24 之外再开尺寸（保持单一画板）
- ✅ 颜色完全交给消费方
- ✅ 圆角线性，与品牌图标 `icon_v3_forest_jade` 风格一致
- ✅ 单文件单图标，便于按需引用
