import type { Mesh } from '@iwsdk/core';
import { type Point3, SolidBuilder } from '../solidBuilder.ts';
import { CAB } from './craneState.ts';
import { COLORS } from './palette.ts';

const HALF_WIDTH = 0.95;
const ROOF = 2.12;
/** Podłoga kończy się przed stopami. Dalej jest pochyłe dolne okno, przez które widać ładunek. */
const FLOOR_END = -0.72;
const FRONT = -1.3;
const BACK = 1;
const SILL = 0.64;

/** Miejsce tabliczki z opisem dźwigni, na wsporniku za nią. `side` to −1 z lewej i 1 z prawej. */
export function leverSignPlace(side: number): Point3 {
  return [side * 0.5, 0.95, -0.68];
}

/**
 * Kabina z miejsca operatora według R2: fotel, dwa pulpity, ramy okien i maszynownia z tyłu.
 * Jest nieruchoma względem gracza i daje stałe odniesienie, gdy żuraw się obraca.
 */
export function createCab(): Mesh {
  const solid = new SolidBuilder();
  addShell(solid);
  addSeat(solid);
  addConsole(solid, -1, CAB.dzwignia_obrotu_m);
  addConsole(solid, 1, CAB.dzwignia_haka_m);
  addMachineHouse(solid);
  return solid.build();
}

function addShell(solid: SolidBuilder): void {
  const { cabFrame, cabPanel, cabDark, cabFloor } = COLORS;
  solid
    .box([2 * HALF_WIDTH, 0.06, BACK - FLOOR_END], [0, -0.03, (BACK + FLOOR_END) / 2], cabFloor)
    .box([2 * HALF_WIDTH, 0.06, BACK - FRONT + 0.1], [0, ROOF + 0.03, (BACK + FRONT) / 2], cabFrame)
    .box([2 * HALF_WIDTH, ROOF, 0.06], [0, ROOF / 2, BACK], cabPanel);
  for (let z = FLOOR_END + 0.14; z < 0.7; z += 0.18) {
    solid.box([2 * HALF_WIDTH - 0.1, 0.012, 0.035], [0, 0.004, z], cabDark);
  }
  for (const side of [-1, 1]) {
    const x = side * HALF_WIDTH;
    solid
      .box([0.05, SILL, BACK - FLOOR_END], [x, SILL / 2, (BACK + FLOOR_END) / 2], cabPanel)
      .beam([x, SILL, FRONT], [x, SILL, BACK], 0.07, cabFrame)
      .beam([x, SILL, 0.22], [x, ROOF, 0.22], 0.08, cabFrame)
      .beam([x, SILL, FRONT], [x, ROOF, FRONT], 0.1, cabFrame)
      .beam([x, 0, FLOOR_END], [x, SILL, FRONT], 0.08, cabFrame)
      .beam([x, ROOF - 0.05, FRONT], [x, ROOF - 0.05, BACK], 0.1, cabFrame);
  }
  const [, crossbarY] = CAB.napisy_m;
  solid
    .beam([-HALF_WIDTH, 0, FLOOR_END], [HALF_WIDTH, 0, FLOOR_END], 0.07, cabFrame)
    .beam([-HALF_WIDTH, crossbarY, FRONT], [HALF_WIDTH, crossbarY, FRONT], 0.07, cabFrame)
    .beam([-HALF_WIDTH, ROOF - 0.07, FRONT], [HALF_WIDTH, ROOF - 0.07, FRONT], 0.15, cabFrame);
}

function addSeat(solid: SolidBuilder): void {
  const { seat, steel } = COLORS;
  solid
    .box([0.5, 0.1, 0.5], [0, 0.42, 0.14], seat)
    .box([0.5, 0.64, 0.1], [0, 0.8, 0.44], seat)
    .box([0.14, 0.38, 0.14], [0, 0.19, 0.14], steel);
  for (const x of [-0.31, 0.31]) {
    solid.box([0.07, 0.05, 0.34], [x, 0.66, 0.2], seat).box([0.04, 0.24, 0.04], [x, 0.52, 0.34], steel);
  }
}

/** Pulpit z podstawą dźwigni, zegarami od strony okna i wspornikiem tabliczki. */
function addConsole(solid: SolidBuilder, side: number, [leverX, top, leverZ]: number[]): void {
  const { cabPanel, cabFrame, rubber, dial, steel } = COLORS;
  const at = (x: number, y: number, z: number): Point3 => [side * x, y, z];
  solid
    .box([0.34, top - 0.02, 0.54], at(0.44, top / 2, -0.37), cabPanel)
    .box([0.36, 0.02, 0.56], at(0.44, top - 0.01, -0.37), cabFrame)
    .box([0.1, 0.03, 0.1], [leverX, top + 0.015, leverZ], rubber)
    .box([0.065, 0.03, 0.065], [leverX, top + 0.042, leverZ], rubber)
    .prism(
      [[0.61, 0], [0.92, 0], [0.92, 0.82], [0.76, 0.82], [0.61, top]].map(([x, y]) => [side * x, y] as const),
      0.54,
      [0, 0, -0.64],
      cabPanel,
    );
  // Zegary leżą na pochyłej ściance zwróconej do operatora.
  const slope = Math.hypot(0.82 - top, 0.15);
  const [nx, ny] = [-(0.82 - top) / slope, 0.15 / slope];
  for (const z of [-0.5, -0.28]) {
    const [x, y] = [0.685, (0.82 + top) / 2];
    solid
      .rod(at(x, y, z), at(x + nx * 0.012, y + ny * 0.012, z), 0.082, rubber, 20)
      .rod(at(x, y, z), at(x + nx * 0.016, y + ny * 0.016, z), 0.07, dial, 20)
      .beam(at(x + nx * 0.02, y + ny * 0.02, z), at(x + nx * 0.02 + 0.03, y + ny * 0.02 + 0.045, z + 0.02), 0.007, rubber);
  }
  const [signX, signY, signZ] = leverSignPlace(side);
  solid.rod([signX, top, signZ + 0.05], [signX, signY - 0.04, signZ - 0.01], 0.009, steel);
}

/** Maszynownia za kabiną i po prawej: na niej opiera się wysięgnik. */
function addMachineHouse(solid: SolidBuilder): void {
  const { crane, craneDark, rust } = COLORS;
  solid
    .box([5.8, 4.4, 7], [1.9, 1.4, 5], crane)
    .box([6, 0.3, 7.2], [1.9, 3.7, 5], craneDark)
    .box([1.9, 0.5, 2.6], [2.5, -1.1, 0.9], craneDark)
    .rod([0, -2.4, 3], [0, -1, 3], 2.6, rust, 20);
}
