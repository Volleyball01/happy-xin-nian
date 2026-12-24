# 第二轮脑洞：12 个模型

2026-12-24 收集。各模型读完游戏源码后各自提出，原文逐份保存在本文件夹，没有改写。这里只做索引和查重，不是开发计划，要做哪条由制作人决定。

对照的基准是第一轮：[2026-12-24-astra-round-1.md](../2026-12-24-astra-round-1.md)。

## 原文

| 文件 | 点子数 | 它自己最想做的 |
|---|---|---|
| [GPT-6.3 Astra](01-gpt-6.3-astra.md) | 11 | 去年，我就倒在这里 |
| [GPT-6.2 Sol](02-gpt-6.2-sol.md) | 9 | 折半张窗花 |
| [Gemini Helium](03-gemini-helium.md) | 10 | 舞龙拼车与包饺子 |
| [混元 Hy4 Flash](04-hy4-flash.md) | 11 | 剥年画：一层皮一个年 |
| [Kimi K3.1 Pro](05-kimi-k3.1-pro.md) | 10 | 舞龙接龙 |
| [GLM 5.4](06-glm-5.4.md) | 12 | 贴春联 |
| [MiniMax M4](07-minimax-m4.md) | 12 | 年兽三怕 |
| [Step 5](08-step-5.md) | 10 | 去年的守岁人 |
| [Iceman](09-iceman.md) | 10 | 年夜饭围炉 |
| [Muse Ember 1.1](10-muse-ember-1.1.md) | 11 | 麻将三刻 |
| [Nemotron 3.5 Lightning](11-nemotron-3.5-lightning.md) | 13 | 灯谜连胜挑战 |
| [Claude Opus 5.6](12-claude-opus-5.6.md) | 5 | 隔壁村的狮子 |

GPT、混元拿到了第一轮的目录，被要求避开重复；其余外部模型没有看过，所以撞车是正常的。

## 第一轮里已经有了

| 第一轮已有 | 这一轮相近的 | 有没有新东西 |
|---|---|---|
| 春联构筑 | Gemini 1、Kimi 1、GLM 1、Muse Ember 6、Nemotron 1 | Gemini 的“绕 Boss 走位围出门框”、GLM 的“这局对联一直挂在屏幕两侧”是新的 |
| 年兽怕红怕火怕响、恐惧值 | MiniMax 5、Kimi 5、GLM 3 | MiniMax 给出了具体做法：三根机关柱 |
| 除夕夜时间线 | Gemini 2、Kimi 7、MiniMax 1 | MiniMax 的“敲钟清场，但年兽变强”是新的 |
| 元素反应 | Gemini 10 | 大招把黑夜吼亮，是新的 |
| 十二生肖 | MiniMax 9 | 改成每天一个生肖年 |
| 偷钱鼠 | GLM 5、Muse Ember 3 | 基本相同 |
| 财神的存款利息 | MiniMax 8 | 多了爆竹精来偷存钱罐 |
| 镜妖 | GLM 9 | 演出更具体：剪刀剪出一个你 |
| 七大姑八大姨 | Iceman 7 | 基本相同 |
| 门神 | Iceman 2 | 改成玩家自己放置的墙 |
| 禁放烟花的小区 | 混元 5 | 改成任何地图都有的“扰邻值” |
| 村民养成 | Step 7 | 和全家福结合 |
| 年味值 | Step 1 | 和鞭炮连锁结合 |
| 时间领主流 | Step 5、Nemotron 11 | Step 的“敌人倒放回三秒前的位置”是新的 |
| 通关收尾演出 | Kimi 10、GLM 6 | 元宵巡游、最后十秒倒数，都更具体 |
| 多地图 | Nemotron 7 | 离春节较远 |

## 好几家不约而同想到的

| 主题 | 谁提的 |
|---|---|
| 年夜饭、圆桌、火锅 | Astra 5、Sol 2、Gemini 8、混元 3 和 4、Kimi 4、MiniMax 2、Step 8、Iceman 1、Muse Ember 5 |
| 灯谜从弹窗变成跑位 | Sol 8、混元 7、Kimi 8、GLM 4、MiniMax 7、Step 2、Nemotron 3 |
| 鞭炮连锁、跑出一条引线 | Kimi 3、GLM 11、MiniMax 4、Step 1、Iceman 9、Muse Ember 7 |
| 舞龙接龙、龙身挂武器 | Gemini 7、Kimi 2、GLM 8、Iceman 5、Muse Ember 2 |
| 拜年码、把战斗送给朋友 | Astra 11、Sol 9、Gemini 9、Kimi 9、GLM 10 |
| 和上一局的自己并肩 | Astra 10、混元 11、Step 3、Muse Ember 11 |
| 剪纸变成玩法 | Astra 4、Sol 3、Kimi 6、混元 9 |
| 灶王爷记账 | Astra 3、Sol 5、Gemini 4 |
| 子时真的变黑、敲钟 | 混元 2、GLM 2、Iceman 8、Nemotron 9 |
| 全家福 | Astra 2、MiniMax 10、Step 7 |

## 只有一家想到，而且第一轮没有

- **Astra**：年画跑版了（三只错位的年兽要引到一起套色）、百人抢花炮、饺子里有枚硬币、梅花桩、除夕夜那通没打完的电话
- **Sol**：过三桥、初五送穷、向 Boss 借一招、年货摊的秤
- **Gemini**：倒贴福字（全屏颠倒 15 秒）、皮影幕布 Boss、红包雨
- **混元**：剥年画（Boss 的皮变成你的披风）、拜年插队、年货急送、村口守岁简报
- **GLM**：糖瓜粘灶王、《元日》诗成
- **MiniMax**：一家人接力守岁、更夫打更、押压岁钱
- **Step**：年兽学会了你、满院写福、采青夺宝、万灯归乡
- **Iceman**：窜天猴追击弹、拜年连访、刮刮乐、皮影合击
- **Muse Ember**：麻将三刻、庙会巡游队、滚雪球、鲤鱼跃龙门、糖葫芦串
- **Nemotron**：醒狮护驾、纸人替身、角色台词、摆摊、彩票、三连 Boss 模式
- **Claude**：隔壁村的狮子、踩着鼓点打、剩菜吃到初七、忌讳、绿皮火车
