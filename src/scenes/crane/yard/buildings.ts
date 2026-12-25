import type { Point3, SolidBuilder } from '../../solidBuilder.ts';
import { SeededRandom } from '../../../random.ts';
import { SPACE } from '../craneState.ts';
import { COLORS } from '../palette.ts';

type Hall = (typeof SPACE.hale)[number];

const BAY_M = 9;

/** Hale, mur z bramą nr 2, budynek przy placu i niska zabudowa za murem. */
export function addBuildings(solid: SolidBuilder): void {
  SPACE.hale.forEach((hall) => addHall(solid, hall));
  addGate(solid);
  addOffice(solid);
  addCity(solid);
}

/** Hala według R4 i R9: rytm słupów, pas okien pod dachem, wrota i świetliki. */
function addHall(solid: SolidBuilder, hall: Hall): void {
  const { x_m: x, z_m: z, szerokosc_m: width, wysokosc_m: height, dlugosc_m: length } = hall;
  const { hall: wall, hallDark } = COLORS;
  // Wrota i okna od strony drogi. Hale po lewej są od tej strony w słońcu, a po prawej w cieniu.
  const roadSide = -Math.sign(x);
  const front = roadSide * (width / 2);
  solid.group([x, 0, z], 0, () => {
    solid
      .box([width, height, length], [0, height / 2, 0], wall)
      .box([width + 0.3, 1, length + 0.3], [0, 0.5, 0], hallDark);
    addHallRoof(solid, hall);
    addHallFront(solid, hall, front, roadSide);
    addHallGable(solid, hall);
  });
}

function addHallRoof(solid: SolidBuilder, { szerokosc_m: width, wysokosc_m: height, dlugosc_m: length }: Hall): void {
  const { roof, roofRib, skylight, hallTrim } = COLORS;
  const rise = width * 0.15;
  const eave = width / 2 + 0.9;
  solid
    .prism([[-eave, 0], [eave, 0], [0, rise]], length + 1.8, [0, height, -length / 2 - 0.9], roof)
    .box([0.35, 0.5, length + 1.8], [-eave, height, 0], hallTrim)
    .box([0.35, 0.5, length + 1.8], [eave, height, 0], hallTrim)
    // Świetlik wzdłuż kalenicy.
    .box([width * 0.2, 1.5, length * 0.86], [0, height + rise + 0.1, 0], skylight)
    .prism(
      [[-width * 0.12, 0], [width * 0.12, 0], [0, 0.9]],
      length * 0.88,
      [0, height + rise + 0.85, -length * 0.44],
      roof,
    );
  for (let along = -length / 2 + 3; along < length / 2; along += 6) {
    for (const side of [-1, 1]) {
      solid.beam([side * eave, height + 0.12, along], [side * width * 0.1, height + rise * 0.8 + 0.1, along], 0.22, roofRib);
    }
  }
}

function addHallFront(solid: SolidBuilder, hall: Hall, front: number, roadSide: number): void {
  const { wysokosc_m: height, dlugosc_m: length } = hall;
  const { hallTrim, window, windowShade, door, doorway, steel, lamp } = COLORS;
  const glass = roadSide > 0 ? window : windowShade;
  const bays = Math.floor(length / BAY_M);
  const bayM = length / bays;
  const windowY = height * 0.79;
  const windowM = height * 0.17;
  for (let bay = 0; bay <= bays; bay++) {
    solid.box([0.5, height, 0.7], [front, height / 2, -length / 2 + bay * bayM], hallTrim);
  }
  for (let bay = 0; bay < bays; bay++) {
    const middle = -length / 2 + (bay + 0.5) * bayM;
    solid.box([0.16, windowM, bayM - 1.6], [front, windowY, middle], glass);
    for (let pane = 1; pane < 5; pane++) {
      solid.box([0.22, windowM, 0.12], [front, windowY, middle - (bayM - 1.6) / 2 + (pane * (bayM - 1.6)) / 5], steel);
    }
    if (bay % 2 === 0) {
      const [doorM, doorHeight] = [bayM * 0.62, height * 0.58];
      solid
        .box([0.2, doorHeight, doorM], [front, doorHeight / 2, middle], doorway)
        // Uchylone skrzydło i lampa nad wrotami.
        .box([0.4, doorHeight, doorM * 0.5], [front + roadSide * 0.1, doorHeight / 2, middle + doorM * 0.5], door)
        .box([0.5, 0.4, doorM * 1.7], [front, doorHeight + 0.2, middle + doorM * 0.2], steel)
        .box([1, 0.16, 0.5], [front + roadSide * 0.6, doorHeight + 1, middle], steel)
        .box([0.5, 0.18, 0.4], [front + roadSide * 0.85, doorHeight + 0.85, middle], lamp);
    } else {
      solid.box([0.16, height * 0.22, bayM * 0.5], [front, height * 0.32, middle], glass);
    }
  }
}

