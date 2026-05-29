# UI 对标 HTML Demo · 视觉差距闭合清单

**最后更新**: 2026-05-29
**用途**: Unity 首个 Android demo APK 已落地,**但视觉与 `design/prototypes/Demo.html` 差距很大,用户一眼就觉得糙**。本文件给下一个 AI/模型一份"逐项对照、按显眼度排序"的修复清单,让 Unity 端在 1-2 天内追上 HTML demo 观感。

---

## 0. 接手前 5 分钟必看

### 0.1 跑两边对照
```bash
# 1. HTML demo(目标):双击下面文件,iPhone 风格手机外框打开
open design/prototypes/Demo.html
# 把它当"参考 PSD",边玩边看排版/颜色/动效

# 2. Unity APK(现状):装到手机或模拟器跑
adb install -r build/calm-tile-match-debug.apk
adb shell am force-stop com.felixliu.calmtilematch
adb shell monkey -p com.felixliu.calmtilematch -c android.intent.category.LAUNCHER 1

# 拉手机当前屏到本地看(可省去频繁拍照)
adb exec-out screencap -p > /tmp/now.png && open /tmp/now.png
```

### 0.2 当前 Unity 工程关键文件
| 用途 | 路径 |
|---|---|
| 02_Game scene(主战场) | `Assets/_Project/Scenes/02_Game.unity` |
| 01_Menu scene | `Assets/_Project/Scenes/01_Menu.unity` |
| 03_Stats scene | `Assets/_Project/Scenes/03_Stats.unity` |
| 关卡渲染 / tile 创建 | `Assets/_Project/Scripts/UI/GameSceneController.cs` |
| 主菜单逻辑 | `Assets/_Project/Scripts/UI/MenuSceneController.cs` |
| Tile 组件 | `Assets/_Project/Scripts/UI/TileButtonView.cs` |
| 30 关 JSON | `Assets/_Project/Resources/Levels/L00*.json` |
| 关卡生成器 | `tools/gen_levels.py` |
| 自检脚本 | `Assets/_Project/Editor/BatchValidate.cs` |
| 构建脚本 | `Assets/_Project/Editor/BuildAndroid.cs` |
| 设计 Token 索引 | `docs/设计Token索引.md`(色板 + 间距 + 阴影 + 时长 + 缓动) |
| UI 详细规格 | `docs/UI规格.md`(8 屏组件级规格) |
| 动效规格 | `docs/动效规格.md`(DOTween 时长 + 缓动 + 距离 token) |

### 0.3 已知坑(踩过的)
1. **Unity Editor 必须关闭**才能跑 `Unity -batchmode`(project lock 互斥)
2. **TMP 在 Unity 6 ugui 包对 SMP 字符(U+10000+)有 bug**:`TMP_FontAssetUtilities.GetCodePoint(uint[])` 内部 (char)cast 截断 16-bit,直接拿真麻将字符 🀇🀐🀙 渲染会全部 missing。**走 sprite atlas 路线,见 P1-C**
3. **Mono backend 不支持 Android ARM64**:必须 IL2CPP(已配)
4. **Scene YAML 直接编辑可行**,但改 m_OnClick 时一定要用 `m_TargetGraphic` 作 unique anchor;参考 v28 commit `0debcda` 的接线模式

### 0.4 三件常用命令(跑前确认 Unity 已关)
```bash
# 自检(改 scene/code/level json 后跑)
/Applications/Unity/Hub/Editor/6000.4.8f1/Unity.app/Contents/MacOS/Unity \
  -batchmode -nographics -projectPath . \
  -executeMethod FelixLiu.CalmTileMatch.Editor.BatchValidate.Run \
  -logFile /tmp/validate.log -quit

# 出 APK
/Applications/Unity/Hub/Editor/6000.4.8f1/Unity.app/Contents/MacOS/Unity \
  -batchmode -nographics -projectPath . \
  -executeMethod FelixLiu.CalmTileMatch.Editor.BuildAndroid.Run \
  -logFile /tmp/build.log -quit

# 装机 + 启动 + 截图
adb install -r build/calm-tile-match-debug.apk && \
adb shell am force-stop com.felixliu.calmtilematch && \
adb shell monkey -p com.felixliu.calmtilematch -c android.intent.category.LAUNCHER 1 && \
sleep 5 && adb exec-out screencap -p > /tmp/now.png && open /tmp/now.png
```

---

## 1. 现状对照(2026-05-29 实测截图描述)

