import { Euler, Quaternion, Vector3 } from '@iwsdk/core';
import { SeededRandom } from '../../random.ts';
import type { Point3 } from '../solidBuilder.ts';
import { SPACE } from './gateSpace.ts';
import { type Blossom, BLOSSOMS, BULBS, COLORS } from './palette.ts';
import type { Solids } from './structures.ts';

const { brama: GATE } = SPACE;
const GATE_HALF_M = GATE.szerokosc_m / 2;
/** Ozdoby wiszą na prętach od strony placu. */
const FRONT_Z = GATE.z_m + 0.06;

const WREATH = { y: GATE.wysokosc_m - 0.12, radiusM: 0.5, thicknessM: 0.15, bulbs: 12 } as const;
/** Sznur żarówek od słupa do wianka: wysokość zawieszenia, zwis i liczba żarówek. */
const STRING = { y: GATE.wysokosc_m - 0.2, sagM: 0.34, bulbs: 11 } as const;
/** Ramy wśród kwiatów. Wypełnienie jest puste, bo nie wolno odtwarzać czytelnego obrazu ani portretu. */
const FRAMES = [
  { x: -2.75, y: 1.5 },
  { x: 2.85, y: 1.5 },
] as const;
const FRAME_M = { width: 0.72, height: 0.84 } as const;

/** Miejsce żarówki na sznurze albo wianku. */
export interface Bulb {
  place: Point3;
  color: string;
}

/** Kwiaty, wianek, żarówki i dwie ramy na bramie (F2-06, F2-07). Zwraca żarówki, żeby dostały poświatę. */
export function addDecorations(solids: Solids): Bulb[] {
  const random = new SeededRandom(27);
  const bulbs = [...addWreath(solids, random), ...addBulbStrings(solids)];
  for (const { x, y } of FRAMES) {
    addFrame(solids, x, y);
    addArrangement(solids, random, x, y);
  }
  // Pojedyncze wiązanki wetknięte między pręty, z dala od miejsca, w którym gracz podaje paczkę.
  for (const [x, y] of [[-3.72, 1.05], [-1.68, 0.95], [-0.75, 1.9], [3.75, 1.1], [2.02, 0.92]] as const) {
    addBouquet(solids, random, [x, y, FRONT_Z]);
  }
  for (const { place, color } of bulbs) {
    solids.bright.ball(place, 0.034, color, 7);
    solids.lit.rod([place[0], place[1] + 0.03, place[2]], [place[0], place[1] + 0.06, place[2]], 0.013, COLORS.windowFrame, 5);
  }
  return bulbs;
}

function addWreath(solids: Solids, random: SeededRandom): Bulb[] {
  const { y, radiusM, thicknessM } = WREATH;
  const around = (angle: number, radius: number, z: number): Point3 => [
    Math.sin(angle) * radius,
    y + Math.cos(angle) * radius,
    FRONT_Z + z,
  ];
  for (let i = 0; i < 96; i++) {
    const angle = (i / 96) * 2 * Math.PI;
    const place = around(angle + random.between(-0.05, 0.05), radiusM + random.between(-0.7, 0.7) * thicknessM, random.between(0.01, 0.1));
    addLeaf(solids, random, place, angle + random.between(0.8, 2.3));
  }
  for (let i = 0; i < 16; i++) {
    const place = around((i / 16) * 2 * Math.PI + random.between(-0.06, 0.06), radiusM + random.between(-0.3, 0.3) * thicknessM, 0.12);
    addBlossom(solids, random, place, i % 2 ? BLOSSOMS.cream : BLOSSOMS.red, random.between(0.06, 0.085));
  }
  return Array.from({ length: WREATH.bulbs }, (_, i): Bulb => ({
    place: around(((i + 0.5) / WREATH.bulbs) * 2 * Math.PI, radiusM + (i % 2 ? 0.07 : -0.06), 0.15),
    color: BULBS[i % BULBS.length],
  }));
}

/** Dwa zwisające sznury, po jednym na skrzydło bramy. */
function addBulbStrings({ lit }: Solids): Bulb[] {
  const { y, sagM, bulbs } = STRING;
  return [-1, 1].flatMap((side) => {
    const [from, to] = [WREATH.radiusM * 0.86, GATE_HALF_M - 0.05];
    const at = (share: number): Point3 => [
      side * (from + (to - from) * share),
      y - sagM * 4 * share * (1 - share),
      FRONT_Z + 0.05,
    ];
    const steps = 14;
    for (let i = 0; i < steps; i++) {
      lit.rod(at(i / steps), at((i + 1) / steps), 0.008, COLORS.windowFrame, 4);
    }
    return Array.from({ length: bulbs }, (_, i): Bulb => {
      const [x, height, z] = at((i + 0.7) / (bulbs + 0.4));
      return { place: [x, height - 0.075, z], color: BULBS[(i * 2 + (side > 0 ? 1 : 0)) % BULBS.length] };
    });
  });
}

function addFrame({ lit }: Solids, x: number, y: number): void {
  const { gold, blankFill } = COLORS;
  const { width, height } = FRAME_M;
  for (const side of [-1, 1]) {
    lit
      .box([0.07, height, 0.06], [x + (side * width) / 2, y, FRONT_Z + 0.06], gold)
      .box([width + 0.07, 0.07, 0.06], [x, y + (side * height) / 2, FRONT_Z + 0.06], gold);
  }
  lit.box([width, height, 0.03], [x, y, FRONT_Z + 0.04], blankFill);
}

/**
 * Kompozycja kwiatów wokół ramy: gęściej w dwóch przeciwległych rogach, z pędami liści opadającymi w dół.
 */
