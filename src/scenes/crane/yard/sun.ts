import { type BufferGeometry, Matrix4, Vector3 } from '@iwsdk/core';
import type { Point3 } from '../../solidBuilder.ts';
import { CAB, SPACE } from '../craneState.ts';
import { around } from './polar.ts';

/** Wysokość oczu siedzącego gracza nad ziemią. Pod to miejsce malujemy odblaski. */
export const EYES_ABOVE_GROUND_M = CAB.podloga_nad_ziemia_m + 1.2;

/** Światło pada stromiej, niż stoi tarcza słońca. Inaczej ziemia byłaby prawie cała w cieniu. */
const LIGHT_HEIGHT_DEG = 19;
const LIGHT_RISE = Math.tan((LIGHT_HEIGHT_DEG * Math.PI) / 180);

/** Kierunek od sceny do słońca, które oświetla przedmioty. */
export const TOWARDS_SUN: Point3 = around(1, SPACE.slonce.kat_deg, LIGHT_RISE);
/** Kierunek, w którym biegnie światło i w którym kładą się cienie. */
export const SUNLIGHT: Point3 = [-TOWARDS_SUN[0], -TOWARDS_SUN[1], -TOWARDS_SUN[2]];

/** Stawia płaski kształt w podanym miejscu stoczni, przodem do oczu gracza. */
export function facePlayer(shape: BufferGeometry, place: Point3): BufferGeometry {
  const eyes = new Vector3(0, EYES_ABOVE_GROUND_M, -CAB.przed_osia_zurawia_m);
  const target = new Vector3(...place);
  return shape.applyMatrix4(new Matrix4().lookAt(eyes, target, new Vector3(0, 1, 0)).setPosition(target));
}
