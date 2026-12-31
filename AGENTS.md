# 项目说明（所有 AI 助手共用）

《年兽来了》是网页游戏：TypeScript 加 Canvas 2D，没有运行时依赖，用 Vite 打包成单个 HTML。用中文和用户交流，界面文字也用中文。

## 约定

- 只改 `src/`。根目录 `index.html` 是构建产物，不要手改，但要跟源码一起提交。`v1/` 是存档，不要动。
- 产物保持单文件、零依赖、双击就能打开。图形用代码画，声音用 WebAudio 合成。
- 界面上写的数值必须和代码一致。改了 `WP`、`PS`、`SK`、`UP` 的数值，要同时改说明文字。
- 存档键是 `nian2`。改存档结构时要兼容旧数据，不能让玩家丢进度。
- 手机宽 375 像素时不能横向滚动，触屏操作必须可用。
- 玩家看得到的东西（贴纸、特效、界面、按键）只交给 Claude 的 Sonnet 或 Opus 做，别的模型只写规则、数值和检查。
- 每日一局的随机选择要走 `rn.ev`、`rn.en`、`rn.up`，不要直接用 `Math.random`。
- 游戏逻辑和绘制分开，自动玩家才能脱离浏览器测难度。

## 命令

第一次先 `npm ci`。

- `npm run dev`：开发服务器
- `npm run build`：由 `src/` 生成根目录 `index.html` 和发布用的 `dist/`（不进仓库）
- `npm run typecheck`：类型检查（暂时 `strict: false`）
- `npm run check`：先构建，再查 `dist/`（`tools/check-dist.js`）和跑行为检查 `tools/check.js`

## src/ 的结构