/** Ściana szczytowa zwrócona do żurawia. */
function addHallGable(solid: SolidBuilder, hall: Hall): void {
  const { szerokosc_m: width, wysokosc_m: height, dlugosc_m: length } = hall;
  const { hallTrim, windowShade, door, doorway, steel } = COLORS;
  const near = length / 2;
  for (const share of [-0.5, -0.25, 0.25, 0.5]) {
    solid.box([0.6, height, 0.5], [share * width, height / 2, near], hallTrim);
  }
  const doorM = width * 0.34;
  solid
    .box([doorM, height * 0.66, 0.2], [0, height * 0.33, near], doorway)
    .box([doorM * 0.42, height * 0.66, 0.4], [doorM * 0.52, height * 0.33, near + 0.12], door)
    .box([doorM * 1.9, 0.45, 0.5], [doorM * 0.25, height * 0.67, near], steel)
    .box([width * 0.62, height * 0.12, 0.16], [0, height * 0.86, near], windowShade)
    .box([width * 0.16, height * 0.24, 0.16], [-width * 0.375, height * 0.42, near], windowShade)
    .box([width * 0.16, height * 0.24, 0.16], [width * 0.375, height * 0.42, near], windowShade);
}

/** Mur z zamkniętą bramą z prętów. Za nim jest miasto. */
function addGate(solid: SolidBuilder): void {
  const { z_m: z, szerokosc_m: width, wysokosc_m: height } = SPACE.brama;
  const { hall, hallDark, hallTrim, roof, steel, window } = COLORS;
  solid.group([0, 0, z], 0, () => {
    for (const side of [-1, 1]) {
      const wallM = side < 0 ? 150 : 68;
      solid
        .box([wallM, 3.2, 0.7], [side * (width / 2 + 1 + wallM / 2), 1.6, 0], hall)
        .box([wallM, 0.3, 1], [side * (width / 2 + 1 + wallM / 2), 3.3, 0], hallTrim)
        .box([1.3, height + 1.7, 1.5], [side * (width / 2 + 0.65), (height + 1.7) / 2, 0], hallDark)
        .box([1.6, 0.35, 1.8], [side * (width / 2 + 0.65), height + 1.8, 0], hallTrim);
      for (const level of [0.3, height / 2, height]) {
        solid.box([width / 2 - 0.1, 0.18, 0.18], [side * width * 0.25, level, 0], steel);
      }
    }
    for (let x = -width / 2 + 0.25; x < width / 2; x += 0.4) {
      solid.box([0.1, height, 0.1], [x, height / 2, 0], steel);
    }
    // Niski budynek obok bramy.
    solid
      .box([13, 4.4, 7], [15.5, 2.2, 5], hall)
      .box([14, 0.5, 8], [15.5, 4.6, 5], roof)
      .box([9, 1.3, 0.2], [15.5, 2.7, 8.6], window);
  });
}

/** Trzypiętrowy budynek biurowy po lewej stronie placu. */
function addOffice(solid: SolidBuilder): void {
  const { hall, hallDark, hallTrim, roof, windowShade, window } = COLORS;
  solid.group([-68, 0, SPACE.brama.z_m + 30], 0, () => {
    solid
      .box([30, 14, 34], [0, 7, 0], hall)
      .box([30.4, 1.2, 34.4], [0, 0.6, 0], hallDark)
      .box([31.4, 0.8, 35.4], [0, 14.4, 0], roof);
    for (let floor = 0; floor < 4; floor++) {
      const y = 2.6 + floor * 3.3;
      solid.box([0.3, 0.3, 34], [15, y - 1.1, 0], hallTrim);
      for (let along = -14.5; along < 15; along += 3.6) {
        solid.box([0.2, 1.7, 1.9], [15, y, along], window);
      }
      for (let across = -12; across < 13; across += 4) {
        solid.box([2.1, 1.7, 0.2], [across, y, 17], windowShade);
      }
    }
  });
}

/** Dachy i kominy miasta za bramą, prawie w kolorze mgły. Bez budynków, które ktoś mógłby rozpoznać. */
function addCity(solid: SolidBuilder): void {
  const { city, hallDark } = COLORS;
  const random = new SeededRandom(41);
  for (let i = 0; i < 64; i++) {
    const row = i % 4;
    const place: Point3 = [random.between(-330, 70), 0, SPACE.brama.z_m - 34 - row * 44 - random.between(0, 20)];
    const [width, height] = [random.between(14, 46), random.between(8, 15) + row * 3];
    solid.box([width, height, 14], [place[0], height / 2, place[2]], random.pick([city, hallDark]));
    if (random.between(0, 1) > 0.5) {
      solid.prism([[-width / 2, 0], [width / 2, 0], [0, 4]], 14, [place[0], height, place[2] - 7], city);
    }
  }
  for (const [x, height] of [[-150, 46], [-142, 40], [-262, 52]] as const) {
    solid.rod([x, 0, -420], [x, height, -420], 2.2, city, 10);
  }
}
