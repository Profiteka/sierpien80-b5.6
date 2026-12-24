import type { Point3 } from '../../solidBuilder.ts';

/** Punkt w podanej odległości od osi żurawia. Kąt od kierunku bramy, dodatni w lewo. */
export function around(radiusM: number, angleDeg: number, heightM = 0): Point3 {
  const angle = (angleDeg * Math.PI) / 180;
  return [-Math.sin(angle) * radiusM, heightM, -Math.cos(angle) * radiusM];
}
