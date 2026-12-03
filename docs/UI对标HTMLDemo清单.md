> **适用范围（2026-12-03）**：本文保留早期设计参考，其中海外人群、Unity/C#、Firebase、Google Play、14/30 关规模与平台数值不是当前微信首发要求。当前方向与规则以 [产品规划](项目规划_v2.md)、[架构纲要](架构纲要.md) 和 [项目状态](../PROJECT_STATUS.md) 为准；采用具体视觉或交互规格前核对当前实现，不把历史检查结果当作微信真机验收。

# UI 闭差距清单 · 核心目标:**让它看着像麻将**

**最后更新**: 2026-05-29
**用途**: Unity 首个 Android demo APK 已能装能玩,但**牌渲染成了 ASCII 字母 "1m / 5s / 3p",完全没有麻将感**。这是当前用户体感最 low 的点,**所有 UI 工作的 P0 就是把它做成视觉上的麻将牌**。

---

## 0. 第一优先级:**牌必须看起来像麻将**(P0 唯一)

### 现状对比
| 维度 | HTML Demo(参考) | Unity 现状 | 用户感觉 |
|---|---|---|---|
| 牌内容 | 🀇 🀐 🀙 真麻将字符 + 色 | "1m" "5s" "3p" 字母 + 色 | "这是个程序员 demo,不是麻将游戏" |

### 为什么不能直接用 Unicode 麻将字符?(已踩坑)
- 麻将字符 U+1F000-U+1F021 在 **SMP(Supplementary Plane)**
- Unity 6 自带 TMP(`com.unity.ugui` package)的 `TMP_FontAssetUtilities.GetCodePoint(uint[])` 内部 `(char)cast` **把 32-bit codepoint 截断到 16-bit**:0x1F000 被当 0xF000 lookup → 永远 missing
- string 重载理论上正确,但 cmap 兼容性也撞墙,34 个字符全报 missing
- **结论:不要再尝试用 Unicode 麻将字符直接渲染**,除非 fork TMP 修 bug

### 两条可行路径

#### 路径 A:CJK BMP 中文字符(快,1.5h,推荐)
用麻将的中文文字表示,纯 BMP 字符,任何 CJK 字体都能渲染:

| 牌 | 文字标签 | Unicode |
|---|---|---|
| 万子 1-9 | 一萬 / 二萬 / ... / 九萬 | U+4E00 / U+4E8C / ... |
| 条子 1-9 | 一條 / 二條 / ... / 九條 | U+689D 等 |
| 筒子 1-9 | 一筒 / 二筒 / ... / 九筒 | U+7B52 |
| 东南西北 | 東 / 南 / 西 / 北 | U+6771 / U+5357 / U+897F / U+5317 |
| 中發白 | 中 / 發 / 白 | U+4E2D / U+767C / U+767D |

**总共需要 19 个 BMP CJK 字符**:`一二三四五六七八九萬條筒東南西北中發白`(0-9 数字可选,如果不用纯中文写"一"到"九")

**实施步骤**:
1. 下载 Noto Sans SC Regular(免费 OFL):
   ```bash
   curl -fsSL -o Assets/_Project/Resources/Fonts/NotoSansSC-Regular.otf \
     "https://github.com/notofonts/noto-cjk/raw/main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf"
   ```
   全字符版 ~16MB。可用 `pyftsubset --text="一二三四五六七八九萬條筒東南西北中發白0123456789"` 切到 <50KB
2. 用 BatchValidate.cs 模式写个 `GenerateCjkFontAsset.cs`(类似已有的 GenerateMahjongFontAsset.cs)生成静态 TMP Font Asset,把 19 个 BMP 字符 baked into atlas(BMP 字符 TMP TryAddCharacters 工作正常,无 SMP bug)
3. `tools/gen_levels.py` 的 `TILE_POOL` 改写为:
   ```python
   _NUMS = "一二三四五六七八九"
   TILE_POOL = (
       [f"{n}萬" for n in _NUMS]
       + [f"{n}條" for n in _NUMS]
       + [f"{n}筒" for n in _NUMS]
       + list("東南西北")
       + list("中發白")
   )
   ```
4. 重跑 `python3 tools/gen_levels.py` 生成 30 个新 JSON
5. `GameSceneController.cs` 把 `label.font = TMP_Settings.defaultFontAsset` 改为加载新 CJK Font Asset:
   ```csharp
   label.font = Resources.Load<TMP_FontAsset>("Fonts/CjkMahjongFont");
   ```
6. 配色逻辑保留(SuitTextColor),按最后一个字符判断:`萬`=红 / `條`=绿 / `筒`=蓝 / 风龙=铜
7. 构建 + 安装

**预期效果**:tile 显示 "一萬" "五條" "東" "中" 等中文,有麻将文字感,字体清晰,色彩区分;像简化版的麻将记分板。

#### 路径 B:Sprite Atlas 真麻将牌图(慢但 100% 麻将感,4-8h)
用 34 张真麻将牌面 PNG,TMP Sprite Asset 索引,渲染时 `<sprite name=1m>` 替换文字:

