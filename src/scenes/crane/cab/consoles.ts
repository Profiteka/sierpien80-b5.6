import type { Point3 } from '../../solidBuilder.ts';
import { CAB } from '../craneState.ts';
import { COLORS } from '../palette.ts';
import { addBolts } from './bolts.ts';
import { type CabSolids, leverSignPlace } from './plan.ts';

/** Górna krawędź skrzynki z zegarami. */
const CASE_TOP_M = 0.84;
/** Wskazania dwóch zegarów w radianach. */
const NEEDLES = [0.7, 2.3] as const;

/** Pulpit z podstawą dźwigni, dwoma przyciskami i pochyłą ścianką z zegarami od strony okna. */
export function addConsole(solids: CabSolids, side: number): void {
  const { painted, plain } = solids;
  const { cabPanel, cabFrame, cabDark, rubber, steel } = COLORS;
  const [leverX, top, leverZ] = side < 0 ? CAB.dzwignia_obrotu_m : CAB.dzwignia_haka_m;
  const at = (x: number, y: number, z: number): Point3 => [side * x, y, z];
  painted
    .box([0.28, top - 0.02, 0.74], at(0.4, top / 2, 0.03), cabPanel)
    .box([0.3, 0.02, 0.76], at(0.4, top - 0.01, 0.03), cabFrame)
    .box([0.17, 0.008, 0.19], [leverX, top + 0.004, leverZ + 0.01], cabDark)
    .prism(
      [[0.55, 0], [0.92, 0], [0.92, CASE_TOP_M], [0.76, CASE_TOP_M], [0.55, top + 0.02]].map(([x, y]) => [side * x, y] as const),
      0.62,
      [0, 0, -0.32],
      cabPanel,
    );
  plain
    .box([0.1, 0.035, 0.1], [leverX, top + 0.022, leverZ], rubber)
    .box([0.066, 0.035, 0.066], [leverX, top + 0.052, leverZ], rubber)
    .rod(at(0.35, top, 0.02), at(0.35, top + 0.02, 0.02), 0.02, steel, 12)
    .rod(at(0.35, top, 0.1), at(0.35, top + 0.02, 0.1), 0.02, steel, 12);
  addBolts(painted, square([leverX, top + 0.008, leverZ + 0.01], 0.07, 0.08), [0, 1, 0], 0.008);
  addBolts(painted, square(at(0.4, top, 0.03), 0.132, 0.36), [0, 1, 0], 0.009);
  addGauges(solids, side, top);

  const [signX, signY, signZ] = leverSignPlace(side);
  plain.rod([signX, 0.8, -0.3], [signX, signY - 0.02, signZ - 0.012], 0.009, steel);
}

/** Zegary leżą na pochyłej ściance zwróconej do operatora. */
function addGauges({ painted, plain }: CabSolids, side: number, top: number): void {
  const { rubber, dial, steel } = COLORS;
  const rise = CASE_TOP_M - top - 0.02;
  const slope = Math.hypot(rise, 0.21);
  const [nx, ny] = [-rise / slope, 0.21 / slope];
  const [x, y] = [0.655, (CASE_TOP_M + 0.02 + top) / 2];
  /** Punkt na ściance: w prawo i w górę od jej środka, a potem w stronę operatora. */
  const face = (right: number, up: number, out: number): Point3 => [side * (x + nx * out + ny * up), y + ny * out - nx * up, right];
  NEEDLES.forEach((needle, index) => {
    const middle = [-0.18, 0.06][index];
    const onDial = (angle: number, reach: number, out: number) => face(middle + Math.cos(angle) * reach, Math.sin(angle) * reach, out);
    plain
      .rod(face(middle, 0, 0), face(middle, 0, 0.012), 0.092, rubber, 24)
      .rod(face(middle, 0, 0), face(middle, 0, 0.016), 0.078, dial, 24)
      .beam(face(middle, 0, 0.02), onDial(needle, 0.055, 0.02), 0.007, rubber)
      .rod(face(middle, 0, 0.012), face(middle, 0, 0.026), 0.01, steel, 10);
    for (let mark = 0; mark < 7; mark++) {
      const angle = -0.6 + (mark * (Math.PI + 1.2)) / 6;
      plain.beam(onDial(angle, 0.058, 0.0165), onDial(angle, 0.07, 0.0165), 0.004, rubber);
    }
  });
  const corners = [-0.295, 0.275].flatMap((right) => [-0.1, 0.1].map((up) => face(right, up, 0)));
  addBolts(painted, corners, [side * nx, ny, 0], 0.009);
}

/** Cztery rogi leżącego prostokąta. */
function square([x, y, z]: Point3, halfWidthM: number, halfLengthM: number): Point3[] {
  return [-1, 1].flatMap((right) => [-1, 1].map((back): Point3 => [x + right * halfWidthM, y, z + back * halfLengthM]));
}