function addArrangement(solids: Solids, random: SeededRandom, x: number, y: number): void {
  const towardsCenter = -Math.sign(x);
  for (const [cornerX, cornerY, amount] of [[-towardsCenter, 0.55, 16], [towardsCenter, -0.5, 14], [towardsCenter, 0.6, 9]] as const) {
    const middle: Point3 = [x + cornerX * (FRAME_M.width / 2 + 0.14), y + cornerY * (FRAME_M.height / 2 + 0.1), FRONT_Z + 0.07];
    for (let i = 0; i < amount * 2.4; i++) {
      const place: Point3 = [middle[0] + random.between(-0.27, 0.27), middle[1] + random.between(-0.36, 0.3), middle[2] - 0.03];
      addLeaf(solids, random, place, random.between(1.6, 4.7));
    }
    for (let i = 0; i < amount; i++) {
      const place: Point3 = [
        middle[0] + random.between(-0.22, 0.22),
        middle[1] + random.between(-0.26, 0.22),
        middle[2] + random.between(0.03, 0.09),
      ];
      if (i % 4 === 0) {
        addLily(solids, random, place);
      } else {
        addBlossom(solids, random, place, random.pick([BLOSSOMS.red, BLOSSOMS.red, BLOSSOMS.pink, BLOSSOMS.yellow]), random.between(0.05, 0.085));
      }
    }
    addSpray(solids, random, [middle[0] + cornerX * 0.12, middle[1] + 0.16, middle[2]], cornerX * 0.5);
    for (let i = 0; i < 3; i++) {
      addTrail(solids, random, [middle[0] + cornerX * random.between(-0.02, 0.26), middle[1] - 0.2, middle[2] - 0.02], random.between(0.25, 0.5));
    }
  }
}

function addBouquet(solids: Solids, random: SeededRandom, [x, y, z]: Point3): void {
  const main = random.pick([BLOSSOMS.red, BLOSSOMS.pink, BLOSSOMS.cream]);
  for (let i = 0; i < 9; i++) {
    const [dx, dy] = [random.between(-0.12, 0.12), random.between(0.02, 0.26)];
    addLeaf(solids, random, [x + dx * 0.7, y + dy - 0.14, z + 0.03], random.between(-0.5, 0.5));
    addBlossom(solids, random, [x + dx, y + dy, z + random.between(0.04, 0.09)], i % 3 ? main : BLOSSOMS.yellow, random.between(0.04, 0.06));
  }
}

/** Kwiat z dwóch warstw: ciemniejszych płatków na zewnątrz i jaśniejszego środka. */
function addBlossom({ lit }: Solids, random: SeededRandom, [x, y, z]: Point3, [petals, middle]: Blossom, radiusM: number): void {
  const lean = tilt(random, 0.45);
  const front = new Vector3(0, 0, radiusM * 0.32).applyQuaternion(lean);
  lit
    .ball([x, y, z], [radiusM, radiusM, radiusM * 0.45], petals, 7, lean)
    .ball([x + front.x, y + front.y, z + front.z], [radiusM * 0.6, radiusM * 0.6, radiusM * 0.36], middle, 5, lean);
}

/** Lilia: sześć podłużnych płatków i żółty środek. */
function addLily({ lit }: Solids, random: SeededRandom, [x, y, z]: Point3): void {
  const lean = tilt(random, 0.35);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * 2 * Math.PI;
    const offset = new Vector3(Math.sin(angle), Math.cos(angle), 0.3).multiplyScalar(0.066).applyQuaternion(lean);
    const petal = lean.clone().multiply(new Quaternion().setFromEuler(new Euler(0.4 * Math.cos(angle), -0.4 * Math.sin(angle), -angle)));
    lit.ball([x + offset.x, y + offset.y, z + offset.z], [0.027, 0.072, 0.01], BLOSSOMS.cream[0], 4, petal);
  }
  lit.ball([x, y, z + 0.025], 0.018, BLOSSOMS.yellow[0], 5);
}

/** Gałązka drobnych żółtych kwiatów wystająca w górę. */
function addSpray({ lit }: Solids, random: SeededRandom, [x, y, z]: Point3, lean: number): void {
  for (let i = 0; i < 11; i++) {
    const along = i / 10;
    const place: Point3 = [x + (lean * along * 0.4 + random.between(-0.05, 0.05)), y + along * 0.36, z + random.between(0, 0.05)];
    lit.ball(place, 0.036 - along * 0.018, BLOSSOMS.yellow[i % 2], 5);
  }
}

/** Pęd z parami liści, który zwisa między prętami. */
function addTrail(solids: Solids, random: SeededRandom, [x, y, z]: Point3, lengthM: number): void {
  const drift = random.between(-0.12, 0.12);
  const pairs = Math.round(lengthM / 0.075);
  for (let i = 0; i < pairs; i++) {
    const along = i / pairs;
    for (const side of [-1, 1]) {
      addLeaf(solids, random, [x + drift * along + side * 0.035, y - along * lengthM, z], Math.PI - side * 0.7);
    }
  }
}

/** @param angle kierunek, w który wystaje liść: zero to góra, dodatni w prawo */
function addLeaf({ lit }: Solids, random: SeededRandom, place: Point3, angle: number): void {
  const turn = new Quaternion().setFromEuler(new Euler(random.between(-0.5, 0.5), random.between(-0.6, 0.6), -angle));
  const lengthM = random.between(0.07, 0.12);
  lit.ball(place, [lengthM * 0.32, lengthM, 0.008], random.between(0, 1) > 0.4 ? COLORS.leaf : COLORS.leafDark, 4, turn);
}

function tilt(random: SeededRandom, reach: number): Quaternion {
  return new Quaternion().setFromEuler(new Euler(random.between(-reach, reach), random.between(-reach, reach), random.between(0, 3)));
}