### 1.1 主菜单 (01_Menu)
| 维度 | HTML Demo | Unity 现状 |
|---|---|---|
| 背景 | 暖色禅意渐变 + 微纹理 | 单色 #ECE9DD 平面 |
| Logo / 标题 | "Calm Tile Match" 大标题 + 副标题 + 装饰 | 同左 + "P0 shell"调试文案 + "MVP skeleton" 字幕 |
| 主按钮 | 1 个大 Start 圆角胶囊,深绿 | 2 个矩形按钮 Start/Mind Stats |
| 次按钮 | 抽屉式更多入口 | 无 |
| 整体感觉 | 像产品 | 像示例工程 |

### 1.2 游戏页 (02_Game)
| 维度 | HTML Demo | Unity 现状 |
|---|---|---|
| 顶部留白 | 紧贴状态栏,顶 bar 56dp | **顶部~50% 屏空白,棋盘挤到下半** |
| 棋盘 | 居中,牌 ≈74×96dp,圆角 8dp,有阴影 | 居中但棋盘 700×500,牌 ≈80×100,无圆角无阴影 |
| 牌内容 | 真麻将字符 🀇🀐🀙(花色色 + 数字色) | ASCII "1m/5s/3p"(只有色,无图) |
| 选中态 | 金边 ≥3dp + 微缩放 1.05 + 阴影加深 | 仅背景色变金 |
| 配对消除 | 闪光 + fade out 200ms | 直接 setActive(false),硬切 |
| 通关 | "All clear" 大字 + 庆祝粒子 + 进度推进 | 状态栏文字 + 1.8s 后 hard reload scene |
| 底部 | 4 个 icon-only 圆按钮(hint/undo/shuffle/pause)| 3 个文字按钮 Menu/Restart/Stats |

### 1.3 Mind Stats (03_Stats)
| 维度 | HTML Demo | Unity 现状 |
|---|---|---|
| 内容 | 健康感卡片 + 7 日趋势图 + Weekly Garden 入口 | 空白,只一个 "Stats" 标题 + 返回按钮 |

---

## 2. 修复清单(按"亲友看一眼的违和感"降序)

> 状态约定:⬜ 未做 / 🚧 在做 / ✅ 已做
> 优先级:🔴 必修(亲友会立刻指出) / 🟡 应修(对体验影响明显) / 🟢 锦上添花
> 接手提示:每条都包含"在哪改 / 改什么 / 验证方法"

### 2.1 02_Game 页面布局 🔴

| # | 状态 | 优先 | 项 | 在哪改 | 改什么 | 验证 | 估 |
|---|---|---|---|---|---|---|---|
| L1 | ⬜ | 🔴 | 棋盘顶部一大块空白 | `02_Game.unity` 找 `02_Game_Backdrop`、`02_Game_Canvas`、`BoardRoot`、`TopBar` 的 RectTransform | BoardRoot 改 stretch anchor (0.05, 0.18)-(0.95, 0.78),offsetMin=(0,0) offsetMax=(0,0);TopBar 收到顶 (0, 0.78)-(1, 0.92);底部按钮组贴底 (0, 0)-(1, 0.10) | 截图棋盘应居中占屏 60% | 30 min |
| L2 | ⬜ | 🔴 | 牌偏小、间距太宽 | `GameSceneController.cs` RenderBoard 内 `cellWidth` / `cellHeight` 计算 | 取消 94 / 112 上限 cap(`Mathf.Min(94f, ...)`),让 cell 全靠 boardRoot 实际宽高自动算;另把 `sizeDelta = cellWidth-10` 改 `cellWidth-6`(缩小 gutter) | 牌应铺满 BoardRoot 80%+ | 15 min |
| L3 | ⬜ | 🔴 | 牌无圆角无阴影,纸片感 | `GameSceneController.cs` CreateTileView | Image 改用 9-sliced sprite(`Resources/Sprites/tile_round_4.png` — 需新建)+ 加 `Shadow` 或 `Outline` 组件给阴影;参考 `docs/设计Token索引.md` §4.9 shadow.sm | tile 看起来像麻将牌不是色块 | 45 min(含切个圆角白底 sprite) |
| L4 | ⬜ | 🔴 | 状态栏 + 关卡进度太挤 | 02_Game.unity `LevelTitle` + `Status` 的字号 + 间距 | 标题 30sp,状态文 16sp,行高 1.4;参考 docs/UI规格.md §3.4 | 标题清晰,与按钮组有视觉层级 | 15 min |
| L5 | ⬜ | 🟡 | 底部 3 文字按钮 vs Demo 4 icon 按钮 | 02_Game.unity 替换 3 个 Button label 为 Image,sprite 引用 `design/icons/ui/{menu,restart,stats,hint,shuffle}.svg`(需 import 为 Sprite)| 4 个 icon-only 按钮 + 加 hint/shuffle | 与 Demo 底栏视觉对得上 | 1h |