**实施步骤**:
1. 出 34 张 256×256 PNG 麻将面图:
   - 路径 a:跑图像 AI(Midjourney/SD)按 `docs/视觉设计生成指南.md` §4.5 prompt,4h 出图
   - 路径 b:抓 Apple Color Emoji 字体(macOS 自带)用 Python PIL 渲染 34 个 mahjong codepoint,30 分钟出图
   - 路径 c:从开源麻将素材库(如 [riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles))下载 SVG/PNG,合规检查后用
2. 在 `Assets/_Project/Resources/Sprites/MahjongTiles/` 放 34 张 PNG
3. Window → TextMeshPro → Sprite Importer → 生成 Sprite Asset
4. `GameSceneController.CreateTileView` 改 label.text 为 `<sprite name={tile.type}>`,sprite asset 引用赋给 label.spriteAsset
5. 或者更简单:tile 直接放 `Image` 组件 + Sprite 引用,不走 TMP,代码更直接

**预期效果**:跟 HTML demo 一样有真麻将面;视觉品质最高;APK 大小 +5-10MB。

### 推荐:**先做 A,有时间再升级 B**
- A 1.5h 内能让 demo 从"程序员玩具"升级到"中文麻将记分板",立刻满足"看着像麻将"的目标
- A 完了再做 B,有真图就用真图,B 失败回退到 A 也能用

---

## 1. P1 次要优化(做完 P0 后做)

每个改动有:文件指针 / 改什么 / 验证 / 工作量。

### 1.1 02_Game 页面布局 🟡(影响"产品感")
| # | 项 | 文件 | 改什么 | 估 |
|---|---|---|---|---|
| L1 | 棋盘顶部一大块空白 | `Assets/_Project/Scenes/02_Game.unity` | BoardRoot 改 stretch anchor (0.05, 0.18)-(0.95, 0.78);TopBar 收顶 (0, 0.78)-(1, 0.92);底栏贴底 (0, 0)-(1, 0.10) | 30 min |
| L2 | 牌偏小、间距太宽 | `GameSceneController.cs` RenderBoard | 取消 94/112 cap(`Mathf.Min(94f, ...)`);`sizeDelta = cellWidth-6` 缩 gutter | 15 min |
| L3 | 牌无圆角无阴影 | `GameSceneController.cs` CreateTileView | Image 用 9-sliced sprite + Shadow 组件;参考 docs/设计Token索引.md §4.9 shadow.sm | 45 min |
| L4 | 状态栏+关卡进度太挤 | `02_Game.unity` 内 LevelTitle + Status | 标题 30sp,状态 16sp;行高 1.4 | 15 min |
| L5 | 底栏 3 文字按钮 | `02_Game.unity` 替换 Button label 为 Image | 用 `design/icons/ui/{menu,restart,stats,hint,shuffle}.svg` 改 icon-only | 1h |

