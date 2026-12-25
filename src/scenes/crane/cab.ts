import type { Mesh } from '@iwsdk/core';
import { type Point2, type Point3, SolidBuilder } from '../solidBuilder.ts';
import { CAB } from './craneState.ts';
import { COLORS } from './palette.ts';

const SILL = 0.66;
const ROOF = 2.12;
const BACK = 0.95;
/** Dalej do tyłu ściany boczne i dach są pełne, a bliżej okien przeszklone. */
const SIDE_GLASS_END = 0.25;
const ROOF_GLASS_END = -0.25;

/** Narożniki okien z prawej strony, od ściany do środka szyby czołowej. Lewa strona jest odbiciem. */
const WINDOW_CORNERS: readonly Point2[] = [
  [1.15, -0.5],
  [0.55, -1.25],
];
/** Krawędź podłogi pod tymi narożnikami. Skos odsłania ziemię tam, gdzie wędruje ładunek. */
const FLOOR_CORNERS: readonly Point2[] = [
  [1.12, -0.12],
  [0.34, -0.72],
];
const WALL_X = WINDOW_CORNERS[0][0];

/** Miejsce tabliczki z opisem dźwigni, na wsporniku obok niej. `side` to −1 z lewej i 1 z prawej. */
export function leverSignPlace(side: number): Point3 {
  return [side * 0.72, 0.92, -0.42];
}

/**
 * Kabina z miejsca operatora według R2: fotel, dwa pulpity z zegarami, ramy okien i dolne szyby,
 * przez które widać ładunek. Stoi w miejscu i daje stałe odniesienie w polu widzenia.
 */
export function createCab(): Mesh {
  const solid = new SolidBuilder();
  addFloor(solid);
  addWalls(solid);
  addRoof(solid);
  addSeat(solid);
  for (const side of [-1, 1]) {
    addWindowFrames(solid, side);
    addConsole(solid, side);
  }
  return solid.build();
}

function addFloor(solid: SolidBuilder): void {
  const { cabFrame, cabDark, cabFloor } = COLORS;
  const right: Point2[] = [[FLOOR_CORNERS[0][0], BACK], ...FLOOR_CORNERS];
  solid.slab([...right, ...mirror(right)], 0, 0.06, cabFloor);
  for (let z = -0.6; z < 0.8; z += 0.14) {
    // Listwy przeciwpoślizgowe kończą się tam, gdzie skos podłogi.
    const half = Math.min(1.05, 0.26 + (z - FLOOR_CORNERS[1][1]) * 1.3);
    solid.box([2 * half, 0.012, 0.03], [0, 0.004, z], cabDark);
  }
  const front = [...FLOOR_CORNERS, ...mirror(FLOOR_CORNERS)];
  front.slice(1).forEach(([x, z], index) => {
    const [fromX, fromZ] = front[index];
    solid.beam([fromX, 0, fromZ], [x, 0, z], 0.06, cabFrame);
  });
}

/** Słupki, parapet i skośne ramy dolnych szyb po jednej stronie. */
function addWindowFrames(solid: SolidBuilder, side: number): void {
  const { cabFrame, cabDark } = COLORS;
  const at = ([x, z]: Point2, y: number): Point3 => [side * x, y, z];
  const [corner, front] = WINDOW_CORNERS;
  const wall: Point2 = [WALL_X, SIDE_GLASS_END];
  solid
    .beam(at(front, SILL), at([-front[0], front[1]], SILL), 0.05, cabFrame)
    .beam(at(front, SILL), at(corner, SILL), 0.05, cabFrame)
    .beam(at(corner, SILL), at([WALL_X, BACK], SILL), 0.05, cabFrame)
    .beam(at(wall, SILL), at(wall, ROOF), 0.075, cabFrame);
  WINDOW_CORNERS.forEach((place, index) => {
    solid
      .beam(at(place, SILL - 0.02), at(place, ROOF), 0.065, cabFrame)
      .beam(at(FLOOR_CORNERS[index], 0), at(place, SILL), 0.05, cabFrame);
  });
  // Poręcz przy oknie, jak na R2.
  solid
    .rod(at([1.06, 0.2], 0.78), at([1.06, -0.36], 0.78), 0.014, cabDark)
    .rod(at([1.06, 0.2], 0.78), at([1.12, 0.2], 0.7), 0.012, cabDark)
    .rod(at([1.06, -0.36], 0.78), at([1.12, -0.36], 0.7), 0.012, cabDark);
}

function addWalls(solid: SolidBuilder): void {
  const { cabPanel, cabFrame, cabDark, cabRust } = COLORS;
  solid.box([2 * WALL_X, ROOF, 0.06], [0, ROOF / 2, BACK + 0.03], cabPanel);
  for (const x of [-0.62, 0, 0.62]) {
    solid.box([0.05, ROOF, 0.03], [x, ROOF / 2, BACK - 0.015], cabFrame);
  }
  for (const side of [-1, 1]) {
    const x = side * WALL_X;
    // Dolna ściana kończy się skosem pod oknem, więc leży w płaszczyźnie obróconej o 90 stopni.
    solid.group([x, 0, 0], 90, () => {
      solid.prism([[-BACK, 0], [0.12, 0], [0.5, SILL], [-BACK, SILL]], 0.05, [0, 0, -0.025], cabPanel);
    });
    solid
      .box([0.05, ROOF - SILL, BACK - SIDE_GLASS_END], [x, (ROOF + SILL) / 2, (BACK + SIDE_GLASS_END) / 2], cabPanel)
      .box([0.02, 0.34, 0.3], [x - side * 0.03, 1.5, 0.62], cabDark)
      .box([0.012, 0.16, 0.2], [x - side * 0.034, 0.16, 0.5], cabRust)
      .box([0.012, 0.09, 0.3], [x - side * 0.034, 0.1, 0.25], cabRust);
  }
}

