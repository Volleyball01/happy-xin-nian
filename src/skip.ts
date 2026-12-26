// 跳过跨年演出、天亮和元宵巡游：点“跳过”按钮，或者按住空格（回车）一会儿。点别处、按一下空格都不跳，免得误触
import { mode, P } from './state';
import { $, touch } from './dom';
import { FIN, finaleSkip } from './finale';
import { LANTERN, lfOn, lfSkip } from './lantern';

export const SKIP = { hold: 1 }; // 要按住几秒
let since = 0; // 从什么时候开始按住的（毫秒），0 是没按

const showing = () => mode === 'play' && (lfOn() || P?.winT > 0);
// 开头一小会儿不给跳，免得正在连按的人按到
const ready = () => showing() && (lfOn() ? P.lf.t >= LANTERN.skipAfter : P.show?.t >= FIN.skipAfter);

// 返回 true 表示这一下归演出管，别再当翻滚
export function skipDown(now = performance.now()) {
  if (!showing()) return false;
  if (ready()) since = now;
  return true;
}
export const skipUp = () => void (since = 0);
export function skipGo() {
  since = 0;
  if (ready()) lfSkip(true) || finaleSkip(true);
}
// 每帧一次：按钮出不出来、按住的进度
export function skipTick(now = performance.now()) {
  const on = ready(),
    b = $('skip');
  if (!on) since = 0;
  b.hidden = !on;
  if (!on) return;
  const q = since ? Math.min(1, (now - since) / 1000 / SKIP.hold) : 0;
  $('skipf').style.width = q * 100 + '%';
  $('skipk').hidden = touch;
  if (q >= 1) skipGo();
}
