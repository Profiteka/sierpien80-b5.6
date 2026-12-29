import { Vector3 } from 'three';
import type { Point2, Point3, SolidBuilder } from '../../solidBuilder.ts';
import { COLORS } from '../palette.ts';
import { addBolts } from './bolts.ts';
import {
  BACK_M,
  type CabSolids,
  FLOOR_CORNERS,
  type Pane,
  ROOF_M,
  SIDE_GLASS_END_M,
  SILL_M,
  WALL_PANES,
  WALL_X_M,
  WINDOW_CORNERS,
} from './plan.ts';

/** Połowa grubości ramy, która zasłania brzeg szyby. */
const FRAME_HALF_M = 0.024;
/** Ścięcie narożników szyby i szerokość gumowej uszczelki. */
const CUT_M = 0.07;
const SEAL_M = 0.017;

/** Ramy okien według R2: słupki, parapet, skośne ramy dolnych szyb, uszczelki i śruby. */
export function addWindows(solids: CabSolids): void {
  const { painted } = solids;
  const [side, front] = WINDOW_CORNERS;
  painted.beam([-front[0], SILL_M, front[1]], [front[0], SILL_M, front[1]], 0.055, COLORS.cabFrame);
  for (const half of [-1, 1]) {
    addFrames(painted, half);
    addHandrail(solids, half);
    const inwards = (z: number, y: number): Point3 => [half * (side[0] - 0.034), y, z];
    addBolts(painted, [inwards(side[1], 0.82), inwards(side[1], 1.4), inwards(side[1], 1.98)], [-half, 0, 0]);
    const forwards = (x: number, y: number): Point3 => [half * x, y, front[1] + 0.034];
    addBolts(painted, [forwards(front[0], 0.75), forwards(front[0], 1.4), forwards(front[0], 1.98), forwards(0.2, SILL_M)], [0, 0, 1]);
  }
  WALL_PANES.forEach((pane) => addSeal(solids, pane));
}

/** Słupki, parapet i ramy dolnych szyb po jednej stronie. */
function addFrames(solid: SolidBuilder, half: number): void {
  const { cabFrame } = COLORS;
  const at = ([x, z]: Point2, y: number): Point3 => [half * x, y, z];
  const [side, front] = WINDOW_CORNERS;
  const wall: Point2 = [WALL_X_M, SIDE_GLASS_END_M];
  solid
    .beam(at(front, SILL_M), at(side, SILL_M), 0.055, cabFrame)
    .beam(at(side, SILL_M), at([WALL_X_M, BACK_M], SILL_M), 0.055, cabFrame)
    .beam(at(wall, SILL_M), at(wall, ROOF_M), 0.075, cabFrame);
  WINDOW_CORNERS.forEach((place, index) => {
    solid
      .beam(at(place, SILL_M - 0.02), at(place, ROOF_M), 0.065, cabFrame)
      .beam(at(FLOOR_CORNERS[index], 0), at(place, SILL_M), 0.055, cabFrame);
  });
}

/** Poręcz przy oknie, jak na R2. */
function addHandrail({ plain }: CabSolids, half: number): void {
  const at = (x: number, y: number, z: number): Point3 => [half * x, y, z];
  plain
    .rod(at(1.06, 0.78, 0.2), at(1.06, 0.78, -0.36), 0.014, COLORS.rail)
    .rod(at(1.06, 0.78, 0.2), at(1.12, 0.7, 0.2), 0.012, COLORS.rail)
    .rod(at(1.06, 0.78, -0.36), at(1.12, 0.7, -0.36), 0.012, COLORS.rail);
}

/** Gumowa uszczelka szyby ze ściętymi narożnikami. Każde ścięcie wypełnia trójkątna blacha. */
function addSeal({ painted, plain }: CabSolids, pane: Pane): void {
  const opening = inset(pane.map((corner) => new Vector3(...corner)), FRAME_HALF_M);
  const outer = cutCorners(opening, CUT_M);
  // Pas ma tę samą szerokość na bokach i na ścięciach.
  const inner = cutCorners(inset(opening, SEAL_M), CUT_M - (2 - Math.SQRT2) * SEAL_M);
  opening.forEach((corner, i) => {
    painted.facet([corner, outer[2 * i + 1], outer[2 * i]].map(toPoint), COLORS.cabFrame);
  });
  plain.strip(outer.map(toPoint), inner.map(toPoint), COLORS.rubber);
}

/** Obrys zmniejszony o tyle samo z każdej strony. */
function inset(ring: readonly Vector3[], byM: number): Vector3[] {
  return ring.map((corner, i) => {
    const [back, ahead] = edgesAt(ring, i);
    const turn = back.clone().cross(ahead).length();
    return corner.clone().addScaledVector(back.add(ahead), byM / turn);
  });
}

/** Dwa punkty zamiast każdego narożnika. */
function cutCorners(ring: readonly Vector3[], byM: number): Vector3[] {
  return ring.flatMap((corner, i) => edgesAt(ring, i).map((edge) => corner.clone().addScaledVector(edge, byM)));
}

/** Kierunki krawędzi od narożnika do poprzedniego i do następnego. */
function edgesAt(ring: readonly Vector3[], i: number): [back: Vector3, ahead: Vector3] {
  const towards = (other: number) => ring[(other + ring.length) % ring.length].clone().sub(ring[i]).normalize();
  return [towards(i - 1), towards(i + 1)];
}

function toPoint({ x, y, z }: Vector3): Point3 {
  return [x, y, z];
}