function addRoof(solid: SolidBuilder): void {
  const { cabFrame, cabPanel } = COLORS;
  solid.box([2 * WALL_X + 0.1, 0.06, BACK - ROOF_GLASS_END + 0.1], [0, ROOF + 0.03, (BACK + ROOF_GLASS_END) / 2], cabPanel);
  const edge: Point2[] = [[WALL_X, BACK], ...WINDOW_CORNERS];
  const outline = [...edge, ...mirror(edge)];
  outline.slice(1).forEach(([x, z], index) => {
    const [fromX, fromZ] = outline[index];
    solid.beam([fromX, ROOF, fromZ], [x, ROOF, z], 0.09, cabFrame);
  });
  solid.beam([-WALL_X, ROOF, ROOF_GLASS_END], [WALL_X, ROOF, ROOF_GLASS_END], 0.09, cabFrame);
  for (const x of [-0.38, 0.38]) {
    solid.beam([x, ROOF, ROOF_GLASS_END], [x, ROOF, WINDOW_CORNERS[1][1]], 0.05, cabFrame);
  }
}

function addSeat(solid: SolidBuilder): void {
  const { seat, steel } = COLORS;
  solid
    .box([0.46, 0.1, 0.5], [0, 0.42, 0.14], seat)
    .box([0.46, 0.64, 0.1], [0, 0.8, 0.44], seat)
    .box([0.14, 0.38, 0.14], [0, 0.19, 0.14], steel);
}

/** Pulpit z podstawą dźwigni, dwoma przyciskami i pochyłą ścianką z zegarami od strony okna. */
function addConsole(solid: SolidBuilder, side: number): void {
  const { cabPanel, cabFrame, cabDark, rubber, dial, steel } = COLORS;
  const [leverX, top, leverZ] = side < 0 ? CAB.dzwignia_obrotu_m : CAB.dzwignia_haka_m;
  const at = (x: number, y: number, z: number): Point3 => [side * x, y, z];
  solid
    .box([0.28, top - 0.02, 0.74], at(0.4, top / 2, 0.03), cabPanel)
    .box([0.3, 0.02, 0.76], at(0.4, top - 0.01, 0.03), cabFrame)
    .box([0.13, 0.012, 0.15], [leverX, top + 0.006, leverZ + 0.01], cabDark)
    .box([0.1, 0.035, 0.1], [leverX, top + 0.025, leverZ], rubber)
    .box([0.066, 0.035, 0.066], [leverX, top + 0.055, leverZ], rubber)
    .rod(at(0.35, top, 0.02), at(0.35, top + 0.02, 0.02), 0.02, cabDark, 12)
    .rod(at(0.35, top, 0.1), at(0.35, top + 0.02, 0.1), 0.02, cabDark, 12)
    .prism(
      [[0.55, 0], [0.92, 0], [0.92, 0.84], [0.76, 0.84], [0.55, top + 0.02]].map(([x, y]) => [side * x, y] as const),
      0.62,
      [0, 0, -0.32],
      cabPanel,
    );
  // Zegary leżą na pochyłej ściance zwróconej do operatora.
  const rise = 0.84 - top - 0.02;
  const slope = Math.hypot(rise, 0.21);
  const [nx, ny] = [-rise / slope, 0.21 / slope];
  for (const [index, z] of [-0.18, 0.06].entries()) {
    const [x, y] = [0.655, (0.86 + top) / 2];
    const face = (right: number, up: number, out: number): Point3 =>
      at(x + nx * out + ny * up, y + ny * out - nx * up, z + right);
    const needle = [0.7, 2.3][index];
    solid
      .rod(face(0, 0, 0), face(0, 0, 0.012), 0.092, rubber, 24)
      .rod(face(0, 0, 0), face(0, 0, 0.016), 0.078, dial, 24)
      .beam(face(0, 0, 0.02), face(Math.cos(needle) * 0.055, Math.sin(needle) * 0.055, 0.02), 0.007, rubber)
      .rod(face(0, 0, 0.012), face(0, 0, 0.026), 0.01, steel, 10);
    for (let mark = 0; mark < 7; mark++) {
      const angle = -0.6 + (mark * (Math.PI + 1.2)) / 6;
      solid.beam(
        face(Math.cos(angle) * 0.058, Math.sin(angle) * 0.058, 0.0165),
        face(Math.cos(angle) * 0.07, Math.sin(angle) * 0.07, 0.0165),
        0.004,
        rubber,
      );
    }
  }
  const [signX, signY, signZ] = leverSignPlace(side);
  solid.rod([signX, 0.8, -0.3], [signX, signY - 0.02, signZ - 0.012], 0.009, steel);
}

/** Te same punkty po lewej stronie, w odwrotnej kolejności, żeby obrys się zamknął. */
function mirror(points: readonly Point2[]): Point2[] {
  return points.map(([x, z]) => [-x, z] as const).reverse();
}
