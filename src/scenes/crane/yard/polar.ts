import type { Point3 } from '../../solidBuilder.ts';
import { YARD_ORIGIN_M } from '../craneState.ts';

/** Punkt w podanej odległości od osi żurawia. Kąt od kierunku bramy, dodatni w lewo. */
export function around(radiusM: number, angleDeg: number, heightM = 0): Point3 {
  const angle = (angleDeg * Math.PI) / 180;
  return [-Math.sin(angle) * radiusM, heightM, -Math.cos(angle) * radiusM];
}

/** Zamienia położenie w stoczni na układ gracza. */
export function inPlayerSpace([x, y, z]: Point3): Point3 {
  return [x + YARD_ORIGIN_M[0], y + YARD_ORIGIN_M[1], z + YARD_ORIGIN_M[2]];
}
