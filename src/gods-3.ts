// 雷公电母、龙王、土地公、福禄寿：规则。画面在 gods-3-draw.ts，数值和文案在 gods-data.ts，接入在 gods.ts。
import { P } from './state';
import { GD } from './gods-data';
import type { GodRule } from './gods';

export const gods3 = (): Record<string, GodRule> => ({
  leigong: { start: () => {} },
  longwang: { start: () => {} },
  tudi: { start: () => {} },
  fulushou: { start: () => {} },
});
