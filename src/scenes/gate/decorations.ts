import { type BufferGeometry, Euler, Quaternion } from 'three';
import { radians } from '../../angles.ts';
import { SeededRandom } from '../../random.ts';
import type { Point2, Point3 } from '../solidBuilder.ts';
import { createFlowerShapes } from './flowers.ts';
import { SPACE } from './gateSpace.ts';
import { BULBS, COLORS } from './palette.ts';
import type { Solids } from './structures.ts';

const { brama: GATE } = SPACE;
const GATE_HALF_M = GATE.szerokosc_m / 2;
/** Ozdoby wiszą na prętach od strony placu. */
const FRONT_Z = GATE.z_m + 0.05;

const WREATH = { y: GATE.wysokosc_m - 0.12, radiusM: 0.5, leaves: 120, flowers: 16, bulbs: 12 } as const;
/** Sznur żarówek od słupa do wianka: wysokość zawieszenia, zwis i liczba żarówek. */
const STRING = { y: GATE.wysokosc_m - 0.2, sagM: 0.34, bulbs: 11 } as const;
/** Ramy wśród kwiatów. Wypełnienie jest puste, bo nie wolno odtwarzać czytelnego obrazu ani portretu. */
const FRAME = { width: 0.7, height: 0.8, bar: 0.075, depth: 0.05 } as const;
/** Ramy wiszą przed liśćmi. */
const FRAME_Z = FRONT_Z + 0.055;

type Shapes = ReturnType<typeof createFlowerShapes>;
type FlowerName = Exclude<keyof Shapes, 'leaves'>;
/** Kwiat w kompozycji: miejsce względem środka ramy w metrach i wielkość. */
type Placed = readonly [flower: FlowerName, x: number, y: number, size?: number];

/** Tyle liści tworzy tło za kwiatami jednej ramy. */
const BACKGROUND_LEAVES = 70;

/** Kompozycje wokół ram, przeniesione z R5. Od strony środka bramy zostaje wolne miejsce na ludzi za kratą. */
const ARRANGEMENTS: readonly { x: number; y: number; flowers: readonly Placed[] }[] = [
  {
    x: -2.86,
    y: 1.52,
    flowers: [
      ['redHydrangea', -0.36, 0.45, 1.45], ['lily', -0.72, 0.28], ['lily', -0.53, 0.06, 1.2], ['pinkHydrangea', -0.68, -0.14, 0.75],
      ['spray', -0.66, 0.42, 1.05], ['spray', -0.52, 0.5], ['spray', -0.05, 0.42, 0.7],
      ['pinkHydrangea', 0.57, 0.3, 1.2], ['lily', 0.52, -0.16, 1.2], ['redHydrangea', 0.42, -0.5, 1.4], ['pinkHydrangea', 0.07, -0.55, 1.3],
      ['spray', 0.47, 0.42, 0.9], ['spray', 0.66, -0.12, 0.8], ['spray', 0.68, -0.36, 0.7], ['spray', -0.2, -0.66, 0.6],
      ['longTrail', -0.9, 0.02], ['longTrail', -0.78, -0.14, 0.85], ['shortTrail', -0.6, -0.2], ['shortTrail', -0.48, -0.12],
      ['shortTrail', 0.3, -0.62], ['shortTrail', 0.56, -0.58, 1.1], ['shortTrail', 0.44, -0.6, 0.9],
    ],
  },
  {
    x: 2.86,
    y: 1.52,
    flowers: [
      ['pinkHydrangea', 0.58, 0.46, 1.35], ['redHydrangea', 0.53, 0.1, 1.45], ['lily', 0.66, -0.2, 1.1], ['lily', 0.44, -0.4, 1.2],
      ['pinkHydrangea', 0.18, -0.58, 1.2], ['spray', 0.3, 0.42, 1.1], ['spray', 0.42, 0.5, 0.9],
      ['pinkHydrangea', -0.62, 0.3, 1.15], ['lily', -0.5, 0.06, 1.1], ['redHydrangea', -0.5, -0.3, 1.35],
      ['spray', -0.48, 0.36, 0.9], ['spray', -0.7, -0.04, 0.75], ['spray', -0.72, -0.34, 0.8], ['spray', -0.36, -0.52, 0.55],
      ['longTrail', 0.86, -0.02], ['longTrail', 0.76, -0.24, 0.85], ['shortTrail', 0.58, -0.5], ['shortTrail', 0.36, -0.62, 0.9],
      ['shortTrail', -0.2, -0.52, 1.1], ['shortTrail', -0.62, -0.42], ['shortTrail', -0.44, -0.46, 0.8],
    ],
  },
];
/** Wiązanki wetknięte między pręty, z dala od miejsc, w których ludzie podają sobie rzeczy. */
const BOUQUETS: readonly Point2[] = [[-1, 1.96], [1.8, 1.98], [-3.6, 0.62], [3.6, 0.6]];

