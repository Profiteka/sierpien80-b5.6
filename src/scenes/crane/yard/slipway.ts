import type { Section, SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { openHull } from '../hull.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';

const { podpory: SUPPORTS, ladunek: LOAD, nabrzeze: QUAY } = SPACE;

/** Koniec pochylni przy wodzie, liczony od podpór. */
const END_M = SUPPORTS.promien_m - QUAY.od_osi_m;
/** Puste kozły na torach między podporami a wodą i ile miejsca zajmuje jeden. */
export const TRESTLES = { firstM: -14, everyM: 11, lastM: END_M + 8, halfX: 4.3, halfZ: 1.4 } as const;
/** Położenie statku względem podpór i jego wymiary w metrach. Dno stoi na podporach nad ziemią. */
const HULL = { x: 21, width: 16, height: 11, bottom: 2.2, bow: -5, stern: -92 } as const;
/** Wysokość, na której czerwone dno przechodzi w fioletową burtę. */
const WATERLINE_M = 5.8;
/** Wręgi od rufy przy wodzie do dziobu od strony żurawia: odległość od podpór i część szerokości. */
const HULL_SECTIONS = [
  [HULL.stern, 0.72],
  [-84, 1],
  [-27, 1],
  [-18, 0.82],
  [-11, 0.5],
  [HULL.bow, 0.07],
] as const;
const [, [STERN_END], [BOW_START]] = HULL_SECTIONS;

/**
 * Pochylnia według R2 i R4: tory biegnące od żurawia do wody, statek w rusztowaniach
 * i rząd żółtych podpór. Zero układu to podpory, na które trafia ładunek, a −Z prowadzi do wody.
 */
export function addSlipway(solid: SolidBuilder): void {
  const { rail } = COLORS;
  solid.group(around(SUPPORTS.promien_m, SUPPORTS.kat_deg), SUPPORTS.kat_deg, () => {
    for (const x of [-9.6, -8.4, 8.4, 9.6, 33.4, 34.6]) {
      solid.box([0.16, 0.24, 12 - END_M], [x, 0.12, (12 + END_M) / 2], rail);
    }
    addLoadSupports(solid);
    for (let z = TRESTLES.firstM; z > TRESTLES.lastM; z -= TRESTLES.everyM) {
      addTrestle(solid, z);
    }
    addShip(solid);
    addScaffolding(solid);
  });
}

/** Trzy kozły, na których staje ładunek. */
function addLoadSupports(solid: SolidBuilder): void {
  const { support, wood } = COLORS;
  const top = SUPPORTS.wysokosc_m;
  const reach = LOAD.szerokosc_m / 2;
  for (const share of [-0.38, 0, 0.38]) {
    const x = share * LOAD.dlugosc_m;
    solid
      .box([0.8, 0.5, LOAD.szerokosc_m + 1.4], [x, top - 0.35, 0], support)
      .box([1, 0.12, LOAD.szerokosc_m + 1.2], [x, top - 0.06, 0], wood);
    for (const side of [-1, 1]) {
      const z = side * reach;
      solid
        .beam([x, 0, z + 0.8], [x, top - 0.4, z], 0.45, support)
        .beam([x, 0, z - 0.8], [x, top - 0.4, z], 0.45, support);
    }
  }
}

/** Pusty kozioł na wolnym stanowisku, jak na R4. */
function addTrestle(solid: SolidBuilder, z: number): void {
  const { support, wood } = COLORS;
  solid.box([8.4, 0.4, 0.5], [0, 1.5, z], support).box([7.4, 0.14, 0.7], [0, 1.76, z], wood);
  for (const side of [-1, 1]) {
    solid
      .beam([side * 3.6, 0, z - 0.9], [side * 3.4, 1.7, z], 0.4, support)
      .beam([side * 3.6, 0, z + 0.9], [side * 3.4, 1.7, z], 0.4, support)
      .box([0.7, 0.2, 2.6], [side * 3.6, 0.1, z], support);
  }
}

function addShip(solid: SolidBuilder): void {
  const { primer, primerDark, hullTop, hullLight, support } = COLORS;
  const { x, width, height, bottom } = HULL;
  solid.loft(
    HULL_SECTIONS.map(([z, share]) => ({ z, outline: openHull(width * share, height, 0.5 * share, WATERLINE_M) })),
    [x, bottom, 0],
    primer,
  );
  for (const side of [-1, 1]) {
    // Górny pas burty ma inny kolor, jak na R4, a na nim leży wąski pokład.
    const strip = (from: number, to: number, inset: number): Section[] =>
      HULL_SECTIONS.map(([z, share]) => {
        const edge = (side * width * share) / 2;
        const inner = edge - side * Math.min(inset, Math.abs(edge) - 0.02);
        return { z, outline: [[edge, from], [edge, to], [inner, to], [inner, from]] };
      });
    solid
      .loft(strip(WATERLINE_M, height, 0.5), [x, bottom, 0], hullTop)
      .loft(strip(height, height + 0.25, 2.1), [x, bottom, 0], hullLight);
    for (let z = STERN_END + 2.4; z < BOW_START; z += 2.4) {
      solid.box([0.5, height - 1.6, 0.22], [x + side * (width / 2 - 0.7), bottom + height / 2, z], primerDark);
    }
  }
  for (let z = STERN_END; z <= BOW_START + 1; z += 11.4) {
    solid
      .box([width - 1, height * 0.62, 0.4], [x, bottom + height * 0.33, z], primerDark)
      .box([width - 1, 0.5, 1.6], [x, bottom + height - 0.15, z], primer);
  }
  // Nadbudówka w budowie na rufie.
  solid
    .box([12, 5, 9], [x, bottom + height + 2.7, STERN_END - 1], hullLight)
    .box([10, 4, 6], [x, bottom + height + 7, STERN_END - 1.6], hullTop)
    .box([12.6, 0.3, 9.6], [x, bottom + height + 5.2, STERN_END - 1], hullLight);
  for (let z = STERN_END + 3; z < HULL.bow - 6; z += 7) {
    solid.box([width * 0.86, 1.5, 1], [x, 1.1, z], support);
    for (const side of [-1, 1]) {
      solid.beam([x + side * 6.4, 0, z], [x + side * 5.2, bottom + 0.6, z], 0.5, support);
    }
  }
}

/** Rusztowania po obu stronach kadłuba: słupki, pomosty i zastrzały. */
function addScaffolding(solid: SolidBuilder): void {
  const { support, wood } = COLORS;
  const { x, width, height, bottom } = HULL;
  const top = bottom + height + 1.2;
  const levels = [4.6, 8.8] as const;
  const [from, to, step] = [STERN_END + 2, BOW_START + 1, 6];
  for (const side of [-1, 1]) {
    const inner = x + side * (width / 2 + 0.5);
    const outer = x + side * (width / 2 + 2.3);
    for (let z = from; z <= to; z += step) {
      solid.rod([inner, 0, z], [inner, top, z], 0.09, support, 5).rod([outer, 0, z], [outer, top, z], 0.09, support, 5);
      for (const level of levels) {
        solid.box([1.9, 0.1, 0.12], [(inner + outer) / 2, bottom + level - 0.1, z], support);
      }
    }
    const length = to - from;
    for (const level of levels) {
      solid
        .box([1.6, 0.12, length], [(inner + outer) / 2, bottom + level, (from + to) / 2], wood)
        .box([0.07, 0.07, length], [outer, bottom + level + 1.05, (from + to) / 2], support)
        .box([0.07, 0.07, length], [outer, bottom + level + 0.55, (from + to) / 2], support);
    }
    for (let z = from, flip = false; z < to; z += step, flip = !flip) {
      const [low, high] = flip ? [z + step, z] : [z, z + step];
      solid.beam([outer, 0.1, low], [outer, bottom + levels[0], high], 0.1, support);
    }
  }
}
