// 角色台词：头顶小气泡，按计数器轮着说，不参与任何玩法随机
import { P, T } from './state';
import { g, INK, PAPER, RED } from './gfx';

// 平常两句至少隔 QUIP_GAP 秒，同一种场合至少隔 QUIP_AGAIN 秒
export const QUIP_GAP = 20;
export const QUIP_AGAIN = 45;
export const QUIP_LIFE = 2.1;

// 要紧的场合可以插队
const QUIP_URGENT = ['win', 'low', 'bossIn', 'bossKill'];

// 每个角色 10 句，每句不超过 12 个字；后两句什么场合都能接
export const QUIP_LINES: Record<string, { s: string; c: string[] }[]> = {
  lion: [
    { s: '狮子醒了，开工！', c: ['start'] },
    { s: '大妖怪也怕舞狮！', c: ['bossKill'] },
    { s: '腿软了，谁扶我一把？', c: ['low'] },
    { s: '吃饱才有力气耍狮！', c: ['eat'] },
    { s: '听我一声醒狮吼！', c: ['ult'] },
    { s: '一院子都扫干净了！', c: ['many'] },
    { s: '年兽来了，别眨眼！', c: ['bossIn'] },
    { s: '锣鼓敲响，过年啦！', c: ['win'] },
    { s: '过年就得热热闹闹！', c: ['any'] },
    { s: '红红火火，好运来！', c: ['any'] },
  ],
  dragon: [
    { s: '龙抬头，开个好年！', c: ['start'] },
    { s: '龙身一摆，全放倒！', c: ['bossKill'] },
    { s: '哎呀，龙尾着火了！', c: ['low'] },
    { s: '吃口好的，龙更有劲！', c: ['eat'] },
    { s: '看我的龙腾四海！', c: ['ult'] },
    { s: '一条龙扫遍全村！', c: ['many'] },
    { s: '年兽？龙可不答应！', c: ['bossIn'] },
    { s: '今年龙头抬得高！', c: ['win'] },
    { s: '锣鼓一响，喜气洋洋！', c: ['any'] },
    { s: '甜甜蜜蜜，过好年！', c: ['any'] },
  ],
  stilts: [
    { s: '站得高，看得远！', c: ['start'] },
    { s: '踩高跷也能踩怪兽！', c: ['bossKill'] },
    { s: '脚下滑，稳住稳住！', c: ['low'] },
    { s: '吃口年糕，再踩两圈！', c: ['eat'] },
    { s: '高跷一跺，震天响！', c: ['ult'] },
    { s: '一脚一个，全踩平！', c: ['many'] },
    { s: '年兽来了，踩它脑门！', c: ['bossIn'] },
    { s: '站得高，年过得好！', c: ['win'] },
    { s: '高高在上，好运连连！', c: ['any'] },
    { s: '热热闹闹，步步高升！', c: ['any'] },
  ],
  smith: [
    { s: '炉火正旺，开工喽！', c: ['start'] },
    { s: '铁花一泼，怪兽开花！', c: ['bossKill'] },
    { s: '哎呀，火星子烫脚！', c: ['low'] },
    { s: '吃饱了才抡得动锤！', c: ['eat'] },
    { s: '铁花满天，给我亮！', c: ['ult'] },
    { s: '一锤下去，满地开花！', c: ['many'] },
    { s: '年兽也怕我的炉火！', c: ['bossIn'] },
    { s: '铁花照亮新一年！', c: ['win'] },
    { s: '红红火火，越打越旺！', c: ['any'] },
    { s: '热热闹闹，年味十足！', c: ['any'] },
  ],
  chef: [
    { s: '起锅烧油，开整！', c: ['start'] },
    { s: '大菜上桌，拿下！', c: ['bossKill'] },
    { s: '哎哟，盐放多了！', c: ['low'] },
    { s: '嗯！这火候正好！', c: ['eat'] },
    { s: '猛火爆炒，走一个！', c: ['ult'] },
    { s: '一锅端，光盘行动！', c: ['many'] },
    { s: '年兽？正好缺人试菜！', c: ['bossIn'] },
    { s: '菜齐了，大家吃好！', c: ['win'] },
    { s: '颠勺全靠腕子活！', c: ['any'] },
    { s: '年年有余，顿顿有鱼！', c: ['any'] },
  ],
  cub: [
    { s: '我不吓人，我守岁！', c: ['start'] },
    { s: '嘿嘿，我也挺厉害！', c: ['bossKill'] },
    { s: '呜……抱抱就好了！', c: ['low'] },
    { s: '过年的饭真香！', c: ['eat'] },
    { s: '看我学狮子，嗷！', c: ['ult'] },
    { s: '别跑呀，一起玩嘛！', c: ['many'] },
    { s: '咦，是爷爷来了！', c: ['bossIn'] },
    { s: '爷爷慢走，常回家！', c: ['win'] },
    { s: '灯笼红红，我捂着眼！', c: ['any'] },
    { s: '大家过年都要好好的！', c: ['any'] },
  ],
};

export const quipCount: Record<string, number> = {};

const quipPool = (cat: string) =>
  (QUIP_LINES[P.ch] || []).filter(q => q.c.includes(cat) || q.c.includes('any')).map(q => q.s);

function quipSay(cat: string) {
  const pool = quipPool(cat);
  if (!pool.length) return;
  const key = P.ch + '|' + cat,
    n = quipCount[key] || 0;
  quipCount[key] = n + 1;
  P.quip = { s: pool[n % pool.length], t: T };
  P.quipAt = T;
}

// 没轮到就算了，不排队，免得过了场合才冒出来
export function quipTrigger(cat: string) {
  if (!P || !QUIP_LINES[P.ch]) return;
  const seen = P.quipSeen || (P.quipSeen = {}),
    now = T - (P.quipAt ?? -1e9),
    urgent = QUIP_URGENT.includes(cat);
  if (now < (urgent ? QUIP_LIFE + 1 : QUIP_GAP) || T - (seen[cat] ?? -1e9) < QUIP_AGAIN) return;
  seen[cat] = T;
  quipSay(cat);
}

export function quipTick() {
  if (P.quip && T - P.quip.t > QUIP_LIFE) P.quip = null;
}

export function quipDraw(sz = 1) {
  const q = P.quip;
  if (!q) return;
  const life = T - q.t;
  if (life > QUIP_LIFE) {
    P.quip = null;
    return;
  }
  const alpha = Math.min(1, life * 8, (QUIP_LIFE - life) * 4);
  if (alpha <= 0) return;
  const bx = P.x,
    base = P.y - 66 * sz,
    h = 24;
  g.save();
  g.globalAlpha = alpha;
  g.font = '700 13px system-ui,"Microsoft YaHei",sans-serif';
  const mw = g.measureText(q.s).width,
    w = Math.min(190, (Number.isFinite(mw) ? mw : q.s.length * 13) + 18);
  g.fillStyle = PAPER;
  g.strokeStyle = RED;
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(bx - w / 2, base - h, w, h, 10);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(bx - 6, base);
  g.lineTo(bx, base + 7);
  g.lineTo(bx + 6, base);
  g.closePath();
  g.fillStyle = PAPER;
  g.fill();
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(q.s, bx, base - h / 2 + 1);
  g.restore();
}
