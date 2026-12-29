import { Mesh, MeshBasicMaterial, type Object3D } from 'three';
import { type Point2, type Point3, SolidBuilder } from '../../solidBuilder.ts';
import { StillGroup } from '../../stillGroup.ts';
import { keepFacing, subdivide } from '../../triangles.ts';
import { mapSurface } from '../../surfaceMap.ts';
import { COLORS } from '../palette.ts';
import { addBolts } from './bolts.ts';
import { addConsole } from './consoles.ts';
import { bakeDaylight } from './daylight.ts';
import {
  BACK_M,
  type CabSolids,
  FLOOR_CORNERS,
  mirror,
  ROOF_GLASS_END_M,
  ROOF_M,
  SIDE_GLASS_END_M,
  SILL_M,
  WALL_X_M,
  WINDOW_CORNERS,
} from './plan.ts';
import { addWindows } from './windows.ts';
import { createWornPaint, PAINT_TILE_M } from './wornPaint.ts';

/** Największy bok trójkąta. Światło liczy się w narożnikach, więc na dużych ścianach musi ich być więcej. */
const EDGE_M = 0.22;
/** Tu może być głowa gracza. Ścian, które z tego obszaru widać tylko od tyłu, nie ma po co rysować. */
const HEAD_ROOM_M = { x: [-0.7, 0.7], y: [0.6, 1.9], z: [-0.9, 0.7] } as const;

/**
 * Kabina z miejsca operatora według R2: fotel, dwa pulpity z zegarami, ramy okien i dolne szyby,
 * przez które widać ładunek. Stoi w miejscu i daje stałe odniesienie w polu widzenia.
 */
export function createCab(): Object3D {
  const { painted, plain } = buildCab();
  const paintedShape = subdivide(keepFacing(painted.buildGeometry(), HEAD_ROOM_M), EDGE_M);
  const plainShape = keepFacing(plain.buildGeometry(), HEAD_ROOM_M);
  mapSurface(paintedShape, PAINT_TILE_M);
  bakeDaylight(paintedShape);
  bakeDaylight(plainShape);
  const cab = new StillGroup();
  cab.add(new Mesh(paintedShape, createWornPaint()), new Mesh(plainShape, new MeshBasicMaterial({ vertexColors: true })));
  return cab;
}

/** Same bryły, w kolorach bez światła. */
export function buildCab(): CabSolids {
  const solids: CabSolids = { painted: new SolidBuilder(), plain: new SolidBuilder() };
  addFloor(solids);
  addWalls(solids);
  addDoor(solids);
  addRoof(solids);
  addSeat(solids);
  addWindows(solids);
  addConsole(solids, -1);
  addConsole(solids, 1);
  return solids;
}

function addFloor({ painted }: CabSolids): void {
  const { cabFrame, cabDark, cabFloor } = COLORS;
  const [side, front] = FLOOR_CORNERS;
  const right: Point2[] = [[WALL_X_M, BACK_M], [WALL_X_M, side[1]], side, front];
  painted.slab([...right, ...mirror(right)], 0, 0.06, cabFloor);
  for (let z = -0.6; z < 0.8; z += 0.14) {
    // Listwy przeciwpoślizgowe kończą się tam, gdzie skos podłogi.
    const half = Math.min(1.05, 0.26 + (z - front[1]) * 1.3);
    painted.box([2 * half, 0.012, 0.03], [0, 0.004, z], cabDark);
  }
  const edge = [side, front, ...mirror([side, front])];
  edge.slice(1).forEach(([x, z], index) => {
    const [fromX, fromZ] = edge[index];
    painted.beam([fromX, 0, fromZ], [x, 0, z], 0.06, cabFrame);
  });
}

function addWalls({ painted, plain }: CabSolids): void {
  const { cabPanel, cabFrame, cabDark, rubber } = COLORS;
  painted.box([2 * WALL_X_M, ROOF_M, 0.06], [0, ROOF_M / 2, BACK_M + 0.03], cabPanel);
  for (const side of [-1, 1]) {
    const x = side * WALL_X_M;
    // Dolna ściana kończy się skosem pod oknem, więc leży w płaszczyźnie obróconej o 90 stopni.
    painted.group([x, 0, 0], 90, () => {
      painted.prism([[-BACK_M, 0], [0.12, 0], [0.5, SILL_M], [-BACK_M, SILL_M]], 0.05, [0, 0, -0.025], cabPanel);
    });
    const at = (inwardM: number, y: number, z: number): Point3 => [x - side * inwardM, y, z];
    painted
      .box([0.05, ROOF_M - SILL_M, BACK_M - SIDE_GLASS_END_M], [x, (ROOF_M + SILL_M) / 2, (BACK_M + SIDE_GLASS_END_M) / 2], cabPanel)
      .box([0.05, ROOF_M, 0.06], at(0.03, ROOF_M / 2, BACK_M - 0.03), cabFrame)
      // Skrzynka elektryczna z drzwiczkami.
      .box([0.09, 0.42, 0.34], at(0.06, 1.42, 0.6), cabFrame)
      .box([0.012, 0.37, 0.29], at(0.11, 1.42, 0.6), cabPanel);
    plain.box([0.02, 0.06, 0.016], at(0.12, 1.42, 0.49), rubber);
    const corners = [1.26, 1.58].flatMap((y) => [0.475, 0.725].map((z) => at(0.116, y, z)));
    addBolts(painted, corners, [-side, 0, 0], 0.008);
    painted.box([0.02, 0.04, 0.6], at(0.03, 1.02, 0.6), cabDark);
  }
}

