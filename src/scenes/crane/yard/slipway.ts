import type { SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { openHull } from '../hull.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';

const { podpory: SUPPORTS, ladunek: LOAD, nabrzeze: QUAY } = SPACE;

const HULL = { x: 21, width: 16, height: 11, bottom: 2.2 };
/** Wręgi od rufy przy wodzie do dziobu od strony żurawia: odległość od podpór i szerokość. */
const HULL_SECTIONS = [
  [-92, 0.7],
  [-84, 1],
  [-26, 1],
  [-17, 0.78],
  [-10, 0.42],
  [-5, 0.06],
] as const;

/**
 * Pochylnia według R2 i R4: płyta biegnąca od żurawia do wody, statek w rusztowaniach
 * i rząd żółtych podpór. Zero układu to podpory, na które trafia ładunek, a −Z prowadzi do wody.
 */
export function addSlipway(solid: SolidBuilder): void {
  const { yard, rail, support } = COLORS;
  const end = SUPPORTS.promien_m - QUAY.od_osi_m;
  solid.group(around(SUPPORTS.promien_m, SUPPORTS.kat_deg), SUPPORTS.kat_deg, () => {
    solid.box([46, 0.2, 12 - end], [11, 0.02, (12 + end) / 2], yard);
    for (const x of [-9, 9, 33]) {
      solid.box([0.5, 0.3, 14 - end], [x, 0.14, end / 2], rail);
    }
    addTrestles(solid);
    for (let z = -13; z > end + 8; z -= 12) {
      solid
        .box([9, 0.6, 0.9], [0, 1.2, z], support)
        .beam([-3.6, 0, z], [-3, 1.1, z], 0.6, support)
        .beam([3.6, 0, z], [3, 1.1, z], 0.6, support);
    }
    addShip(solid);
  });
}

/** Trzy kozły, na których staje ładunek. */
function addTrestles(solid: SolidBuilder): void {
  const { support, ground } = COLORS;
  const top = SUPPORTS.wysokosc_m;
  const reach = LOAD.szerokosc_m / 2;
  solid.box([LOAD.dlugosc_m + 4, 0.2, LOAD.szerokosc_m + 4], [0, 0.05, 0], ground);
  for (const share of [-0.38, 0, 0.38]) {
    const x = share * LOAD.dlugosc_m;
    solid.box([0.8, 0.5, LOAD.szerokosc_m + 1.4], [x, top - 0.3, 0], support);
    for (const side of [-1, 1]) {
      const z = side * reach;
      solid
        .beam([x, 0, z + 0.8], [x, top - 0.4, z], 0.45, support)
        .beam([x, 0, z - 0.8], [x, top - 0.4, z], 0.45, support);
    }
  }
}

function addShip(solid: SolidBuilder): void {
  const { primer, primerDark, hullTop, support } = COLORS;
  const { x, width, height, bottom } = HULL;
  const [stern] = HULL_SECTIONS[1];
  const [bow] = HULL_SECTIONS[2];
  solid.loft(
    HULL_SECTIONS.map(([z, share]) => ({ z, outline: openHull(width * share, height, 0.5 * share) })),
    [x, bottom, 0],
    primer,
  );
  for (const side of [-1, 1]) {
    // Górny pas burty ma inny kolor, jak na R4.
    solid.box([0.2, height * 0.42, bow - stern], [x + side * (width / 2 + 0.05), bottom + height * 0.79, (bow + stern) / 2], hullTop);
  }
  for (let z = stern; z <= bow; z += 9.6) {
    solid.box([width - 1, height * 0.72, 0.4], [x, bottom + height * 0.4, z], primerDark);
  }
  for (let z = stern + 3; z < bow + 4; z += 8) {
    solid.box([width + 1, 1.6, 1], [x, 1.1, z], support);
    for (const side of [-1, 1]) {
      const post = x + side * (width / 2 + 2.2);
      solid.rod([post, 0, z], [post, bottom + height + 0.6, z], 0.12, support, 5);
      for (const level of [4.5, 8.5]) {
        solid.box([1.7, 0.16, 7.6], [post - side * 0.8, bottom + level, z], support);
      }
    }
  }
}
