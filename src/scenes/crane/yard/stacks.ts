import { SeededRandom } from '../../../random.ts';
import type { Point3, SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { openHull } from '../hull.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';

const { plac: YARD, glosnik: SPEAKER, droga: ROAD } = SPACE;

/** Materiały na placu składowym i przy drodze, latarnie i słup z głośnikami. */
export function addStacks(solid: SolidBuilder): void {
  addStorage(solid);
  addRoadside(solid);
  addLamps(solid);
  addSpeakerPole(solid);
}

/** Plac składowy. Miejsce pod ładunkiem i droga na pochylnię są wolne. */
function addStorage(solid: SolidBuilder): void {
  solid.group(around(YARD.promien_m, YARD.kat_deg), YARD.kat_deg, () => {
    addPlates(solid, [-13, 0, 1.5], 3, 5);
    addPlates(solid, [-13.5, 0, -7.5], -4, 3);
    addHullPieces(solid, [-8, 0, -15.5], 2);
    addPanels(solid, [3.5, 0, -16.5], -3);
    addBeams(solid, [13.5, 0, -14.5], 6);
  });
}

/** Wszystko, co leży wzdłuż drogi do bramy, między krawężnikiem a halami. */
function addRoadside(solid: SolidBuilder): void {
  const random = new SeededRandom(77);
  const edge = ROAD.szerokosc_m / 2;
  for (const side of [-1, 1]) {
    for (let z = -104; z > -182; z -= 9.5) {
      const place: Point3 = [side * (edge + random.between(6, 15)), 0, z + random.between(-2, 2)];
      const turn = random.between(-12, 12);
      random.pick([addPlates, addBeams, addCrates, addPanels])(solid, place, turn, 3);
    }
  }
  addPlates(solid, [-34, 0, -76], 12, 4);
  addBeams(solid, [-30, 0, -88], -8);
  addPanels(solid, [-48, 0, -70], 70);
  addHullPieces(solid, [-56, 0, -46], 80);
  addCrates(solid, [-46, 0, -34], 20);
  addPlates(solid, [-62, 0, -70], 86, 4);
  addCrates(solid, [14, 0, -62], 0);
  addBeams(solid, [20, 0, -70], 60);
  addWorkbench(solid, [-13, 0, -74], 4);
  addWorkbench(solid, [12.5, 0, -88], -6);
  addWorkbench(solid, [-40, 0, -58], 30);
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

/** Stół warsztatowy i spawarka z R9. */
function addWorkbench(solid: SolidBuilder, at: Point3, turnDeg: number): void {
  const { steel, wood, primer, rubber } = COLORS;
  solid.group(at, turnDeg, () => {
    solid.box([3, 0.16, 1.3], [0, 1, 0], wood);
    for (const x of [-1.3, 1.3]) {
      solid.box([0.14, 1, 1.1], [x, 0.5, 0], steel);
    }
    solid
      .box([1.4, 1.2, 1], [3.4, 0.8, 0.2], primer)
      .box([1.1, 0.1, 0.7], [3.4, 1.45, 0.2], steel)
      .rod([2.9, 0.22, -0.4], [2.9, 0.22, 0.8], 0.22, rubber, 10)
      .rod([3.9, 0.22, -0.4], [3.9, 0.22, 0.8], 0.22, rubber, 10);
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