/** Drzwi za plecami operatora: rama, skrzydło z oknem i klamka. */
function addDoor({ painted, plain }: CabSolids): void {
  const { cabPanel, cabFrame, rubber, steel } = COLORS;
  const [halfWidth, top] = [0.36, 1.92];
  for (const side of [-1, 1]) {
    painted.box([0.06, top, 0.04], [side * halfWidth, top / 2, BACK_M - 0.02], cabFrame);
    painted.box([0.05, ROOF_M, 0.03], [side * 0.8, ROOF_M / 2, BACK_M - 0.015], cabFrame);
    addBolts(painted, [0.3, 1, 1.7].map((y): Point3 => [side * halfWidth, y, BACK_M - 0.04]), [0, 0, -1]);
  }
  painted
    .box([2 * halfWidth + 0.06, 0.06, 0.04], [0, top, BACK_M - 0.02], cabFrame)
    .box([0.62, 0.62, 0.016], [0, 0.5, BACK_M - 0.008], cabPanel)
    .box([0.5, 0.54, 0.02], [0, 1.44, BACK_M - 0.01], cabFrame);
  plain
    .box([0.42, 0.46, 0.016], [0, 1.44, BACK_M - 0.014], COLORS.cabGlass)
    .rod([-0.26, 1.02, BACK_M - 0.01], [-0.26, 1.02, BACK_M - 0.05], 0.012, steel)
    .rod([-0.26, 1.02, BACK_M - 0.05], [-0.15, 1.02, BACK_M - 0.05], 0.011, steel)
    .box([0.03, 0.14, 0.012], [-0.26, 1.02, BACK_M - 0.006], rubber);
}

function addRoof({ painted, plain }: CabSolids): void {
  const { cabFrame, cabPanel, dial, steel } = COLORS;
  painted.box([2 * WALL_X_M + 0.1, 0.06, BACK_M - ROOF_GLASS_END_M + 0.1], [0, ROOF_M + 0.03, (BACK_M + ROOF_GLASS_END_M) / 2], cabPanel);
  const edge: Point2[] = [[WALL_X_M, BACK_M], ...WINDOW_CORNERS];
  const outline = [...edge, ...mirror(edge)];
  outline.slice(1).forEach(([x, z], index) => {
    const [fromX, fromZ] = outline[index];
    painted.beam([fromX, ROOF_M, fromZ], [x, ROOF_M, z], 0.09, cabFrame);
  });
  painted.beam([-WALL_X_M, ROOF_M, ROOF_GLASS_END_M], [WALL_X_M, ROOF_M, ROOF_GLASS_END_M], 0.09, cabFrame);
  addBolts(painted, [-0.9, -0.38, 0.38, 0.9].map((x): Point3 => [x, ROOF_M - 0.045, ROOF_GLASS_END_M]), [0, -1, 0]);
  for (const x of [-0.38, 0.38]) {
    painted
      .beam([x, ROOF_M, ROOF_GLASS_END_M], [x, ROOF_M, WINDOW_CORNERS[1][1]], 0.05, cabFrame)
      .box([0.05, 0.04, 1.1], [x, ROOF_M - 0.02, 0.35], cabFrame);
  }
  // Zgaszona lampa na suficie.
  plain
    .box([0.34, 0.03, 0.16], [0, ROOF_M - 0.015, 0.35], steel)
    .box([0.28, 0.03, 0.1], [0, ROOF_M - 0.04, 0.35], dial);
}

/** Fotel ze ściętymi rogami oparcia, obity wytartym skajem jak na R2. */
function addSeat({ plain }: CabSolids): void {
  const { seat, seatDark, seatWorn, steel } = COLORS;
  const back = (halfWidth: number, topM: number): Point2[] => {
    const right: Point2[] = [[halfWidth, 0.44], [halfWidth, topM - 0.09], [halfWidth - 0.08, topM]];
    return [...right, ...right.map(([x, y]): Point2 => [-x, y]).reverse()];
  };
  plain
    .box([0.46, 0.09, 0.5], [0, 0.425, 0.14], seat)
    .box([0.49, 0.04, 0.53], [0, 0.37, 0.14], seatDark)
    .prism(back(0.23, 1.14), 0.07, [0, 0, 0.39], seat)
    .prism(back(0.25, 1.17), 0.05, [0, 0, 0.45], seatDark)
    .box([0.14, 0.36, 0.14], [0, 0.18, 0.14], steel);
  // Przetarcia: na brzegu siedziska i na oparciu.
  plain
    .prism([[-0.2, 0.41], [-0.13, 0.395], [-0.05, 0.43], [-0.08, 0.462], [-0.19, 0.466]], 0.004, [0, 0, -0.114], seatWorn)
    .prism([[0.1, 0.9], [0.17, 0.86], [0.2, 0.98], [0.15, 1.06], [0.12, 0.99]], 0.004, [0, 0, 0.388], seatWorn)
    .prism([[-0.2, 0.62], [-0.15, 0.58], [-0.11, 0.7], [-0.16, 0.75]], 0.004, [0, 0, 0.388], seatWorn);
}
