> **适用范围已调整（2026-12-03）**：本决策的 Unity/海外技术选型不再约束当前微信首发；当前决定见 [ADR-009](ADR-009-wechat-first.md)。下文保留原决策及其当时状态，未来海外阶段需重新评估。

# ADR-006: 引擎选型 Unity 而非 Godot / Cocos / 原生

**日期**: 2026-05-27  
**状态**: Accepted  
**关联文档**: `docs/架构纲要.md` §1、ADR-001

---

## 背景

项目在早期需要锁定引擎,避免 AI 协作时反复建议不同技术栈。候选包括 Unity、Godot、Cocos 和 Android/iOS 原生。

## 决策

选择 Unity 作为唯一主引擎,阶段 1-3 不再重新讨论引擎迁移。

## 备选方案

- Godot:轻量开源,但商业移动游戏 SDK 生态和 AI 生成 C# 资料相对弱。
- Cocos:2D 能力足够,但当前文档和未来代码计划已围绕 C# / Unity SDK 展开。
- 原生 Android / iOS:性能和包体最可控,但跨平台成本与游戏工具链成本高。

## 理由

- Unity 在移动休闲游戏、广告、内购、Firebase、GPGS 方面资料和插件最成熟。
- 项目目标不是引擎技术创新,而是快速验证 AI + 休闲麻将玩法。
- Unity + C# 更适合按文档生成可测试模块。

## 影响

- AI 工具不应再建议切换到 Godot / Cocos / Flutter / React Native。
- 后续任务都应围绕 Unity 项目结构、UGUI、TextMesh Pro、ScriptableObject、EditMode 测试展开。
- Web Demo 只作为产品验证和视觉参考,不是最终工程栈。
