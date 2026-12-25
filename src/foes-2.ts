// 拜年僵尸、年糕怪、熊孩子、镜妖，还有 7:00 的百鬼夜行：规则。画面在 foes-2-draw.ts，数值和文案在 foes-data.ts，接入在 foes.ts。
import type { FoeRule } from './foes';

export const foes2 = (): Record<string, FoeRule> => ({});
// 7:00 百鬼夜行，由 threat('night') 调用；8:30 镜妖带队，由 threat('mirror') 调用
export function foeNight() {}
export function foeMirror() {}