/** Miejsce żarówki na sznurze albo wianku. */
export interface Bulb {
  place: Point3;
  color: string;
}

/** Kwiaty, wianek, żarówki i dwie ramy na bramie (F2-06, F2-07). Zwraca żarówki, żeby dostały poświatę. */
export function addDecorations(solids: Solids): Bulb[] {
  const random = new SeededRandom(27);
  const shapes = createFlowerShapes();
  const bulbs = [...addWreath(solids, shapes, random), ...addBulbStrings(solids)];
  for (const { x, y, flowers } of ARRANGEMENTS) {
    addFrame(solids, [x, y]);
    addArrangement(solids, shapes, random, [x, y], flowers);
  }
  BOUQUETS.forEach((place, index) => addBouquet(solids, shapes, random, place, index % 2 ? 'redFlower' : 'pinkHydrangea'));
  for (const { place, color } of bulbs) {
    solids.bright.ball(place, 0.034, color, 7);
    solids.lit.rod([place[0], place[1] + 0.03, place[2]], [place[0], place[1] + 0.06, place[2]], 0.013, COLORS.windowFrame, 5);
  }
  // Każdy kwiat ma na bramie własną kopię, więc wzory nie są już potrzebne.
  Object.values(shapes).flat().forEach((shape: BufferGeometry) => shape.dispose());
  return bulbs;
}

