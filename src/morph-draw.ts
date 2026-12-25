// 变身的绘制入口：分给各角色。由 roles-draw.ts 调用。
import { P } from './state';
import { lionGround, lionTop } from './morph-lion-draw';
import { stiltsGround, stiltsTop } from './morph-stilts-draw';
import { smithGround, smithTop } from './morph-smith-draw';
import { chefGroundM, chefTopM } from './morph-chef-draw';
import { cubGroundM, cubTopM } from './morph-cub-draw';

const art = (k: string) =>
  ({
    lion: [lionGround, lionTop],
    stilts: [stiltsGround, stiltsTop],
    smith: [smithGround, smithTop],
    chef: [chefGroundM, chefTopM],
    cub: [cubGroundM, cubTopM],
  })[k];
export function morphGround(sz: number) {
  if (P.mph?.on) art(P.mph.k)[0](P.mph, sz);
}
export function morphTop(sz: number) {
  if (P.mph?.on) art(P.mph.k)[1](P.mph, sz);
}
