# H5 与共享 Canvas 调试客户端

更新：2026-12-24，源码包版本 `0.5.0`。当前首发平台是微信小游戏，H5 为快速预览和共享规则回归入口，海外 H5 或 App 发行后续规划。

## 运行

```sh
npm start
# http://127.0.0.1:4173/               H5
# http://127.0.0.1:4173/mini-preview.html  共享 Canvas
```

Node.js 26+，无第三方运行依赖。静态服务默认只监听本机，可通过 `PORT` 和 `HOST` 配置。当前入口不创建账号或数据库，不调用历史在线服务。

本机独立评审用 `/mini-preview.html?sample=1`，只在内存运行。旧版 H5 留在 `legacy.html`，旧带参样本由 `mini/browser.mjs` 提供。请勿用旧版入口判断新版状态。

## 代码分工

`mini/jade-browser.mjs` 适配浏览器。微信和浏览器共用 `mini/jade-ui.mjs`、`mini/tile-table.mjs`、`jade.mjs`。直消规则复用 `butterfly.mjs`，四格复用 `core.mjs`，灯阵独立使用 `lantern-board.mjs`。

## 数据与测试

本机存档键为 `calm-tile-match.jade.v1`。主线、当日四格和灯阵分别保留残局。同一浏览器来源共享新版进度。首次初始化按入口读取对应的旧版已解锁牌面、语言、显示偏好和灯阵进度。旧四格主线与蝶舞样本保留原键，未换算成新主线通关或每日成绩。旧奖励与库存不清除、不在新玩法中消耗。无账号、云同步和服务端依赖。

`npm test` 会先重建微信 dist，构建和测试细节见 [微信工程说明](../wechat/README.md)。`server/` 和 `online.mjs` 是保留的独立实验，不代表当前微信版有云存档或真实排行。

默认网页调试按当前 ego-browser 技能使用 ego lite，明确指定其他工具时遵循当次请求。H5 无报错不能代替真实微信设备验收。

[当前架构](../docs/架构纲要.md) · [历史功能与验证记录](../docs/history/2026-12-03-before-wechat-docs/web/README.md)
