import type { Point3, SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';

/** Portal własnego żurawia, widoczny przy patrzeniu w dół, i dwa sąsiednie żurawie. */
export function addCranes(solid: SolidBuilder): void {
  const { zuraw_z_syrena: siren, drugi_zuraw: other } = SPACE;
  addOwnPortal(solid);
  for (const { promien_m, kat_deg, obrot_deg } of [siren, other]) {
    addCrane(solid, around(promien_m, kat_deg), obrot_deg);
  }
}

/** Góra portalu jest wąska i schowana pod kabiną, żeby nie zasłaniała ładunku. */
function addOwnPortal(solid: SolidBuilder): void {
  const { craneDark, rust } = COLORS;
  solid.rod([0, 24.5, 0], [0, 28.6, 0], 2.7, craneDark, 16);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      solid.beam([x * 7.5, 0, z * 6], [x * 1.6, 25.5, z * 1.6], 1.2, craneDark).box([2, 1.4, 3.4], [x * 7.5, 0.8, z * 6], rust);
    }
  }
}

/** Żuraw portalowy według R1: portal na szynach, nadbudówka z kabiną, kratownicowy wysięgnik. */
function addCrane(solid: SolidBuilder, place: Point3, headingDeg: number): void {
  const { crane, craneDark, rust, steel, hook, window } = COLORS;
  solid.group(place, headingDeg, () => {
    for (const x of [-1, 1]) {
      solid.beam([x * 6.4, 7, -5], [x * 6.4, 7, 5], 0.8, craneDark);
      for (const z of [-1, 1]) {
        solid.beam([x * 7, 0, z * 5.5], [x * 4.6, 19, z * 4], 1.2, crane).box([2, 1.4, 3.6], [x * 7, 0.7, z * 5.5], rust);
      }
    }
    solid
      .box([12.5, 2, 10.5], [0, 19.6, 0], craneDark)
      .rod([0, 20.5, 0], [0, 23.4, 0], 2.6, rust, 14)
      .box([6, 5.6, 11], [0, 26.2, 3], crane)
      .box([6.4, 0.4, 11.4], [0, 29.1, 3], craneDark)
      .box([2.4, 1.4, 2.6], [-2, 24.2, -4], rust)
      .box([2.4, 1.7, 2.6], [-2, 25.7, -4], window)
      .beam([0, 29, 0], [0, 38, 2], 0.7, crane)
      .beam([0, 37.6, 2], [0, 52, -26], 0.22, steel)
      .rod([-0.8, 52, -26.4], [0.8, 52, -26.4], 1.1, rust, 12)
      .beam([0, 52, -27], [0, 20, -27], 0.22, steel)
      .box([1.1, 2, 1.1], [0, 19, -27], hook);
    addBoom(solid, [0, 26, -2.4], [0, 52, -26], crane);
  });
}

function addBoom(solid: SolidBuilder, foot: Point3, tip: Point3, color: string): void {
  const at = (share: number, side: number, level: number): Point3 => {
    const half = 1.1 - 0.7 * share;
    return [side * half, foot[1] + (tip[1] - foot[1]) * share + level * half, foot[2] + (tip[2] - foot[2]) * share];
  };
  const bays = 7;
  for (const side of [-1, 1]) {
    for (const level of [-1, 1]) {
      solid.beam(at(0, side, level), at(1, side, level), 0.32, color);
    }
    for (let bay = 0; bay < bays; bay++) {
      const level = bay % 2 === 0 ? 1 : -1;
      solid.beam(at(bay / bays, side, -level), at((bay + 1) / bays, side, level), 0.22, color);
    }
  }
}