function addWreath({ lit }: Solids, shapes: Shapes, random: SeededRandom): Bulb[] {
  const { y, radiusM, leaves, flowers, bulbs } = WREATH;
  const around = (turn: number, radius: number, z: number): Point3 => {
    const angle = turn * 2 * Math.PI;
    return [Math.sin(angle) * radius, y + Math.cos(angle) * radius, FRONT_Z + z];
  };
  for (let i = 0; i < leaves; i++) {
    // Liście układają się wzdłuż obręczy, na przemian do środka i na zewnątrz.
    const outwards = i % 2 ? 1 : -1;
    const place = around(i / leaves, radiusM + outwards * random.between(0.02, 0.085), random.between(0.01, 0.05));
    const leaf = random.pick(shapes.leaves);
    const angleDeg = (i / leaves) * 360 + 90 - outwards * random.between(25, 65);
    lit.insert(leaf, place, turned(random, angleDeg, 18), random.between(0.85, 1.2));
  }
  for (let i = 0; i < flowers; i++) {
    const place = around((i + 0.5) / flowers, radiusM + random.between(-0.035, 0.035), 0.075);
    const flower = i % 8 < 4 ? shapes.redFlower : shapes.creamFlower;
    lit.insert(flower, place, turned(random, random.between(0, 72), 14), random.between(0.9, 1.15));
  }
  return Array.from({ length: bulbs }, (_, i): Bulb => ({
    place: around(i / bulbs, radiusM + (i % 2 ? 0.075 : -0.065), 0.13),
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
      FRONT_Z + 0.06,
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

/** Złocona rama ze ściętymi krawędziami i jasnym, pustym wypełnieniem. */
function addFrame({ lit }: Solids, [x, y]: Point2): void {
  const { gold, goldLight, goldDark, blankFill } = COLORS;
  const { width, height, bar, depth } = FRAME;
  const ring = (inset: number, z: number): Point3[] => {
    const [halfX, halfY] = [width / 2 - inset, height / 2 - inset];
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]): Point3 => [x + sx * halfX, y + sy * halfY, FRAME_Z + z]);
  };
  const profile = [ring(0, 0), ring(0, depth * 0.6), ring(bar * 0.28, depth), ring(bar * 0.62, depth * 0.8), ring(bar, depth * 0.25)];
  [goldDark, goldLight, gold, goldDark].forEach((color, step) => lit.strip(profile[step], profile[step + 1], color));
  lit.box([width - 2 * bar + 0.01, height - 2 * bar + 0.01, 0.01], [x, y, FRAME_Z + depth * 0.2], blankFill);
}

function addArrangement({ lit }: Solids, shapes: Shapes, random: SeededRandom, [frameX, frameY]: Point2, flowers: readonly Placed[]): void {
  for (const [flower, x, y, size = 1] of flowers) {
    const isTrail = flower === 'longTrail' || flower === 'shortTrail';
    const isSpray = flower === 'spray';
    const place: Point3 = [frameX + x, frameY + y, FRONT_Z + (isTrail ? 0.03 : isSpray ? 0.045 : flower === 'lily' ? 0.075 : 0.05)];
    // Gałązki i pędy odchylają się od ramy, a kwiaty patrzą trochę na boki.
    const leanDeg = isTrail ? -x * 6 : isSpray ? x * 34 : random.between(0, 360);
    lit.insert(shapes[flower], place, turned(random, leanDeg, isTrail || isSpray ? 4 : 8, [-y * 24, x * 28]), size);
    if (!isTrail) {
      addCollar(lit, shapes, random, place, isSpray ? 2 : 7, size);
    }
  }
  const heads = flowers.filter(([flower]) => flower !== 'longTrail' && flower !== 'shortTrail');
  for (let i = 0; i < BACKGROUND_LEAVES; i++) {
    const [, x, y] = random.pick(heads);
    const place: Point3 = [
      frameX + x * random.between(0.85, 1.08) + random.between(-0.13, 0.13),
      frameY + y + random.between(-0.17, 0.13),
      FRONT_Z + random.between(0.005, 0.02),
    ];
    lit.insert(random.pick(shapes.leaves), place, turned(random, random.between(0, 360), 14), random.between(0.9, 1.35));
  }
}

/** Liście wystające spod kwiatu. */
function addCollar(lit: Solids['lit'], shapes: Shapes, random: SeededRandom, [x, y, z]: Point3, leaves: number, size: number): void {
  const first = random.between(0, 360);
  for (let i = 0; i < leaves; i++) {
    const angleDeg = first + (i / leaves) * 360 + random.between(-20, 20);
    const reach = 0.062 * size;
    const [dx, dy] = [Math.sin(radians(angleDeg)) * reach, Math.cos(radians(angleDeg)) * reach];
    const leaf = random.pick(shapes.leaves);
    const place: Point3 = [x + dx, y + dy, Math.min(z, FRONT_Z + 0.03) - random.between(0, 0.015)];
    lit.insert(leaf, place, turned(random, angleDeg, 12), random.between(0.9, 1.2) * Math.min(1.25, size));
  }
}

function addBouquet({ lit }: Solids, shapes: Shapes, random: SeededRandom, [x, y]: Point2, main: FlowerName): void {
  const z = FRONT_Z + 0.045;
  for (let i = 0; i < 5; i++) {
    lit.beam([x + (i - 2) * 0.012, y - 0.24, z], [x + (i - 2) * 0.03, y, z], 0.007, COLORS.leafDark);
    lit.insert(random.pick(shapes.leaves), [x + (i - 2) * 0.03, y - 0.03, z], turned(random, (i - 2) * 32, 14), random.between(0.9, 1.2));
  }
  lit.box([0.066, 0.03, 0.03], [x, y - 0.15, z], COLORS.blankFill);
  const heads: readonly Placed[] = [
    [main, 0, 0.11, 0.8],
    ['creamFlower', -0.095, 0.05, 0.95],
    ['pinkFlower', 0.09, 0.04, 1.3],
    ['creamFlower', 0.055, 0.17, 0.75],
    ['pinkFlower', -0.07, 0.15, 1.15],
  ];
  for (const [flower, dx, dy, size] of heads) {
    const turn = turned(random, random.between(0, 72), 10, [-dy * 60, dx * 200]);
    lit.insert(shapes[flower], [x + dx, y + dy, z + 0.035], turn, size);
  }
}

/**
 * Obrót kształtu, który patrzy na plac.
 * @param angleDeg kierunek jego góry: zero to pion, plus to prawa strona patrzącego
 * @param swayDeg zakres losowego odchylenia
 * @param lean dodatkowe pochylenie do dołu i w prawo
 */
function turned(random: SeededRandom, angleDeg: number, swayDeg: number, [down, right]: Point2 = [0, 0]): Quaternion {
  const sway = () => random.between(-swayDeg, swayDeg);
  const facing = new Quaternion().setFromEuler(new Euler(radians(down + sway()), radians(right + sway()), 0, 'YXZ'));
  return facing.multiply(new Quaternion().setFromEuler(new Euler(0, 0, -radians(angleDeg))));
}
