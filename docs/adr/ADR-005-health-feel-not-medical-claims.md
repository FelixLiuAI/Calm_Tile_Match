# ADR-005: 走健康感路线,不做医学声明

**日期**: 2026-05-27  
**状态**: Accepted  
**关联文档**: `docs/项目规划_v2.md`、`docs/本地化文案表.md`、`docs/异常状态UI规格.md`

---

## 背景

目标用户包含中老年人,游戏可以传达放松、陪伴、安静仪式感,但不能把休闲游戏包装成医学、认知训练或疾病预防产品。否则会带来商店审核、广告合规和法律风险。

## 决策

产品走 **健康感** 和 **放松仪式感** 路线,不做医学或认知疗效声明。

允许表达:

- mindful minutes
- play at your own pace
- calm / relaxing / gentle
- learns your pace
- quiet reflection

禁止表达:

- improve cognitive function
- prevent dementia
- clinically proven
- brain training
- treat / cure / prevent disease
- 中文中的"改善记忆"、"预防痴呆"、"医学认证"

## 备选方案

- 强健康声明:营销吸引力强,但合规风险高。
- 完全不提健康感:最安全,但失去品牌差异化。
- 使用健康感但不承诺疗效:当前方案。

## 理由

- 放松与无压力体验能服务目标用户,同时风险可控。
- Mind Stats 和 Weekly Garden 可以呈现陪伴感,不需要涉及认知能力。
- 更符合 Google Play 和广告平台对健康/医疗声明的审查边界。

## 影响

- 所有文案、商店素材、截图文案、错误提示都必须过禁词检查。
- AI 生成或模板化文案必须有 banned words fallback。
- 如果未来加入真实健康功能,需要单独做合规审查和隐私评估。