- 页面：`index.html`、`style.css`、入口 `main.ts`（引入顺序就是初始化顺序）
- 共享状态：`state.ts`。会被重新赋值的变量放这里，别的模块用 `setP()` 这类函数赋值；类型在 `types.ts`
- 基础：`dom.ts`、`util.ts`、`gfx.ts`（画笔；`sprite()` 自动加纸边和受击闪白，`texOf()` 是不加纸边的背景贴图）
- 字体：`fonts/`（马善政楷体原文件和许可证）。构建时只留 `src/` 和更新日志里出现过的字，内嵌进网页（`vite.config.mjs` 的 `brushFont`），加了新字重新构建就行，不要改回外链
- 贴纸 `SP`：`sprites.ts` 和 `sprites-*.ts`；小怪换皮在 `sprites-skins.ts`，按怪物编号挑
- 数据表：`data-gear.ts`（`WP` `PS` `SK` `UP` `SY`）、`data-world.ts`（补给、道具、神明、角色、难度、成就、妖怪、事件表）
- 逻辑：`stats.ts`（开局与属性）、`spawn.ts`、`combat.ts`、`items.ts`、`weapons.ts`、`projectiles.ts`、`enemies.ts`、`loop.ts`（`step()`）
- 除夕夜：`night.ts`（年味和天色的数值、逻辑，不用随机数；改快慢只动 `MOOD` 和 `SKY`）、`lights.ts`（夜色、院灯、烟花、年兽害怕的绘制，只影响地面和背景）
- 绘制：`scenery.ts`、`garden.ts`（花街铺地、大门、月洞门、亭子、太湖石，只是画，不挡路）、`draw.ts`、`draw-overlay.ts`、`hud.ts`
- 界面：`panel.ts`、`pause-board.ts`（暂停面板内容）、`lab.ts`（练功房，不写正式存档）、`endless.ts`（无尽、天亮、死斗的数值和文案）、`upgrades.ts`、`events.ts`、`menu.ts`、`results.ts`、`input.ts`
- 画质：`quality.ts`（自动省电的判断）、`quality-ui.ts`（状态和开关）；稳帧：`pace.ts`（高刷屏赶不上时隔帧画，数值在 `PACE`）；倍速：`speed.ts`（一帧多走几步，不改步长）
- 触屏：`controls.ts`（按钮放左边还是右边、全屏、转横竖屏；`$('menu').onclick` 里有一份放行名单，加了新的 `data-` 按钮要登记，不然一点就跳回主菜单）；刘海和挖孔用 `style.css` 开头的 `--sat`、`--sab` 和 `--sx`（左右一律一样宽）让开，竖屏顶上的屋檐画在 `skin.css` 的 `#xp`；横屏时 `#xp` 缩成等级后面的一小条；横屏主界面左栏的宽度在 `title-draw.ts` 的 `tiCol` 和 `style.css` 各写一份，要一起改；手机横屏的布局都在 `style.css` 末尾那段 `orientation: landscape`
- 新手教学：`teach.ts`（四条短话和两条单独提示，时间在 `TEACH`）；箭头和名字牌：`mark-draw.ts`
- 图标和安装：`webapp.ts`（只在线上挂 manifest）、`web/`（manifest 和图标，图标用 `tools/icons.js` 重画）；构建时和游戏一起放进 `dist/`，Vercel 发布的是 `dist/`
- 快速体验：`tour.ts`（每段的装备和入口，做了新玩法在这里加一段，方便试玩）
- 声音与存档：`audio.ts`、`save.ts`；存档备份 `savecode.ts`（导出、导入、换回；`SaveData` 加新字段要在 `SV_READ` 登记，导入的内容不可信，只收登记过的）
- 年兽战和收尾：`nianfight.ts`（恐惧条、机关、吼叫，数值在 `FEAR`）、`nianfight-draw.ts`、`sprites-nian.ts`（撕层后的样子）、`finale.ts`（跨年倒数和天亮，时长在 `FIN`）、`finale-draw.ts`
- 春联：`couplet.ts`（上联、下联、横批的数值和触发，数值在 `CPS` 和三张表）、`couplet-draw.ts`；`door.ts`（门框和镇年兽的空门框）、`door-draw.ts`；`fu.ts`（福地和倒福，画面倒转时的方向换算也在这）、`fu-draw.ts`；`yuanri.ts`（《元日》彩蛋）
- 剪窗花：`papercut-gen.ts`（把走过的路线变成花样）、`papercut.ts`（规则，数值在 `PC`）、`papercut-draw.ts`；几何和贴图拆成小任务分帧做，别合回一帧
- 隔壁村的狮子：`rival.ts`（数值在 `RIV`）、`rival-draw.ts`
- 年俗见闻：`happen.ts`（事件表 `HAPS` 和排期，加新事件从这里加）、`happen-draw.ts`；第二批 `happen2-data.ts`、`happen2.ts`、`happen2-draw.ts`；满院写福 `happen3-data.ts`、`happen3.ts`；第三批（灶王爷、火锅、灶台、花炮、饺子、年夜饭、雪球、亲戚）`happen4-data.ts`、`happen4.ts`、`happen4-draw.ts`、`coin.ts`、`feast.ts`、`feast-draw.ts`，新吃食要在 `FEAST_NAME` 和 `feast-draw.ts` 补上
- 生肖大招：`zodiac.ts`（五个生肖的招、被动、局内强化，数值在 `ZD`，说明在 `ZOO`）、`zodiac-draw.ts`（贴图开局后一帧做一张）、`sprites-zodiac.ts`
- 新武器和进化分支：`weapons2.ts`（糖葫芦串、一挂鞭、窜天猴、电网、院里的鞭炮串、第二批连携，数值在 `data-gear.ts`）、`weapons2-draw.ts`
- 地图：`map.ts`（注册表和带障碍地图共用的规则：贴岸滑、落水、妖怪绕路的流场、掉落挪到岸上；老家院子不进这里）；江南水乡 `map-water-data.ts`（数值）、`map-water.ts`（河、桥、灯船）、`map-water-draw.ts`。现代小区 `map-town-data.ts`、`map-town.ts`、`map-town-draw.ts`（车、警报、物业、广场舞）。长安上元夜 `map-changan-data.ts`、`map-changan.ts`、`map-changan-draw.ts`（地面和灯光）、`map-changan-lamp.ts`（花灯摆哪、怎么动、挡住人和妖怪时变透明）、`map-changan-lamp-art.ts`（花灯画法）、`map-changan-town.ts`（楼阁、坊墙、宫城画在哪一层）、`map-changan-town-art.ts`（楼阁、桥、地砖画法）、`map-changan-mini.ts`（小地图：走过的坊记在 `P.ca.lit`，按 G 展开），布局照《唐两京城坊考》：108 坊、两市、水渠和坊名都别随手改。唯一有边界的图：`MapDef` 的 `pull` 把城外的点拉回城里，`solid` 是翻滚也穿不过去的（坊墙、铺子翻得过去），`wet` 分清水和墙；镜头不停在墙边，照样正对主角。主界面能选地图
- 雪天冰面：`ice.ts`（数值在 `ICE`）
- 有专门玩法的角色：`roles.ts`（别的模块只从这里接入）、`roles-data.ts`（数值）、`dragon.ts`（舞龙接龙）、`chef.ts`（厨子）、`cub.ts`（隐藏角色小年兽和解锁）、`roles-draw.ts`、`sprites-roles.ts`
- 变身：`morph.ts`（总管：攒进度、变身那一下、面板和图鉴文字，接入走 `roles.ts`）、`morph-data.ts`（条件，`need` 调的是几分钟变身，目标普通玩家 5 分钟左右）、`morph-draw.ts`；每个角色的招数在 `morph-角色.ts`，画面在 `morph-角色-draw.ts`。舞龙的金龙在 `dragon.ts`
- 通关收尾：`parade.ts`、`parade-draw.ts`（庙会巡游队）、`photo.ts`（来拍全家福，数值和巡游队一起在 `parade-data.ts`）、`lantern.ts`、`lantern-draw.ts`（元宵大巡游，数值在 `LANTERN`）、`keepsake.ts`（合影贺卡）
- 掉落：`loot.ts`（精英怪和 Boss 倒下时四散炸开，数值在 `LOOT`）；火星的画法 `sparks.ts`（铁花武器和火树枝头共用）
- 求签：`lot-data.ts`（数值按普通、困难、噩梦三档，签文）、`lot.ts`（规则和面板），所有模式都有；和噩梦的夜里变数是两套，撞上同一种时取重的
- 推荐标记：`advice.ts`（各选项的打分和开关，和 `tools/bot.js` 是同一套分数，改一边要改另一边，检查会盯着）；攻略和出装：`guide-data.ts`（文字和 `BUILDS`，练功房毕业预设也用它）、`guide.ts`（页面）
- 年货单：`shoplist.ts`（存 `M.yh`，局外列单子、局内“单上有”、暂停面板进度）。制作人定：只做记号，不改出现机会，也不影响“推荐”
- 难度：`DF`（`data-world.ts`，`late` 是困难和噩梦后半程的倍数）；噩梦的夜里变数 `omen-data.ts`（数值和文案）、`omen.ts`（只在噩梦来，改了要测“全好签”和“全坏签”的胜率差）
- 跳过演出：`skip.ts`（跨年、天亮、元宵巡游共用的“跳过”按钮和按住空格）；演出和剪窗花时 `T` 停着，人物动作用 `state.ts` 的 `animT()`
- 跨局小玩意：`flag.ts`（立个 flag）、`leftover.ts`（剩菜）、`brief.ts`（守岁简报）、`card.ts`（拜年帖口令，白名单 `CARD_W` 只能往末尾加）
- 神明：`gods.ts`（后加 12 位的总管，别的模块只从这里接入）、`gods-data.ts`（数值和文案）、规则 `gods-1.ts` 到 `gods-3.ts`，画面在同名 `-draw.ts`；最早六位的画面在 `gods-0-draw.ts`
- 新小怪：`foes.ts`（总管：鬼怪占比、熊孩子和瞌睡鬼什么时候来）、`foes-data.ts`（数值，出怪比例在 `FOE`）、规则 `foes-1.ts`、`foes-2.ts`（含百鬼夜行、镜妖），画面在同名 `-draw.ts`；倒霉鬼的倒霉事 `jinx.ts`、`jinx-draw.ts`；山臊和祟 `shansui.ts`
- 穷神 Boss：`poor4.ts`、`poor4-data.ts`、`poor4-draw.ts`、`poor4-art.ts`；局内铜钱（年货摊、奖罚、结算）：`money.ts`、`money-data.ts`
- 门口石狮子：`lionpet.ts`、`lionpet-draw.ts`
- 主角形象和动作：`hero-rig.ts`（走路、呼吸、受伤，成帧和缓存）、`hero-face.ts`（表情）、`hero-kit.ts`（共用画法）、`hero-lion.ts`、`hero-dragon.ts`、`hero-stilts.ts`、`hero-smith.ts`、`hero-chef.ts`。主角用 Q 版简化脸
- 主界面：`title.ts`、`title-art.ts`、`title-draw.ts`；图鉴：`gallery.ts`、`gallery-view.ts`、`gallery-data.ts`（加了新东西要在这里补一条）、`bigart.ts`（按大尺寸重画贴纸）；剪纸皮肤 `skin.css`、按键图形 `skin-art.ts`
- 全满试玩：`fullsave.ts`（只在本机打开时有，单独存档 `nian2full`）
- 角色台词：`quips.ts`，不参与玩法随机
- 访问统计：`visits.ts`（只在 https 线上加载 Vercel 的脚本，不传游戏数据）

