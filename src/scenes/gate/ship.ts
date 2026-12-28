import type { Point2, Point3, Section, SolidBuilder } from '../solidBuilder.ts';
import { COLORS } from './palette.ts';
import type { Solids } from './structures.ts';

/**
 * Przekrój kadłuba. Oś Z biegnie od rufy do dziobu, który jest w zerze. Dno i linia, na której kończy się czerwona
 * farba, podnoszą się ku dziobowi, dlatego stewa jest pochylona.
 */
interface Rib {
  z: number;
  /** Połowa szerokości i wysokość dna, linii farby i pokładu. */
  bottom: Point2;
  paint: Point2;
  deck: Point2;
}

const RIBS: readonly Rib[] = [
  { z: -52, bottom: [6.6, 2], paint: [7.8, 7], deck: [7.8, 13] },
  { z: -24, bottom: [6.4, 2], paint: [7.8, 7], deck: [7.8, 13] },
  { z: -15, bottom: [4.4, 2], paint: [6.4, 7], deck: [7.6, 13.2] },
  { z: -8, bottom: [1.9, 2.1], paint: [3.9, 7.1], deck: [6.4, 13.7] },
  { z: -3.4, bottom: [0.35, 3], paint: [1.7, 7.3], deck: [4.4, 14.2] },
  { z: -0.8, bottom: [0.12, 6.6], paint: [0.22, 7.6], deck: [2, 14.6] },
  { z: 1.4, bottom: [0.1, 12.4], paint: [0.1, 12.6], deck: [0.16, 14.9] },
];
/** Rusztowanie stoi przy burcie od strony bramy. */
const SCAFFOLD = { from: -45, to: -9, bayM: 6, levels: [4.4, 8.6, 12.6], apartM: 1.7 } as const;

/** Statek w rusztowaniach nad lewym skrzydłem bramy, zwrócony dziobem do placu, jak na R5. */
export function addShip({ lit, bright }: Solids): void {
  lit
    .loft(between(({ bottom }) => bottom, ({ paint }) => paint), [0, 0, 0], COLORS.hullRed)
    .loft(between(({ paint }) => paint, ({ deck }) => deck), [0, 0, 0], COLORS.hull);
  addBulwark(lit);
  addBridge({ lit, bright });
  addScaffolding(lit);
  for (let z = -46; z < -12; z += 6.4) {
    lit.box([9, 1.8, 1.1], [0, 0.9, z], COLORS.scaffold);
  }
}

function between(lower: (rib: Rib) => Point2, upper: (rib: Rib) => Point2): Section[] {
  return RIBS.map((rib) => {
    const [[lowX, lowY], [highX, highY]] = [lower(rib), upper(rib)];
    return { z: rib.z, outline: [[-lowX, lowY], [lowX, lowY], [highX, highY], [-highX, highY]] };
  });
}

/** Jasna krawędź pokładu i barierka. */
function addBulwark(lit: SolidBuilder): void {
  for (const side of [-1, 1]) {
    const edge = (rib: Rib, upM: number): Point3 => [side * (rib.deck[0] - 0.06), rib.deck[1] + upM, rib.z];
    RIBS.slice(1).forEach((rib, index) => {
      const previous = RIBS[index];
      lit.beam(edge(previous, 0.1), edge(rib, 0.1), 0.26, COLORS.hullLight);
      for (const upM of [0.65, 1.15]) {
        lit.beam(edge(previous, upM), edge(rib, upM), 0.07, COLORS.steelLight);
      }
      const posts = Math.ceil((rib.z - previous.z) / 3.5);
      for (let i = 0; i < posts; i++) {
        const share = i / posts;
        const [from, to] = [edge(previous, 0), edge(rib, 0)];
        const [x, y, z] = from.map((value, axis) => value + (to[axis] - value) * share);
        lit.beam([x, y, z], [x, y + 1.15, z], 0.07, COLORS.steelLight);
      }
    });
  }
}

/** Nadbudówka z oświetlonym mostkiem i maszt. */
function addBridge({ lit, bright }: Solids): void {
  const { hullLight, hall, steelLight, window } = COLORS;
  lit
    .box([12.4, 4.4, 8], [0, 15.2, -40], hullLight)
    .box([13.6, 0.3, 9], [0, 17.5, -40], hall)
    .box([10, 3.2, 6], [0, 19.2, -40.6], hullLight)
    .box([11.4, 0.3, 7], [0, 20.9, -40.6], hall)
    .box([3, 3, 2.6], [0, 22.4, -42], hall)
    .beam([0, 23.8, -41], [0, 30.5, -41], 0.36, steelLight)
    .beam([-2.6, 27.2, -41], [2.6, 27.2, -41], 0.22, steelLight)
    .beam([-1.5, 28.9, -41], [1.5, 28.9, -41], 0.18, steelLight);
  for (let x = -4; x <= 4; x += 1.6) {
    bright.box([1.1, 0.95, 0.06], [x, 19.7, -37.57], window);
  }
  for (let z = -43; z <= -37; z += 2) {
    bright.box([0.06, 0.8, 0.9], [-6.23, 15.8, z], z === -41 ? COLORS.windowDim : window);
  }
}

function addScaffolding(lit: SolidBuilder): void {
  const { scaffold, plank } = COLORS;
  const { from, to, bayM, levels, apartM } = SCAFFOLD;
  // Przy zwężającym się dziobie rusztowanie zostaje w linii, jak na R5.
  const [inner, outer] = [-8.5, -8.5 - apartM];
  const topM = levels.at(-1)! + 1.2;
  for (let z = from; z <= to; z += bayM) {
    for (const x of [inner, outer]) {
      lit.beam([x, 0, z], [x, topM, z], 0.17, scaffold);
    }
    for (const level of levels) {
      lit.beam([inner, level - 0.12, z], [outer, level - 0.12, z], 0.12, scaffold);
    }
  }
  const [middleX, middleZ, lengthM] = [(inner + outer) / 2, (from + to) / 2, to - from];
  for (const [index, level] of levels.entries()) {
    lit
      .box([apartM - 0.2, 0.12, lengthM], [middleX, level, middleZ], plank)
      .box([0.09, 0.09, lengthM], [outer, level + 1.05, middleZ], scaffold)
      .box([0.09, 0.09, lengthM], [outer, level + 0.55, middleZ], scaffold);
    const below = index === 0 ? 0 : levels[index - 1];
    for (let z = from + (index % 2) * bayM; z + bayM <= to; z += 2 * bayM) {
      lit.beam([outer, below, z], [outer, level, z + bayM], 0.1, scaffold);
    }
  }
}
