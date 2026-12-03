> **适用范围已调整（2026-12-03）**：本决策的 Unity/海外技术选型不再约束当前微信首发；当前决定见 [ADR-009](ADR-009-wechat-first.md)。下文保留原决策及其当时状态，未来海外阶段需重新评估。

# ADR-003: 使用 Firebase + GPGS,不自建复杂后端

**日期**: 2026-05-27  
**状态**: Accepted  
**关联文档**: `docs/架构纲要.md` §6、§8、`docs/项目规划_v2.md`

---

## 背景

项目需要基础分析、崩溃收集、远程配置、后续云存档和成就能力,但阶段 1-3 的核心玩法可以离线运行。个人开发者维护自建后端会增加部署、安全、监控和成本压力。

## 决策

阶段 1-3 使用 Firebase + Google Play Games Services 免费档:

- Firebase Analytics
- Firebase Crashlytics
- Firebase Remote Config
- Google Play Games Services 云存档 / 成就

不自建复杂账号系统和业务服务器。

## 备选方案

- 自建后端:灵活,但维护成本和安全责任高。
- Supabase / PlayFab 等 BaaS:功能完整,但会引入新供应商和潜在成本。
- 完全无后端:最简单,但缺少必要分析、崩溃和远程调参能力。

## 理由

- Firebase 与 Unity / Android / Google Play 生态贴合。
- Analytics 和 Crashlytics 对 MVP 质量判断很关键。
- Remote Config 可以远程调整广告频率、AI 权重和功能开关。
- GPGS 能满足后续云存档和成就,不需要自建账号。

## 影响

- 所有 SDK 调用必须封装在 Services 层接口后面。
- Firebase 初始化失败时应用仍要可玩,走空实现降级。
- 阶段 1 必须验证 Firebase 事件能在控制台看到。
- 不允许 UI 或 Core 层直接调用 Firebase SDK。