模块之间允许函数互相引用，但模块顶层执行的代码不能依赖循环引用里的模块。`tools/harness.js` 按名字读取产物里的内部函数，所以构建不压缩、不改名，顶层名字在全部模块里不能重复。

## 改完必做

先跑行为检查，必须全部通过：

```
node tools/check.js index.html
```

再运行 `npm run typecheck` 和 `npm run check`，再运行自动玩家，确认不报错，难度没有跑偏：

```
node tools/sim.js index.html 8 real 0 lion 0 q
node tools/sim.js index.html 8 real 1 lion 0 q
node tools/sim.js index.html 8 real 2 lion 0 q
node tools/sim.js index.html 8 poor 0 lion 0 q
```

加 `map=water`、`map=town` 或 `map=changan` 测别的地图。嫌慢可以分四份同时跑：`node tools/check.js index.html part=1/4` 到 `part=4/4`，四份都要全过。新检查写进单独的 `tools/check-名字.js`，再到 `tools/check.js` 末尾的列表登记。

四种水平：`pro` 是零失误的上限（噩梦也几乎全胜，只当表演看），`real` 是同一套打法加反应慢 0.2 秒、偶尔走错，最接近真人高手，难度看它；`good` 是老版只会躲的；`poor` 是手生。没有永久强化时 48 局实测（v4.0.0）：`real` 普通 48、困难 46、噩梦 31；`poor` 普通 32。制作人的目标（2026-12-26 定）：普通不难，困难六到八成，噩梦三到六成而且要看运气。局数少，波动会很大。要认真比就用 `seed=`，种子至少隔开局数那么多（第 r 局用种子加 r，挨太近会重复），每档 96 局起。想看它打：`python tools/watch.py 难度 倍速`，会开一个窗口，存档是临时的。

