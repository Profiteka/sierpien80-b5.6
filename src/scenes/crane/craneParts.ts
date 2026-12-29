import type { Mesh } from 'three';
import { type Point3, SolidBuilder } from '../solidBuilder.ts';
import { SPACE } from './craneState.ts';
import { openHull } from './hull.ts';
import { COLORS } from './palette.ts';

const { dlugosc_m: LENGTH, szerokosc_m: WIDTH, wysokosc_m: HEIGHT } = SPACE.ladunek;

/**
 * Wysięgnik w układzie osi żurawia, z wysokością liczoną od podłogi kabiny. Stopa jest nad dachem,
 * a czubek na tyle nisko, żeby gracz widział przez przednią szybę, na czym wisi ładunek.
 */
export const BOOM_FOOT = { r: 1.2, y: 3.3 } as const;
const BOOM_TIP_Y = 13.5;
export const BOOM_M = Math.hypot(SPACE.podpory.promien_m - BOOM_FOOT.r, BOOM_TIP_Y - BOOM_FOOT.y);

/** Od haka do górnej krawędzi ładunku i od haka do zaczepu lin na zbloczu. */
export const SLING_M = 4.5;
export const BLOCK_M = 1.6;

/** Sekcja kadłuba według R3: otwarta od góry, z żebrami, na czterech linach. Zero w środku spodu. */
export function createLoad(): Mesh {
  const { primer, primerDark, hook, steel } = COLORS;
  const solid = new SolidBuilder();
  // Dłuższy bok leży w poprzek wysięgnika.
  solid.group([0, 0, 0], 90, () => {
    solid.prism(openHull(WIDTH, HEIGHT, 0.25), LENGTH, [0, 0, -LENGTH / 2], primer);
    for (let rib = 0; rib <= 5; rib++) {
      const z = -LENGTH / 2 + 0.2 + (rib * (LENGTH - 0.4)) / 5;
      solid.box([WIDTH - 1, 1, 0.16], [0, 0.7, z], primerDark);
      for (const side of [-1, 1]) {
        solid.box([0.45, HEIGHT - 0.9, 0.16], [side * (WIDTH / 2 - 0.45), HEIGHT / 2 + 0.35, z], primerDark);
      }
    }
    // Szwy między arkuszami blachy: ten sam przekrój, tylko odrobinę większy.
    for (const z of [-LENGTH / 4, 0, LENGTH / 4]) {
      solid.prism(openHull(WIDTH + 0.05, HEIGHT, 0.3), 0.07, [0, -0.02, z - 0.035], primerDark);
    }
    for (const side of [-1, 1]) {
      solid
        .box([0.5, 0.14, LENGTH], [side * (WIDTH / 2 - 0.2), HEIGHT, 0], primerDark)
        .box([0.12, 0.12, LENGTH - 0.6], [side * (WIDTH / 2 + 0.04), HEIGHT * 0.62, 0], primerDark);
      // Podłużnice na wewnętrznych ścianach.
      for (const y of [1.7, 2.6]) {
        solid.box([0.3, 0.07, LENGTH - 0.5], [side * (WIDTH / 2 - 0.4), y, 0], primer);
      }
    }
    for (const x of [-WIDTH / 2 + 0.2, WIDTH / 2 - 0.2]) {
      for (const z of [-LENGTH / 2 + 0.6, LENGTH / 2 - 0.6]) {
        const eye: Point3 = [x, HEIGHT + 0.35, z];
        solid.box([0.3, 0.6, 0.5], [x, HEIGHT + 0.25, z], hook).rod(eye, [0, HEIGHT + SLING_M, 0], 0.05, steel, 6);
      }
    }
  });
  return solid.build();
}

/** Zblocze według R3: żółte, z ciemnymi pasami, i hak. Zero jest tam, gdzie zbiegają się cztery liny. */
export function createHook(): Mesh {
  const { hook, steel } = COLORS;
  return new SolidBuilder()
    .box([1.3, 1.1, 0.7], [0, 1.05, 0], hook)
    .box([1.32, 0.2, 0.72], [0, 1.28, 0], steel)
    .box([1.32, 0.2, 0.72], [0, 0.82, 0], steel)
    .rod([-0.35, 1.55, 0.2], [-0.35, 1.55, -0.2], 0.22, steel, 12)
    .rod([0.35, 1.55, 0.2], [0.35, 1.55, -0.2], 0.22, steel, 12)
    .rod([0, 0.1, 0], [0, 0.55, 0], 0.13, steel)
    .beam([0, 0.14, 0], [0.24, -0.02, 0], 0.17, steel)
    .beam([0.24, -0.04, 0], [0.12, -0.26, 0], 0.17, steel)
    .beam([0.14, -0.26, 0], [-0.16, -0.24, 0], 0.17, steel)
    .beam([-0.16, -0.26, 0], [-0.28, 0, 0], 0.14, steel)
    .build();
}

/** Dwie liny o długości 1 m, zwisające z czubka wysięgnika. Długość ustawia skala. */
export function createRopes(): Mesh {
  const { steel } = COLORS;
  return new SolidBuilder()
    .box([0.09, 1, 0.09], [-0.35, -0.5, 0], steel)
    .box([0.09, 1, 0.09], [0.35, -0.5, 0], steel)
    .build();
}

/** Kratownica skierowana wzdłuż −Z: szeroka przy stopie, wąska na końcu, z krążkiem lin. */
export function createBoom(): Mesh {
  const { boom, rust, steel } = COLORS;
  const solid = new SolidBuilder();
  const corner = (share: number, side: number, level: number): Point3 => {
    const half = 0.75 - 0.4 * share;
    return [side * half, level * half, -BOOM_M * share];
  };
  const bays = 12;
  for (const side of [-1, 1]) {
    for (const level of [-1, 1]) {
      solid.beam(corner(0, side, level), corner(1, side, level), 0.16, boom);
    }
    for (let bay = 0; bay < bays; bay++) {
      const [from, to] = [bay / bays, (bay + 1) / bays];
      const level = bay % 2 === 0 ? 1 : -1;
      solid
        .beam(corner(from, side, -level), corner(to, side, level), 0.09, boom)
        .beam(corner(from, -level, side), corner(to, level, side), 0.08, boom);
    }
  }
  for (const side of [-0.35, 0.35]) {
    solid.rod([side - 0.12, 0.1, -BOOM_M], [side + 0.12, 0.1, -BOOM_M], 0.62, rust, 18);
  }
  return solid.rod([-0.6, 0.1, -BOOM_M], [0.6, 0.1, -BOOM_M], 0.12, steel).build();
}

/** Obrotnica nad dachem kabiny, a za nią maszynownia. Gracz widzi je przez dach i za plecami. */
export function createTurntable(): Mesh {
  const { crane, craneDark, rust } = COLORS;
  return new SolidBuilder()
    .rod([0, 2.32, 0], [0, 2.62, 0], 2.5, rust, 24)
    .rod([0, 2.6, 0], [0, 2.95, 0], 2.1, craneDark, 24)
    .box([4.6, 3.4, 5.6], [0, 4.6, 4], crane)
    .box([4.8, 0.2, 5.8], [0, 6.4, 4], craneDark)
    .beam([-0.75, 2.9, -BOOM_FOOT.r], [-0.75, 2.9, 1.4], 0.35, craneDark)
    .beam([0.75, 2.9, -BOOM_FOOT.r], [0.75, 2.9, 1.4], 0.35, craneDark)
    .rod([-1, BOOM_FOOT.y, -BOOM_FOOT.r], [1, BOOM_FOOT.y, -BOOM_FOOT.r], 0.22, rust, 12)
    .build();
}
