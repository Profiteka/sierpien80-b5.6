import type { Point2, Point3, SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { openHull } from '../hull.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';

const { materialy: STACKS, glosnik: SPEAKER, droga: ROAD } = SPACE;

type AddStack = (solid: SolidBuilder, at: Point3, turnDeg: number, layers?: number) => void;

/** Rodzaje stosów: jak wyglądają i ile miejsca zajmują na ziemi, w metrach od punktu podanego w danych. */
export const STACK_KINDS: Record<string, { add: AddStack; from: Point2; to: Point2 }> = {
  blachy: { add: addPlates, from: [-3.7, -2], to: [3.9, 2] },
  burty: { add: addHullPieces, from: [-3.2, -3], to: [3.2, 3] },
  panele: { add: addPanels, from: [-2.6, 0], to: [2.2, 6] },
  belki: { add: addBeams, from: [-4, -1.8], to: [4.3, 1.8] },
  skrzynie: { add: addCrates, from: [-2.8, -0.8], to: [3.1, 2.8] },
};

/** Materiały na placu składowym i przy drodze, latarnie i słup z głośnikami. */
export function addStacks(solid: SolidBuilder): void {
  for (const { rodzaj, x_m, z_m, obrot_deg, warstwy } of STACKS) {
    STACK_KINDS[rodzaj].add(solid, [x_m, 0, z_m], obrot_deg, warstwy);
  }
  addLamps(solid);
  addSpeakerPole(solid);
}

/** Stos blach na przekładkach. */
function addPlates(solid: SolidBuilder, at: Point3, turnDeg: number, layers = 3): void {
  const { primer, primerDark, wood } = COLORS;
  solid.group(at, turnDeg, () => {
    for (let layer = 0; layer < layers; layer++) {
      const y = layer * 0.62;
      const shift = ((layer * 7) % 3) * 0.14;
      for (const z of [-1.3, 0, 1.3]) {
        solid.box([7, 0.2, 0.24], [0, y + 0.1, z], wood);
      }
      solid.box([7.2, 0.36, 3.9], [shift, y + 0.4, 0], layer % 2 === 0 ? primer : primerDark);
    }
  });
}

/** Wygięte kawałki burty ułożone jeden w drugim, jak na R4. */
function addHullPieces(solid: SolidBuilder, at: Point3, turnDeg: number): void {
  const { primer, hullTop, wood } = COLORS;
  solid.group(at, turnDeg, () => {
    for (const [index, z] of [-2.2, 0, 2.2].entries()) {
      solid.prism(openHull(6.4, 3.6, 0.3), 1.5, [0, 0.3, z - 0.75], index === 1 ? hullTop : primer);
    }
    solid.box([5, 0.3, 0.5], [0, 0.15, -2], wood).box([5, 0.3, 0.5], [0, 0.15, 2], wood);
  });
}

/** Płaskie sekcje z żebrami oparte o stojak. */
function addPanels(solid: SolidBuilder, at: Point3, turnDeg: number): void {
  const { primer, primerDark, wood, hullTop } = COLORS;
  solid.group(at, turnDeg, () => {
    for (const [index, z] of [-1.6, -0.2, 1.2].entries()) {
      solid.prism(
        [[z, 0.25], [z + 0.24, 0.25], [z + 1.34, 3.4], [z + 1.1, 3.4]].map(([a, b]) => [-a, b] as const),
        6,
        [0, 0, 0],
        [primer, hullTop, primerDark][index],
      );
    }
  });
  // Pryzma leży wzdłuż osi Z grupy, a stojaki w poprzek.
  solid.group(at, turnDeg, () => {
    solid.box([4.4, 0.26, 0.4], [0, 0.13, 0.8], wood).box([4.4, 0.26, 0.4], [0, 0.13, 5.2], wood);
  });
}

/** Stos kształtowników. */
function addBeams(solid: SolidBuilder, at: Point3, turnDeg: number): void {
  const { primer, primerDark, wood, hullTop } = COLORS;
  solid.group(at, turnDeg, () => {
    solid.box([0.4, 0.26, 3.6], [-2.6, 0.13, 0], wood).box([0.4, 0.26, 3.6], [2.6, 0.13, 0], wood);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 4 - row; i++) {
        const z = (i - (3 - row) / 2) * 0.82;
        const color = (i + row) % 3 === 0 ? hullTop : (i + row) % 3 === 1 ? primer : primerDark;
        solid.box([8, 0.5, 0.62], [(i % 2) * 0.3, 0.52 + row * 0.56, z], color);
      }
    }
  });
}

function addCrates(solid: SolidBuilder, at: Point3, turnDeg: number): void {
  const { crate, wood, craneDark } = COLORS;
  solid.group(at, turnDeg, () => {
    solid
      .box([2.2, 1.6, 1.6], [0, 0.8, 0], crate)
      .box([1.6, 1.3, 1.6], [2.2, 0.65, 0.3], wood)
      .box([1.7, 1.2, 1.3], [0.2, 2.2, 0], wood)
      .box([1.4, 1, 1.2], [-2.1, 0.5, 0.4], craneDark)
      .rod([1.6, 0, 2.1], [1.6, 1.1, 2.1], 0.42, craneDark, 12)
      .rod([2.6, 0, 2.3], [2.6, 1.1, 2.3], 0.42, crate, 12);
  });
}

function addLamps(solid: SolidBuilder): void {
  const { steel, lamp } = COLORS;
  for (let z = -72; z > -190; z -= 29) {
    for (const side of [-1, 1]) {
      const x = side * (ROAD.szerokosc_m / 2 + 1.4);
      solid
        .rod([x, 0, z], [x, 7.6, z], 0.11, steel, 6)
        .beam([x, 7.5, z], [x - side * 2, 8, z], 0.12, steel)
        .box([0.9, 0.16, 0.36], [x - side * 2.2, 7.95, z], steel)
        .box([0.7, 0.08, 0.28], [x - side * 2.2, 7.84, z], lamp);
    }
  }
}

/** Słup z głośnikami tubowymi przy drodze. */
function addSpeakerPole(solid: SolidBuilder): void {
  const { steel, hallTrim } = COLORS;
  const { x_m: x, z_m: z, wysokosc_m: height } = SPEAKER;
  solid.rod([x, 0, z], [x, height + 0.8, z], 0.14, steel, 8);
  for (const angle of [20, 140, 260]) {
    const [dx, , dz] = around(1, angle);
    for (const [from, to, radius] of [[0.2, 0.6, 0.16], [0.6, 0.85, 0.3], [0.85, 1.05, 0.46]] as const) {
      solid.rod(
        [x + dx * from, height, z + dz * from],
        [x + dx * to, height - 0.05, z + dz * to],
        radius,
        hallTrim,
        10,
      );
    }
  }
}
