> **适用范围已调整（2026-12-03）**：本决策的 Unity/海外技术选型不再约束当前微信首发；当前决定见 [ADR-009](ADR-009-wechat-first.md)。下文保留原决策及其当时状态，未来海外阶段需重新评估。

# ADR-001: 选择 Unity 6 LTS + C#

**日期**: 2026-05-27  
**状态**: Accepted  
**关联文档**: `docs/架构纲要.md` §1、§2、§16

---

## 背景

Calm Tile Match 需要在 3-4 个月内完成 Android MVP,后续可能扩展到 iOS。项目需要成熟移动端工具链、广告与 Firebase SDK 支持、可视化 UI 编辑、稳定构建发布能力,并且适合 AI 工具按规格生成代码。

## 决策

使用 **Unity 6 LTS + C#** 作为阶段 1-3 的主技术栈。

## 备选方案

- Godot:轻量、免费,但移动广告/Firebase/GPGS 生态与商业上架经验弱于 Unity。
- Cocos:适合 2D,但海外移动端 SDK、C# 生态、长期维护资料不如 Unity。
- Android 原生:包体和性能可控,但后续 iOS 复用成本高,游戏 UI/动画/关卡工具链要自建。

## 理由

- Unity 对移动休闲游戏、广告、内购、Firebase、Google Play 发布支持成熟。
- C# 适合 AI 生成结构化、可测试的业务逻辑。
- UGUI / TextMesh Pro / ScriptableObject 能支持当前 UI、关卡、设置、主题和本地化方案。
- Unity LTS 更适合单人 + AI 协作,减少版本漂移。

## 影响

- 阶段 1 创建 Unity 项目后,所有自有代码放入 `Assets/_Project/`。
- 所有核心逻辑应尽量保持纯 C# 可测,减少对 MonoBehaviour 的依赖。
- 整个项目期不升级 Unity 大版本,只接受 LTS 补丁。
