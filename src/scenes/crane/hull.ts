import type { Point2 } from '../solidBuilder.ts';

/**
 * Przekrój kadłuba otwartego od góry: płaskie dno, zaokrąglone obło i pionowe burty o podanej grubości.
 * Zero jest w środku spodu. Ten sam kształt mają sekcja na haku i statek na pochylni.
 */
export function openHull(width: number, height: number, wall: number): Point2[] {
  const half = width / 2;
  const outer: Point2[] = [
    [half, height],
    [half, height * 0.38],
    [half - width * 0.05, height * 0.15],
    [half - width * 0.2, 0],
  ];
  const inner: Point2[] = outer.map(([x, y]) => [Math.max(0.01, x - wall), Math.max(y, wall)]);
  const mirrored = (points: Point2[]): Point2[] => points.map(([x, y]) => [-x, y]);
  return [...outer, ...mirrored(outer).reverse(), ...mirrored(inner), ...inner.toReversed()];
}