### 2.2 牌的视觉(从字母 → 真麻将)🔴

| # | 状态 | 优先 | 项 | 在哪改 | 改什么 | 验证 | 估 |
|---|---|---|---|---|---|---|---|
| T1 | ⬜ | 🔴 | 真麻将牌图(P1-C 大块) | 2 步走:**(a) 出 34 张麻将面 PNG ; (b) TMP Sprite Asset 接入** | (a) 跑图像 AI(Midjourney / SD)按 `docs/视觉设计生成指南.md` §4.5 prompt 出 34 张 256×256 透明背景 PNG;或先用 emoji 字符在 macOS Apple Color Emoji 字体下截图代替;(b) Window → TextMeshPro → Sprite Importer 导入图集 → tile.text 用 `<sprite name=1m>` 索引 | tile 显示真麻将面 | 4-8h |
| T2 | ⬜ | 🟡 | 选中态金边 + 缩放弹 | `TileButtonView.cs` SetSelected | 加 `RectTransform.DOScale(1.06f, 0.12f)` + Image 加 Outline 组件,颜色 #D7B154(amber);参考 docs/动效规格 + Token §4.11 outline.selected | 选中视觉跳出 | 20 min |
| T3 | ⬜ | 🟡 | 匹配消除动画 | `GameSceneController.OnTilePressed` 配对成功分支 | `tile.SetMatched()` 内做 `CanvasGroup.alpha 1→0 200ms` + scale 1.0→1.2→0 + 然后 SetActive false | 消除有"消失"过程 | 30 min |
| T4 | ⬜ | 🟢 | 鼠标 hover 微高亮(桌面端) | TileButtonView 加 IPointerEnter/Exit handler | 桌面/web 端用,移动端可跳过 | 15 min |

### 2.3 多层关游戏性 🔴

| # | 状态 | 优先 | 项 | 在哪改 | 改什么 | 验证 | 估 |
|---|---|---|---|---|---|---|---|
| G1 | ⬜ | 🔴 | 多层关所有 tile 都可点,失去 "被压住要先清上层" 的麻将精髓 | `GameSceneController.cs` 加 `RecomputeFreeTiles()` | 遍历 tiles,如有上层 (x, y, z+1) 或两侧 (x-1, y, z) + (x+1, y, z) 同 z 邻居,标 blocked;blocked tile 设 alpha 0.55(Light) / 0.65(Dark)和 Button.interactable=false;参考 `docs/UI规格.md` §2.7.1 + `design/prototypes/Demo.html` 的 isFree() 算法 | L0010+ 关有"先消上层"感 | 1.5h |
| G2 | ⬜ | 🟡 | 棋盘可能死局无提示 | 新增 `Services/DeadlockChecker.cs` | 扫当前 free tiles,若无任意 2 张 type 相同则触发 "需要重排" UI;Shuffle 按钮配 G1 的 L5 一起做 | L0030 也能玩完 | 1.5h |

### 2.4 主菜单 🟡

| # | 状态 | 优先 | 项 | 在哪改 | 改什么 | 验证 | 估 |
|---|---|---|---|---|---|---|---|
| M1 | ⬜ | 🟡 | 调试文案太显眼 | `01_Menu.unity` 找 "P0 shell already boots..." 与 "MVP skeleton ready" Text | 删除或改成空文案 | 不出现调试痕迹 | 5 min |
| M2 | ⬜ | 🟡 | 没有 "Continue Level X" 上下文 | `MenuSceneController.cs` 加 `Awake` 读 LevelProgress.GetCurrent + Update LevelTitle text | Start 按钮上方写 "Continue Quiet Start (5/30)" | 用户知道点了去哪 | 20 min |
| M3 | ⬜ | 🟡 | 背景纯色,缺禅意 | 01_Menu.unity Backdrop 加 Image 引用 `Assets/_Project/Art/Background/menu_bg.png`(需新建)| 跑图像 AI 出 1080×2400 暖色禅意背景图,放进 Art/Background | 主菜单像产品不像 demo | 30 min(含跑图) |
| M4 | ⬜ | 🟢 | 主按钮做胶囊 | MenuSceneController 的 Button Image | 用 9-sliced 胶囊 sprite + 阴影 | 与 Demo 一致 | 15 min |

### 2.5 通关与过渡 🟡

