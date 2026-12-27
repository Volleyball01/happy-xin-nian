# 年兽来了 · Happy Xin Nian

> 年兽怕红，怕火，怕响。今年，它还得怕你。

![《年兽来了》主界面：雪夜的朱红大门前站着舞狮少年，年兽趴在墙头偷看](docs/images/cover.webp)

以中国春节民俗为灵感的肉鸽割草网页游戏。守岁十分钟，击退满院妖怪，会会夕、祟和穷神，最后赶跑年兽。

**[在线玩](https://happy-xin-nian.vercel.app)**，电脑和手机都行，不用安装。

| 江南水乡，舞龙姑娘 | 老家院子，决战年兽 |
|---|---|
| ![舞龙姑娘在江南水乡，金龙和灯笼围成一圈](docs/images/water-town.webp) | ![舞狮少年在满院妖怪里迎战年兽](docs/images/nian-fight.webp) |

## 怎么玩

也可以下载 `index.html`，用浏览器打开就能玩。标题字体来自 Google Fonts，离线时会换成系统字体。

| | 电脑 | 手机 |
|---|---|---|
| 移动 | WASD、方向键，或按住鼠标拖动 | 拖动屏幕 |
| 翻滚 | 空格 | 翻滚按钮 |
| 大招 | Q | 大招按钮 |
| 暂停 | P | 右上角 |
| 全屏 | F，或菜单和暂停面板左上角的按钮 | 菜单和暂停面板左上角的按钮（iPhone 不支持） |

进度存在浏览器的 localStorage 里，换浏览器或清缓存会丢。线上版用 Vercel 匿名统计打开次数和设备类型，不上传游戏进度。

## 文件

- `index.html`：游戏本体（第二版），由 `src/` 构建出来的单个文件，不要手改
- `src/`：源码（TypeScript、样式、页面骨架）
- `v1/index.html`：第一版，留作对照
- `tools/sim.js`：自动玩家，用来测难度，需要 Node.js
- `docs/`：脑洞池，以及技术栈和发行的方向
- `AGENTS.md`：给 AI 编程助手看的项目说明

## 改代码

需要 Node.js。只改 `src/`，改完构建并检查：

```
npm ci
npm run dev        # 边改边看
npm run typecheck
npm run check      # 构建并跑行为检查
```

## 测难度

```
node tools/sim.js index.html 8 good 1 lion 0 q
```

参数依次是：文件、局数、操作水平（good 或 poor）、难度（0 普通，1 困难，2 噩梦）、角色、永久强化等级，`q` 表示只看汇总。
