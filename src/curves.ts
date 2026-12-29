import type { Point3 } from './scenes/solidBuilder.ts';

/** Wartość pośrednia: zero to `from`, a jedynka to `to`. */
export function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

export function mixPoint(from: Point3, to: Point3, share: number): Point3 {
  return [mix(from[0], to[0], share), mix(from[1], to[1], share), mix(from[2], to[2], share)];
}

/** Łagodne przejście od 0 do 1, gdy `value` rośnie od `from` do `to`. */
export function smooth(from: number, to: number, value: number): number {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
}

/** Gładka krzywa przez podane punkty, bez wychodzenia poza sąsiednie wartości. */
export function through(points: readonly (readonly [at: number, value: number])[], at: number): number {
  const next = Math.min(points.length - 1, Math.max(1, points.findIndex(([x]) => x >= at)));
  const [[x0, y0], [x1, y1]] = [points[next - 1], points[next]];
  const slope = (y1 - y0) / (x1 - x0);
  const tangent = (index: number) => {
    const [before, here, after] = [points[index - 1], points[index], points[index + 1]];
    if (!before || !after) {
      return slope;
    }
    const [into, out] = [(here[1] - before[1]) / (here[0] - before[0]), (after[1] - here[1]) / (after[0] - here[0])];
    return into * out <= 0 ? 0 : (2 * into * out) / (into + out);
  };
  const widthM = x1 - x0;
  return hermite((at - x0) / widthM, y0, tangent(next - 1) * widthM, y1, tangent(next) * widthM);
}

/** Krzywa od `from` do `to` o podanych prędkościach na końcach. */
export function hermite(share: number, from: number, fromSpeed: number, to: number, toSpeed: number): number {
  const [s2, s3] = [share * share, share ** 3];
  return (2 * s3 - 3 * s2 + 1) * from + (s3 - 2 * s2 + share) * fromSpeed + (3 * s2 - 2 * s3) * to + (s3 - s2) * toSpeed;
}
