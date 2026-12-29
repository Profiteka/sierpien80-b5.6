import type { Point3, SolidBuilder } from '../../solidBuilder.ts';
import { COLORS } from '../palette.ts';

const HEIGHT_M = 0.007;

/** Sześciokątne łby śrub, które wystają w podaną stronę. */
export function addBolts(solid: SolidBuilder, places: readonly Point3[], [x, y, z]: Point3, radiusM = 0.0115): void {
  for (const place of places) {
    solid.rod(place, [place[0] + x * HEIGHT_M, place[1] + y * HEIGHT_M, place[2] + z * HEIGHT_M], radiusM, COLORS.cabBolt, 6);
  }
}
