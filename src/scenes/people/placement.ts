import type { Point3 } from '../solidBuilder.ts';

/** Gdzie stoi człowiek i w którą stronę patrzy. Zwrot w radianach, zero to strona +Z, a plus to jego lewa. */
export interface Placement {
  x: number;
  z: number;
  floorM: number;
  facing: number;
  scale: number;
}

/** Punkt podany w układzie człowieka: +X to jego lewa strona, +Z to przód. */
export function toWorld({ x, z, floorM, facing, scale }: Placement, [aside, up, ahead]: Point3): Point3 {
  const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
  return [x + (aside * cos + ahead * sin) * scale, floorM + up * scale, z + (ahead * cos - aside * sin) * scale];
}

export function toLocal({ x, z, floorM, facing, scale }: Placement, [atX, atY, atZ]: Point3): Point3 {
  const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
  const [dx, dz] = [(atX - x) / scale, (atZ - z) / scale];
  return [dx * cos - dz * sin, (atY - floorM) / scale, dx * sin + dz * cos];
}
