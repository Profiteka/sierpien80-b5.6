import type { CrowdOptions } from '../../people/crowd.ts';
import { COLORS } from '../palette.ts';
import { createDawnLight } from '../yard/dawn.ts';
import { SUNLIGHT } from '../yard/sun.ts';

/** Światło i cienie ludzi na dole. Wzorów tkanin nie rysujemy, bo do najbliższych osób jest prawie pięćdziesiąt metrów. */
export function yardLighting(casts: (person: number) => boolean = () => true): CrowdOptions {
  return {
    light: createDawnLight(),
    isPatterned: false,
    shadow: { kind: 'sun', direction: SUNLIGHT, color: COLORS.personShade, casts },
  };
}
