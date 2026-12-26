import scena2 from '../../../content/scena2.json' with { type: 'json' };
import { SeededRandom } from '../../random.ts';
import type { Point2, Point3, Section, SolidBuilder } from '../solidBuilder.ts';
import { barsOfWing, HORNS, SPACE } from './gateSpace.ts';
import { COLORS } from './palette.ts';

const { brama: GATE, biuro_przepustek: OFFICE, slup_z_glosnikami: POLE } = SPACE;
const GATE_HALF_M = GATE.szerokosc_m / 2;

/** Bryły oświetlone przez lampy i osobno to, co samo świeci: szyby, klosze i żarówki. */
export interface Solids {
  lit: SolidBuilder;
  bright: SolidBuilder;
}

/** Słupy bramy i środek kloszy latarni na ich przodzie. */
const POST = { x: GATE_HALF_M + 0.47, widthM: 0.88, heightM: 3.35 } as const;
export const LANTERNS: readonly Point3[] = [-1, 1].map((side) => [side * POST.x, 2.3, GATE.z_m + POST.widthM / 2 + 0.2]);

/** Latarnie uliczne stoją tam, gdzie światła, które mają słup. */
export const STREET_LAMPS: readonly Point3[] = scena2.swiatlo.lampy
  .filter(({ slup }) => slup)
  .map(({ x_m, y_m, z_m }) => [x_m, y_m, z_m]);

/** Brama nr 2 według R5: dwa zamknięte skrzydła ze stalowych prętów między tynkowanymi słupami. */
export function addGate({ lit, bright }: Solids): void {
  const { steel, steelLight, plaster, plasterDark, coping, windowFrame, lampGlass } = COLORS;
  const { z_m: z, wysokosc_m: height } = GATE;
  for (const side of [-1, 1]) {
    for (const x of [0.055, GATE_HALF_M - 0.05]) {
      lit.box([0.09, height - 0.06, 0.08], [side * x, height / 2 + 0.03, z], steel);
    }
    // Poprzeczki omijają wysokość, na której dłonie sięgają między pręty.
    for (const y of [0.16, 0.66, 2.3, height - 0.04]) {
      lit.box([GATE_HALF_M - 0.1, 0.075, 0.055], [(side * GATE_HALF_M) / 2, y, z], steel);
    }
    for (const x of barsOfWing()) {
      lit.rod([side * x, 0.12, z], [side * x, height + 0.02, z], 0.0155, steelLight, 6);
    }
    lit.box([0.17, 0.26, 0.1], [side * 0.09, 1.02, z + 0.01], steel);
    lit
      .box([POST.widthM + 0.14, 1, POST.widthM + 0.14], [side * POST.x, 0.5, z], plasterDark)
      .box([POST.widthM, POST.heightM - 1, POST.widthM], [side * POST.x, 1 + (POST.heightM - 1) / 2, z], plaster)
      .box([POST.widthM + 0.18, 0.16, POST.widthM + 0.18], [side * POST.x, POST.heightM + 0.08, z], coping)
      .box([POST.widthM - 0.1, 0.14, POST.widthM - 0.1], [side * POST.x, POST.heightM + 0.23, z], coping);
  }
  for (const [x, y, lampZ] of LANTERNS) {
    lit
      .beam([x, y + 0.34, z + POST.widthM / 2], [x, y + 0.34, lampZ], 0.035, windowFrame)
      .box([0.26, 0.05, 0.26], [x, y + 0.2, lampZ], windowFrame)
      .box([0.12, 0.1, 0.12], [x, y + 0.27, lampZ], windowFrame)
      .box([0.17, 0.04, 0.17], [x, y - 0.19, lampZ], windowFrame);
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      lit.beam([x + dx * 0.075, y - 0.18, lampZ + dz * 0.075], [x + dx * 0.11, y + 0.19, lampZ + dz * 0.11], 0.018, windowFrame);
    }
    bright.box([0.14, 0.32, 0.14], [x, y, lampZ], lampGlass);
  }
}

/** Mur jest długi, ale tylko jego bliska część łapie światło lamp i wymaga gęstej siatki. */
const WALL_REACH_M = { near: 15, far: 48 } as const;

/** Mur stoczni po obu stronach bramy i biura. */
export function addWalls(near: Solids, far: Solids): void {
  const inner = POST.x + POST.widthM / 2;
  const officeEnd = OFFICE.x_m + OFFICE.szerokosc_m / 2;
  addWall(near, -WALL_REACH_M.near, -inner);
  addWall(near, officeEnd, WALL_REACH_M.near);
  addWall(far, -WALL_REACH_M.far, -WALL_REACH_M.near);
  addWall(far, WALL_REACH_M.near, WALL_REACH_M.far);
}

function addWall({ lit }: Solids, from: number, to: number): void {
  const { concrete, coping, plasterDark } = COLORS;
  const [middle, length, z] = [(from + to) / 2, to - from, GATE.z_m - 0.1];
  lit
    .box([length, 2.2, 0.26], [middle, 1.1, z], concrete)
    .box([length, 0.5, 0.34], [middle, 0.25, z], plasterDark)
    .box([length, 0.12, 0.4], [middle, 2.26, z], coping);
  for (let x = from + 1.5; x < to; x += 3) {
    lit.box([0.34, 2.3, 0.36], [x, 1.15, z], concrete);
  }
}

