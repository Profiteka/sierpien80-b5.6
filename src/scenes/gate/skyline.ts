import { SeededRandom } from '../../random.ts';
import { addCrane } from '../crane/yard/cranes.ts';
import { addScaffolding, addShip } from '../crane/yard/slipway.ts';
import { COLORS } from './palette.ts';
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
  // Dziób statku wystaje nad murem po lewej, za słupem z głośnikami.
  lit.group([-29, 0, 1], 68, () => {
    addShip(lit);
    addScaffolding(lit);
  });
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

/** Miasto za plecami gracza: bloki z zapalonymi oknami i drzewa. */
export function addTown({ lit, bright }: Solids): void {
  const random = new SeededRandom(44);
  for (const [x, z, width, height] of [[-46, 52, 38, 13], [2, 66, 44, 16], [48, 54, 34, 12], [-78, 14, 16, 12], [80, 18, 18, 13]] as const) {
    const isSide = Math.abs(x) > 60;
    const depth = isSide ? 44 : 12;
    lit.box([width, height, depth], [x, height / 2, z], COLORS.town);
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
