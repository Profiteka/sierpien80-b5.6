import type { Point2 } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { around } from './polar.ts';

const { nabrzeze: QUAY } = SPACE;

/** Dalej nie widać już końca lądu. */
export const FAR_M = 900;

/** Punkt na krawędzi nabrzeża przy pochylni, licząc od osi pochylni w prawo. */
function shore(alongM: number): Point2 {
  const [x, , z] = around(QUAY.od_osi_m, QUAY.kat_deg);
  const [dx, , dz] = around(1, QUAY.kat_deg - 90);
  return [x + dx * alongM, z + dz * alongM];
}

/** Nabrzeże jest prostopadłe do pochylni, a za halami skręca i biegnie w stronę bramy. */
export const SHORE_CORNER: Point2 = shore((QUAY.bok_x_m - shore(0)[0]) / (shore(1)[0] - shore(0)[0]));
export const SHORE_END: Point2 = shore(FAR_M);

/** Czy punkt leży na lądzie. */
export function isOnLand(x: number, z: number): boolean {
  if (z < SHORE_CORNER[1]) {
    return x < QUAY.bok_x_m;
  }
  const [dx, , dz] = around(1, QUAY.kat_deg);
  return x * dx + z * dz < QUAY.od_osi_m;
}
