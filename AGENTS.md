# 项目说明（所有 AI 助手共用）

《年兽来了》是单文件网页游戏：原生 JavaScript 加 Canvas 2D，没有依赖，没有构建步骤。用中文和用户交流，界面文字也用中文。

## 约定

- 只改 `index.html`。`v1/` 是存档，不要动。
- 保持单文件、零依赖、双击就能打开。图形用代码画，声音用 WebAudio 合成。
- 界面上写的数值必须和代码一致。改了 `WP`、`PS`、`SK`、`UP` 的数值，要同时改说明文字。
- 存档键是 `nian2`。改存档结构时要兼容旧数据，不能让玩家丢进度。
- 手机宽 375 像素时不能横向滚动，触屏操作必须可用。
- 每日一局的随机选择要走 `rn.ev`、`rn.en`、`rn.up`，不要直接用 `Math.random`。

## index.html 里的结构（按顺序）

1. 画笔和贴纸：`sprite()` 自动加纸边和受击闪白，图都在 `SP`
2. 数据表：武器 `WP`、宝物 `PS`、身手 `SK`、小属性 `UP`、连携 `SY`、补给 `FOOD`、道具 `ITEM`、神明 `GOD`、角色 `CH`、难度 `DF`、成就 `ACH`
3. 声音：`sfx()`、`music()`
4. 逻辑：`reset()`、`director()`（出怪和事件）、`hurt()`、`weapons()`、`bossAI()`、`step()`
5. 绘制：`draw()`、`hud()`
6. 面板和菜单：`ask()`、`roll()`、`menu()`、`over()`

## 改完必做

先跑行为检查，必须全部通过：

```
node tools/check.js index.html
```

再运行自动玩家，确认不报错，难度没有跑偏：

```
node tools/sim.js index.html 8 good 0 lion 0 q
node tools/sim.js index.html 8 good 1 lion 0 q
node tools/sim.js index.html 8 good 2 lion 0 q
node tools/sim.js index.html 8 poor 0 lion 0 q
```

没有永久强化时，good 的参考通关率：普通约 75% 到 85%，困难约 50% 到 60%，噩梦约 5% 到 15%。poor 在普通约 10%。局数少，波动会很大。

然后在浏览器里看一遍电脑和手机宽度的画面，控制台不能有报错。

## 创意文档

`docs/ideas/` 是未经筛选的脑洞池，原文保留，不要改写，也不要自行实现里面的内容。

## Git

- 用户没要求时，不要提交或推送。
- 不要提交密钥、`.env` 或个人信息。