/** Biuro przepustek po prawej stronie bramy: okno, drzwi ze stopniami i czterospadowy dach. */
export function addPassOffice({ lit, bright }: Solids): void {
  const { plaster, plasterDark, roof, door, windowFrame, window, concrete, steel } = COLORS;
  const { x_m: x, z_m: z, szerokosc_m: width, glebokosc_m: depth, wysokosc_m: height } = OFFICE;
  const front = z + depth / 2;
  lit
    .box([width, height, depth], [x, height / 2, z], plaster)
    .box([width + 0.1, 0.62, depth + 0.1], [x, 0.31, z], plasterDark)
    .loft(hipRoof(width + 0.8, depth + 0.9, 1.15), [x, height, z - (depth + 0.9) / 2], roof)
    .box([width + 0.7, 0.14, depth + 0.8], [x, height - 0.02, z], plasterDark);

  const windowX = x - width / 2 + 1.95;
  lit.box([2.7, 1.16, 0.08], [windowX, 2.18, front + 0.02], windowFrame);
  for (const [paneX, paneWidth] of [[-0.93, 0.66], [-0.1, 0.84], [0.83, 0.8]]) {
    bright.box([paneWidth, 1, 0.03], [windowX + paneX, 2.18, front + 0.06], window);
  }

  const doorX = x + width / 2 - 1.35;
  lit
    .box([1.16, 2.5, 0.08], [doorX, 1.62, front + 0.02], windowFrame)
    .box([0.96, 1.86, 0.06], [doorX, 1.33, front + 0.06], door)
    .box([1.5, 0.2, 0.72], [doorX, 0.1, front + 0.36], concrete)
    .box([1.3, 0.2, 0.42], [doorX, 0.3, front + 0.22], concrete)
    .rod([doorX + 0.95, 0, front + 0.1], [doorX + 0.95, height, front + 0.1], 0.05, steel, 8);
  bright
    .box([0.96, 0.42, 0.03], [doorX, 2.58, front + 0.06], window)
    .box([0.46, 0.72, 0.03], [doorX, 1.8, front + 0.09], window);
}

/** Dach czterospadowy jako bryła rozpięta od tyłu do przodu. */
function hipRoof(width: number, depth: number, height: number): Section[] {
  const eave = (inset: number, top: number): Point2[] => [
    [-width / 2, 0],
    [width / 2, 0],
    [width / 2 - inset, top],
    [-width / 2 + inset, top],
  ];
  const slope = depth / 2;
  return [
    { z: 0, outline: eave(0.02, 0.02) },
    { z: slope - 0.05, outline: eave(slope, height) },
    { z: slope + 0.05, outline: eave(slope, height) },
    { z: depth, outline: eave(0.02, 0.02) },
  ];
}

/** Słup z tubami głośników. Tuby wiszą na różnych wysokościach, więc słup nie przypomina krzyża. */
export function addLoudspeakers({ lit }: Solids): void {
  const { wood, horn, hornInside, steel } = COLORS;
  lit.rod([POLE.x_m, 0, POLE.z_m], [POLE.x_m, POLE.wysokosc_m, POLE.z_m], 0.11, wood, 10);
  const circle = (radius: number): Point2[] =>
    Array.from({ length: 16 }, (_, i) => [radius * Math.cos((i * Math.PI) / 8), radius * Math.sin((i * Math.PI) / 8)]);
  for (const { place, yawDeg } of HORNS) {
    lit.beam([POLE.x_m, place[1] - 0.05, POLE.z_m], [place[0], place[1] - 0.05, place[2]], 0.05, steel);
    lit.group(place, yawDeg, () => {
      const flare = [[-0.16, 0.08], [0, 0.085], [0.14, 0.12], [0.3, 0.2], [0.4, 0.3]] as const;
      lit
        .loft(flare.map(([z, radius]) => ({ z, outline: circle(radius) })), [0, 0, 0], horn)
        .loft([{ z: 0.4, outline: circle(0.27) }, { z: 0.405, outline: circle(0.265) }], [0, 0, 0], hornInside)
        .loft([{ z: 0.405, outline: circle(0.09) }, { z: 0.43, outline: circle(0.07) }], [0, 0, 0], horn);
    });
  }
}

export function addStreetLamps({ lit, bright }: Solids): void {
  const { steel, lampGlass } = COLORS;
  for (const [x, y, z] of STREET_LAMPS) {
    // Wysięgnik jest zwrócony w stronę środka placu.
    const out = x < 0 ? -1.3 : 1.3;
    lit
      .rod([x + out, 0, z], [x + out, y + 0.1, z], 0.07, steel, 8)
      .beam([x + out, y + 0.1, z], [x, y + 0.22, z], 0.07, steel)
      .rod([x, y + 0.06, z], [x, y + 0.24, z], 0.2, steel, 10);
    bright.ball([x, y, z], [0.15, 0.11, 0.15], lampGlass, 10);
  }
}

/** Krzewy przy murze i słupach bramy, jak na R5. */
export function addBushes({ lit }: Solids): void {
  const random = new SeededRandom(80);
  const wall = GATE.z_m + 0.45;
  for (const [x, z, size] of [[-5.75, wall, 0.5], [-6.7, wall, 0.62], [-10.5, wall, 0.6], [5.25, wall, 0.34], [12.1, wall, 0.62], [13.2, wall, 0.5]]) {
    for (let i = 0; i < 5; i++) {
      const radius = size * random.between(0.6, 0.95);
      const place: Point3 = [x + random.between(-0.5, 0.5) * size * 1.4, radius * 0.62, z + random.between(-0.3, 0.4) * size];
      lit.ball(place, [radius, radius * 0.85, radius], i % 2 ? COLORS.bush : COLORS.leafDark, 6);
    }
  }
}
