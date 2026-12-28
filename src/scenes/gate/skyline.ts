import { SeededRandom } from '../../random.ts';
import { addCrane } from '../crane/yard/cranes.ts';
import { COLORS } from './palette.ts';
import { addShip } from './ship.ts';
import type { Solids } from './structures.ts';

/** Stocznia za bramą: hale z zapalonymi oknami, żurawie i statek w rusztowaniach, jak na R5 i R8. */
export function addShipyard(solids: Solids): void {
  addHall(solids, { x: -14, z: -66, width: 9, length: 40, height: 7, windowsFace: 1 });
  addHall(solids, { x: 17, z: -36, width: 9, length: 46, height: 7.6, windowsFace: -1 });
  const { lit, bright } = solids;
  // Biurowiec na końcu drogi.
  lit.box([34, 9, 12], [17, 4.5, -96], COLORS.hall).box([35, 0.5, 13], [17, 9.2, -96], COLORS.hallRoof);
  addWindowRow(bright, new SeededRandom(12), { from: 2, to: 32, step: 2.1, y: 3.2, size: [1.3, 1.2], at: (x, y) => [x, y, -89.95] });
  addWindowRow(bright, new SeededRandom(13), { from: 2, to: 32, step: 2.1, y: 6.4, size: [1.3, 1.2], at: (x, y) => [x, y, -89.95] });

  addCrane(lit, [15, 0, -78], 62);
  addCrane(lit, [44, 0, -120], -40);
  addCrane(lit, [-6, 0, -150], 104);
  const [x, z, yawDeg] = [-8.5, -34, 73];
  lit.group([x, 0, z], yawDeg, () => bright.group([x, 0, z], yawDeg, () => addShip(solids)));
}

interface Hall {
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
  /** Strona z oknami: 1 to prawa, −1 lewa. */
  windowsFace: 1 | -1;
}

function addHall({ lit, bright }: Solids, { x, z, width, length, height, windowsFace }: Hall): void {
  const half = width / 2;
  const wall = x + windowsFace * half;
  lit
    .box([width, height, length], [x, height / 2, z], COLORS.hall)
    .prism([[-half - 0.4, 0], [half + 0.4, 0], [half * 0.3, 1.8], [-half * 0.3, 1.8]], length + 0.8, [x, height, z - length / 2 - 0.4], COLORS.hallRoof);
  for (let from = z - length / 2 + 2; from < z + length / 2; from += 5.4) {
    lit.box([0.3, height, 0.5], [wall, height / 2, from - 1.2], COLORS.concrete);
  }
  addWindowRow(bright, new SeededRandom(Math.round(x * 3 + 100)), {
    from: z - length / 2 + 2,
    to: z + length / 2 - 1,
    step: 1.8,
    y: height * 0.68,
    size: [1.25, 1.7],
    at: (along, y) => [wall + windowsFace * 0.02, y, along],
    isSideways: true,
  });
}

interface WindowRow {
  from: number;
  to: number;
  step: number;
  y: number;
  size: readonly [width: number, height: number];
  at(along: number, y: number): [number, number, number];
  isSideways?: boolean;
}

/** Rząd okien. W części z nich nie pali się światło. */
function addWindowRow(bright: Solids['bright'], random: SeededRandom, { from, to, step, y, size, at, isSideways = false }: WindowRow): void {
  const [width, height] = size;
  for (let along = from; along <= to; along += step) {
    const mood = random.between(0, 1);
    if (mood > 0.28) {
      bright.box(isSideways ? [0.05, height, width] : [width, height, 0.05], at(along, y), mood > 0.6 ? COLORS.window : COLORS.windowDim);
    }
  }
}

interface Block {
  x: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  /** Blok przy ulicy z boku placu stoi do niego dłuższą ścianą. */
  isSide: boolean;
}

/** Rzędy balkonów co drugie okno, od strony placu. */
function addBalconies(lit: Solids['lit'], { x, z, width, height, depth, isSide }: Block): void {
  const half = (isSide ? depth : width) / 2;
  for (let along = -half + 5.4; along < half - 3; along += 6.8) {
    for (let y = 4.4; y < height - 1.5; y += 3) {
      if (isSide) {
        lit.box([1, 0.85, 2.6], [x - Math.sign(x) * (width / 2 + 0.5), y, z + along], COLORS.townLight);
      } else {
        lit.box([2.6, 0.85, 1], [x + along, y, z - depth / 2 - 0.5], COLORS.townLight);
      }
    }
  }
}

/** Miasto za plecami gracza: bloki z zapalonymi oknami i drzewa. */
export function addTown({ lit, bright }: Solids): void {
  const random = new SeededRandom(44);
  for (const [x, z, width, height] of [[-46, 52, 38, 13], [2, 66, 44, 16], [48, 54, 34, 12], [-78, 14, 16, 12], [80, 18, 18, 13]] as const) {
    const isSide = Math.abs(x) > 60;
    const depth = isSide ? 44 : 12;
    lit
      .box([width, height, depth], [x, height / 2, z], COLORS.town)
      .box([width + 0.5, 0.45, depth + 0.5], [x, height + 0.1, z], COLORS.townLight)
      .box([4, 1.9, 4], [x + (isSide ? 0 : width * 0.22), height + 1, z + (isSide ? 9 : 0)], COLORS.town);
    addBalconies(lit, { x, z, width, height, depth, isSide });
    for (let y = 2.4; y < height - 1; y += 3) {
      const [from, to] = isSide ? [z - 20, z + 20] : [x - width / 2 + 2, x + width / 2 - 2];
      addWindowRow(bright, random, {
        from, to, step: 3.4, y, size: [1.2, 1.4],
        at: (along, height) => (isSide ? [x - (Math.sign(x) * width) / 2, height, along] : [along, height, z - depth / 2]),
        isSideways: isSide,
      });
    }
  }
  for (const [x, z] of [[-15, 21], [-9, 25], [13, 23], [19, 18], [-22, 13], [23, 9], [5, 29]]) {
    const height = random.between(4.4, 6.2);
    lit.rod([x, 0, z], [x, height * 0.6, z], 0.16, COLORS.trunk, 6);
    for (let i = 0; i < 5; i++) {
      const radius = random.between(1, 1.7);
      lit.ball([x + random.between(-1.1, 1.1), height * random.between(0.62, 1.05), z + random.between(-1.1, 1.1)], radius, COLORS.leafDark, 7);
    }
  }
}