改了绘制或特效，再测每帧耗时，和改之前的 `index.html` 比，不能明显变慢（要装 Python 的 playwright，会用到本机 Chrome；同时跑别的重活会不准）：

```
python tools/perf.py 旧.html index.html
```

三个场景分别是 9 分钟、20 分钟、全满级死斗 40 分钟，各测电脑和模拟手机。主要看 `frame50` 和 `draw`，单位毫秒；60 帧要求每帧 16.7 以内。

然后在浏览器里打开构建出的 `index.html` 看一遍电脑和手机宽度的画面，控制台不能有报错。

## 创意文档

`docs/ideas/` 是未经筛选的脑洞池，原文保留，不要改写，也不要自行实现里面的内容。

## Git

- 仓库主人（Volleyball01）直接在 main 上开发，不开分支和 PR。
- 协作者不能直接推送 main：从最新的 main 建自己的分支，改完按“改完必做”检查，推送分支后提 PR，由仓库主人批准后合并。版本号和标签由仓库主人处理。
- 每个 PR 和每次推送 main，GitHub 会自动跑类型检查、构建和行为检查（`.github/workflows/check.yml`），还会查 `index.html` 是不是最新构建的。没变绿先看看原因，合不合并由仓库主人决定。`v` 开头的标签只有仓库主人能建、改、删。
- 不确定当前是谁在用时，先看 `git config user.name` 和 `gh api user --jq .login`，还不确定就问。
- 根目录 `index.html` 有合并冲突时不要手改，先解决 `src/` 的冲突，再运行 `npm run check` 重新生成。
- 被派来干活的 AI 不要提交或推送，由主对话验收后统一提交。
- 推送 main 后 Vercel 会自动更新线上版，推送就等于发布。
- 版本号和标签的规则见下面“版本”一节。
- 不要提交密钥、`.env` 或个人信息。

## 版本

版本号三段，如 `v2.1.0`，按玩家的感受升：

- 第一位：换了一代，玩法大改或内容多到像新游戏。
- 第二位：加了玩家看得见的新内容。
- 第三位：修问题、改文案、调数值。
- 只改文档或整理代码，不升版本。

更新日志只在 `CHANGELOG.md` 里写，构建时放进网页，点主菜单的版本号能看。写给玩家看：大白话，不写计划，不剧透隐藏成就。

一轮做完才发版，不用每次提交都打标签：

1. 在 `CHANGELOG.md` 最上面写好新版本，再 `npm version 2.2.0 --no-git-tag-version`（换成新版本号），跑 `npm run check`（没写日志会通不过）。主菜单的版本号由构建时读 `package.json` 得到。
2. 提交、推送，确认线上已更新。
3. 打带说明的标签并推送：`git tag -a v2.2.0 -m "这一版加了什么"`，`git push origin v2.2.0`。

标签打了就不挪、不删，发现问题就修好再发下一个第三位版本。`v1` 是历史标签，保持原样。不再为旧版本另存文件夹，用标签找回。
