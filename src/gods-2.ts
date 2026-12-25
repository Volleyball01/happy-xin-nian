// 孙悟空、孟婆、阎王、太上老君：规则。画面在 gods-2-draw.ts，数值和文案在 gods-data.ts，接入在 gods.ts。
import { P } from './state';
import { GD } from './gods-data';
import type { GodRule } from './gods';

// 倒下的那一下由 ouch() 调用：手里有宽限就先不判输
export const yanSave = (): boolean => false;
export const gods2 = (): Record<string, GodRule> => ({
  wukong: { start: () => {} },
  mengpo: { start: () => {} },
  yanwang: {
    can: () => !P.dm,
    sec: GD.yanwang.sec,
    start: () => {},
  },
  laojun: { start: () => {} },
});
