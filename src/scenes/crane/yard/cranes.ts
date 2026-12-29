import type { Point3, SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';

/** Stopy portalu sąsiednich żurawi: odległość od środka i połowa wymiarów. */
export const CRANE_FEET = { x: 7, z: 5.5, halfX: 0.9, halfZ: 2.1 } as const;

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
  solid.rod([0, 24.5, 0], [0, 33.5, 0], 1.3, craneDark, 16).box([0.6, 0.5, 3.7], [0, 30.8, -1.8], craneDark);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      solid.beam([x * 7.5, 0, z * 6], [x * 1.4, 26, z * 1.4], 1.2, craneDark).box([2, 1.4, 3.4], [x * 7.5, 0.8, z * 6], rust);
    }
    solid.beam([x * 6.1, 6, -4.9], [x * 6.1, 6, 4.9], 0.6, craneDark);
  }
}

/** Żuraw portalowy według R1: portal na szynach, nadbudówka z kabiną, kratownicowy wysięgnik. */
export function addCrane(solid: SolidBuilder, place: Point3, headingDeg: number): void {
  solid.group(place, headingDeg, () => {
    addPortal(solid);
    addMachineHouse(solid);
    addBoom(solid, [0, 26.4, -2.6], [0, 52, -26]);
  });
}

function addPortal(solid: SolidBuilder): void {
  const { crane, craneDark, rust, steel } = COLORS;
  for (const x of [-1, 1]) {
    solid
      .beam([x * 6.3, 6.4, -5], [x * 6.3, 6.4, 5], 0.8, craneDark)
      .beam([x * 6.3, 6.4, -5], [x * 5.2, 14, 4], 0.4, craneDark)
      .beam([x * 6.3, 6.4, 5], [x * 5.2, 14, -4], 0.4, craneDark);
    for (const z of [-1, 1]) {
      solid
        .beam([x * CRANE_FEET.x, 2, z * CRANE_FEET.z], [x * 4.6, 19, z * 4], 1.25, crane)
        .beam([x * 7.1, 1.6, z * 5.6], [x * 6.6, 5, z * 5.3], 1.45, rust)
        .box([2 * CRANE_FEET.halfX, 1.1, 2 * CRANE_FEET.halfZ], [x * CRANE_FEET.x, 1.5, z * CRANE_FEET.z], rust);
      for (const wheel of [-1.2, 1.2]) {
        const [wheelX, wheelZ] = [x * CRANE_FEET.x, z * CRANE_FEET.z + wheel];
        solid.rod([wheelX - 0.5, 0.65, wheelZ], [wheelX + 0.5, 0.65, wheelZ], 0.65, steel, 12);
      }
    }
    // Drabina po jednej stronie portalu.
    solid.beam([x * 0.35 + 6, 3, 4.6], [x * 0.35 + 5.3, 18.6, 4.2], 0.12, steel);
  }
  for (let y = 3.5; y < 18.5; y += 0.8) {
    solid.box([0.7, 0.08, 0.08], [6 - ((y - 3) / 15.6) * 0.7, y, 4.6 - ((y - 3) / 15.6) * 0.4], steel);
  }
  solid.box([12.6, 2, 10.6], [0, 19.6, 0], crane).box([12.8, 0.25, 10.8], [0, 20.6, 0], craneDark);
  addRailing(solid, 6.2, 5.2, 20.7);
}

function addMachineHouse(solid: SolidBuilder): void {
  const { crane, craneDark, rust, steel, hook, window } = COLORS;
  solid
    .rod([0, 20.6, 0], [0, 22, 0], 3, rust, 18)
    .rod([0, 22, 0], [0, 23.4, 0], 2.4, craneDark, 18)
    .box([6, 5.6, 11], [0, 26.2, 3.4], crane)
    .box([6.3, 0.8, 11.3], [0, 23.8, 3.4], rust)
    .box([6.5, 0.4, 11.5], [0, 29.1, 3.4], craneDark)
    .rod([1.6, 29, 6.6], [1.6, 31, 6.6], 0.4, craneDark, 10)
    // Kabina operatora z przodu, z boku wysięgnika.
    .box([2.5, 1.4, 2.8], [-2.1, 24.1, -4], rust)
    .box([2.4, 1.8, 2.7], [-2.1, 25.7, -4], window)
    .box([2.7, 0.3, 3], [-2.1, 26.7, -4], rust);
  for (const x of [-1, 1]) {
    solid
      .box([0.2, 1.5, 4.4], [x * 3, 26.7, 2.4], window)
      .box([0.24, 2, 1.2], [x * 3, 26.4, 7], craneDark)
      .beam([x * 1.6, 29, -1.2], [x * 0.3, 38, 2.4], 0.6, crane)
      .beam([x * 1.6, 29, 6], [x * 0.3, 38, 2.4], 0.45, crane)
      .beam([x * 0.4, 37.8, 2.4], [x * 0.4, 52, -26], 0.18, steel)
      .beam([x * 0.35, 52, -26.6], [x * 0.35, 21, -26.6], 0.16, steel);
  }
  solid
    .rod([-1.3, 30.4, 1.6], [1.3, 30.4, 1.6], 1.1, rust, 14)
    .rod([-0.8, 52, -26.2], [0.8, 52, -26.2], 1.2, rust, 14)
    .box([1.3, 1.9, 0.9], [0, 20.2, -26.6], hook)
    .beam([0, 19.3, -26.6], [0, 18, -26.6], 0.3, steel);
}

function addBoom(solid: SolidBuilder, foot: Point3, tip: Point3): void {
  const { crane } = COLORS;
  const at = (share: number, side: number, level: number): Point3 => {
    const half = 1.15 - 0.75 * share;
    return [side * half, foot[1] + (tip[1] - foot[1]) * share + level * half, foot[2] + (tip[2] - foot[2]) * share];
  };
  const bays = 9;
  for (const side of [-1, 1]) {
    for (const level of [-1, 1]) {
      solid.beam(at(0, side, level), at(1, side, level), 0.32, crane);
    }
    for (let bay = 0; bay < bays; bay++) {
      const level = bay % 2 === 0 ? 1 : -1;
      solid
        .beam(at(bay / bays, side, -level), at((bay + 1) / bays, side, level), 0.2, crane)
        .beam(at(bay / bays, -level, side), at((bay + 1) / bays, level, side), 0.18, crane);
    }
  }
}

function addRailing(solid: SolidBuilder, halfX: number, halfZ: number, y: number): void {
  const { steel } = COLORS;
  for (const level of [0.55, 1.1]) {
    for (const side of [-1, 1]) {
      solid
        .box([2 * halfX, 0.08, 0.08], [0, y + level, side * halfZ], steel)
        .box([0.08, 0.08, 2 * halfZ], [side * halfX, y + level, 0], steel);
    }
  }
  for (const side of [-1, 1]) {
    for (const share of [-1, -0.5, 0, 0.5, 1]) {
      solid
        .box([0.09, 1.1, 0.09], [share * halfX, y + 0.55, side * halfZ], steel)
        .box([0.09, 1.1, 0.09], [side * halfX, y + 0.55, share * halfZ], steel);
    }
  }
}
