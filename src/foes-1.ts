// 胆小鬼、倒霉鬼、赌鬼、酒鬼、瞌睡鬼、小气鬼，还有 5:30 的小鬼结伴：规则。画面在 foes-1-draw.ts，数值和文案在 foes-data.ts，接入在 foes.ts。
import type { FoeRule } from './foes';

export const foes1 = (): Record<string, FoeRule> => ({});
// 5:30 小鬼结伴，由 threat('gang') 调用
export function foeGang() {}