### 1.2 选中/匹配动效 🟡
| # | 项 | 文件 | 改什么 | 估 |
|---|---|---|---|---|
| T2 | 选中态金边 + 缩放 | `TileButtonView.SetSelected` | `RectTransform.DOScale(1.06f, 0.12f)` + Outline 组件(#D7B154 amber) | 20 min |
| T3 | 匹配消除动画 | `GameSceneController.OnTilePressed` 配对分支 | `CanvasGroup.alpha 1→0 200ms` + scale 1.0→1.2→0 再 SetActive false | 30 min |

### 1.3 多层关游戏性 🔴(L0010+ 才像麻将)
| # | 项 | 文件 | 改什么 | 估 |
|---|---|---|---|---|
| G1 | 多层关所有 tile 可点,失去"压住要先清上层" | `GameSceneController.cs` 加 `RecomputeFreeTiles()` | 遍历 tiles,如有上层 (x,y,z+1) 或两侧 (x±1,y,z) 同 z 邻居,标 blocked;blocked tile alpha 0.55(Light)/ 0.65(Dark),Button.interactable=false | 1.5h |
| G2 | 死局无提示 | 新增 `Services/DeadlockChecker.cs` | 扫 free tiles 无同 type 对则提示重排;加 Shuffle 按钮 | 1.5h |

### 1.4 主菜单 🟡
| # | 项 | 文件 | 改什么 | 估 |
|---|---|---|---|---|
| M1 | 调试文案 "P0 shell" 太显眼 | `01_Menu.unity` 找两个 Text | 删除或清空 | 5 min |
| M2 | 主菜单没"Continue Level X" 上下文 | `MenuSceneController.cs` Awake 读 LevelProgress | Start 按钮上方写 "Continue 一萬 (5/30)" | 20 min |
| M3 | 背景纯色无禅意 | `01_Menu.unity` Backdrop 加 Image | 跑图像 AI 出 1080×2400 暖色禅意背景,放 Assets/_Project/Art/Background | 30 min |

### 1.5 通关过渡 🟡
| # | 项 | 文件 | 改什么 | 估 |
|---|---|---|---|---|
| F1 | 通关后直接 hard reload | `GameSceneController.AdvanceAfter` | 1.8s 中:CanvasGroup.DOFade(0, 0.6f) + 进度条 | 45 min |
| F2 | 通关无鼓励文案 | 同上,加 toast | 从 `docs/AI玩法_鼓励文案库.md` 8 模板随机抽 | 1h |

### 1.6 Stats 真数据 🟢(阶段 2 Closed Testing 才必要)
| # | 项 | 文件 | 改什么 | 估 |
|---|---|---|---|---|
| S1 | Stats 页空白 | `03_Stats.unity` + 新增 `Services/MindStatsAggregator.cs` | 从 PlayerPrefs 读"通关数/连续登录/总分钟",注入到 TextMeshProUGUI | 1.5h |

---

## 2. 给下一个模型的执行建议

### 第一件事
**做 P0 路径 A**(CJK BMP 中文麻将文字 + Noto Sans SC subset 字体)。1.5 小时内出新版 APK,让 tile 显示 "一萬" "五條" "東" "中" 等中文。**这一步做完就基本不 low 了**。

### 接下来按"亲友能看到的违和"排序
- L1 + L2 + L3(棋盘布局 + 牌大圆角)~1.5h → 棋盘看着精致
- T2 + T3(选中和消除动效)~50min → 点击有反馈
- G1(多层关 free-tile 灰显)~1.5h → L0010+ 关有意思
- M1 + M2 + M3(主菜单产品化)~1h → 进去和出来有"故事"

### 长期(Closed Testing 前)
- P0 路径 B(真麻将牌图 sprite atlas)→ 最终视觉品质
- F1 + F2(通关过渡)
- S1(Stats 真数据)
- 音效 / 主题切换 / Onboarding

---

## 3. 接手前 5 分钟必看

### 3.1 跑两边对照(可选,但帮助理解目标)
```bash
# HTML demo(只作参考,不要直接对标)
open design/prototypes/Demo.html

# Unity APK(现状)
adb install -r build/calm-tile-match-debug.apk
adb shell am force-stop com.felixliu.calmtilematch
adb shell monkey -p com.felixliu.calmtilematch -c android.intent.category.LAUNCHER 1
adb exec-out screencap -p > /tmp/now.png && open /tmp/now.png
```

### 3.2 当前 Unity 工程关键文件
| 用途 | 路径 |
|---|---|
| 02_Game scene(主战场) | `Assets/_Project/Scenes/02_Game.unity` |
| 01_Menu scene | `Assets/_Project/Scenes/01_Menu.unity` |
| 03_Stats scene | `Assets/_Project/Scenes/03_Stats.unity` |
| 关卡渲染 / tile 创建 | `Assets/_Project/Scripts/UI/GameSceneController.cs` |
| Tile 组件 | `Assets/_Project/Scripts/UI/TileButtonView.cs` |
| 30 关 JSON | `Assets/_Project/Resources/Levels/L00*.json` |
| 关卡生成器 | `tools/gen_levels.py` |
| 自检脚本 | `Assets/_Project/Editor/BatchValidate.cs` |
| 构建脚本 | `Assets/_Project/Editor/BuildAndroid.cs` |
| TMP Essentials 导入 | `Assets/_Project/Editor/ImportTmpEssentials.cs` |
| Mahjong Font 生成(SMP 失败的复现案例) | `Assets/_Project/Editor/GenerateMahjongFontAsset.cs` |
| 设计 Token 索引 | `docs/设计Token索引.md`(色板/间距/阴影/时长/缓动) |
| UI 详细规格 | `docs/UI规格.md`(8 屏组件级规格) |
| 动效规格 | `docs/动效规格.md`(DOTween 时长/缓动/距离 token) |

### 3.3 已知坑(踩过的,不要再踩)
1. **Unity Editor 必须关闭**才能跑 `Unity -batchmode`(project lock 互斥)
2. **TMP 在 Unity 6 ugui 包对 SMP 字符(U+10000+)有 bug**:`TMP_FontAssetUtilities.GetCodePoint(uint[])` 内部 (char)cast 截断 16-bit。**麻将 Unicode 字符不能用 legacy Text 或 TMP 渲染,走 sprite atlas 或换 BMP CJK 文字代替**
3. **Mono backend 不支持 Android ARM64**:必须 IL2CPP(已配)
4. **Scene YAML 直接编辑可行**,但改 m_OnClick 时一定要用 `m_TargetGraphic` 作 unique anchor;改 RectTransform 时只改你要改的字段,别动 fileID

### 3.4 三件常用命令(跑前确认 Unity 已关)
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

## 4. 提交规范(承接当前仓库)

* 中文 commit,前缀 `feat:` / `fix:` / `docs:` / `chore:`(参考 `git log --oneline -20` 已有风格)
* 每完成一个表格条目就提交 + push,不要攒大包
* 在 `PROJECT_STATUS.md` §3 加 v29 / v30 changelog 同步状态;**本文件 §1.x 表格里的 ⬜ → ✅ 也要打钩**
* 仓库走 `github-personal` SSH 别名,git remote 已配好,直接 `git push origin main`

---

**核心一句话**:**P0 就一件事——让牌看上去像麻将**。先做路径 A(中文字符,1.5h),立刻不 low;再做路径 B(真牌图,4-8h),视觉到位。其他都是后续。