| # | 状态 | 优先 | 项 | 在哪改 | 改什么 | 验证 | 估 |
|---|---|---|---|---|---|---|---|
| F1 | ⬜ | 🟡 | 通关后直接 hard reload 无视觉反馈 | `GameSceneController.AdvanceAfter` | 1.8s 中:CanvasGroup.DOFade(0, 0.6f) + 同步底部进度条;再 LoadScene | 通关感更"庆祝" | 45 min |
| F2 | ⬜ | 🟢 | 通关时无鼓励文案 | 通关后弹 toast/banner | 从 `docs/AI玩法_鼓励文案库.md` 8 模板族里随机抽 1 条 | 玩家觉得被看到 | 1h |

### 2.6 Stats / Weekly Garden 🟢

| # | 状态 | 优先 | 项 | 在哪改 | 改什么 | 验证 | 估 |
|---|---|---|---|---|---|---|---|
| S1 | ⬜ | 🟡 | Stats 页空白 | 03_Stats.unity + 新增 `Services/MindStatsAggregator.cs` | 从 PlayerPrefs 读 "通关数 / 连续登录 / 总分钟" 等;在 StatsSceneController.Start 注入 TextMeshProUGUI | 看到真数据 | 1.5h |
| S2 | ⬜ | 🟢 | Weekly Garden 没接 | 同 S1 路径 + 加 weeklyGardenCard prefab | 参考 design/prototypes/Demo.html 的 Weekly Garden 实现 | 周日有周报 | 半天 |

### 2.7 全局体验 🟢

| # | 状态 | 优先 | 项 | 在哪改 | 改什么 | 估 |
|---|---|---|---|---|---|---|
| X1 | ⬜ | 🟢 | 无音效 | 新增 AudioSource + 跑 ElevenLabs / Suno 出 4-6 个 ogg | 点击/匹配/通关/失败 | 半天 |
| X2 | ⬜ | 🟢 | 无主题切换 | ThemeManager + Token,先做 Default/Dark | 用户夜晚舒服 | 半天 |
| X3 | ⬜ | 🟢 | 无 Onboarding | docs/Onboarding设计.md 已写好规格,实装即可 | 首次用户引导 | 1 天 |

---

## 3. 建议接手顺序(1.5 天闭差距)

**Day 1 上午 — 布局拉直(~3h)**:L1 + L2 + L3 + L4 + M1。改完棋盘居中、牌大圆角阴影、调试文案清掉。**最显著的视觉提升,亲友能直观感到"产品感"**。

**Day 1 下午 — 麻将牌图(~4h)**:T1。**这一项最难但最关键**,做完整个 demo 从"程序员玩具"升级为"麻将游戏"。如果嫌图像 AI 出图太慢,先用 macOS Apple Color Emoji 字符截图占位(34 张 256×256 PNG,2 小时能截完)。

**Day 2 上午 — 游戏性(~3h)**:G1 + T2 + T3。多层关 free-tile 灰显是 L0010+ 关有意思的核心;选中和消除动效让点击有反馈。

**Day 2 下午 — 主菜单 + 通关(~3h)**:M2 + M3 + F1。让进出游戏有"故事"。

剩余的 S/X 系列(Stats、音效、主题、Onboarding)是阶段 2 Closed Testing 前的工作,**这个 demo 阶段可以不做**。

---

## 4. 给下一个模型的 3 个工作原则

1. **每个改动都先 BatchValidate 后再 BuildAndroid + adb install**;增量构建 30 秒,机器代价小,但避免破坏既有 41 个 check
2. **改 02_Game.unity scene YAML 时,改前用 `git diff` 看你只动了你想动的字段**;YAML 是 Unity 序列化文本,误改 fileID/anchor 会让 Unity 静默改物体位置
3. **不要再尝试 TMP + 真麻将 SMP 字符**(GetCodePoint(uint[]) bug);走 sprite atlas 路线即可

---

## 5. 提交规范(承接当前仓库)

* 中文 commit,前缀 `feat:` / `fix:` / `docs:` / `chore:`;参考 `git log --oneline -20` 已有风格
* 每完成 1-2 个表格条目就提交 + push 一次,不要攒大包
* 在 PROJECT_STATUS.md §3 加 v29 / v30 changelog 同步状态;**本文件 §2 表格里的 ⬜ → ✅ 也要同步打钩**
* 仓库走 `github-personal` SSH 别名,git remote 已配好,直接 `git push origin main` 即可

---

**本清单结束**。`PROJECT_STATUS.md` §1 / §3 v28 / §5.6 是其他视角的补充阅读。
