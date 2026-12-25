// 月老、门神、哪吒、二郎神：规则。画面在 gods-1-draw.ts，数值和文案在 gods-data.ts，接入在 gods.ts。
import { P } from './state';
import { GD } from './gods-data';
import type { GodRule } from './gods';

export const gods1 = (): Record<string, GodRule> => ({
  yuelao: { start: () => {} },
  menshen: { start: () => {} },
  nezha: { start: () => {} },
  erlang: { start: () => {} },
});
