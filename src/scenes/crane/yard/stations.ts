import scena1 from '../../../../content/scena1.json' with { type: 'json' };
import { towards } from '../../people/journey.ts';
import type { Point2 } from '../../solidBuilder.ts';

export const STATIONS = scena1.ludzie.stanowiska;
export type Station = (typeof STATIONS)[number];

/** Połowa szerokości i połowa głębokości rzeczy, przy której ludzie pracują. Kształty rysuje `workpieces.ts`. */
export const WORKPIECE_HALF_M: Record<string, Point2> = {
  plyta: [1.7, 0.95],
  burta: [1.5, 0.8],
  belki: [1.9, 0.6],
  rusztowanie: [1.6, 0],
};

/** Środek spawarki względem środka stanowiska. */
export const WELDER_AT_M: Point2 = [WORKPIECE_HALF_M.burta[0] + 2.7, -0.6];

/** Zwrot stanowiska: jego bliższy bok jest od strony żurawia. */
export function stationFacing({ x_m, z_m, obrot_deg = 0 }: Station): number {
  return towards([x_m, z_m], [0, 0]) + (obrot_deg * Math.PI) / 180;
}

export function hasWelder({ zajecia }: Station): boolean {
  return zajecia.includes('spawanie');
}
