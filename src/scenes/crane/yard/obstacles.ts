import { radians } from '../../../angles.ts';
import type { SeededRandom } from '../../../random.ts';
import type { Point2 } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { CRANE_FEET } from './cranes.ts';
import { around } from './polar.ts';
import { TRESTLES } from './slipway.ts';
import { STACK_KINDS } from './stacks.ts';
import { hasWelder, stationFacing, STATIONS, WELDER_AT_M, WORKPIECE_HALF_M } from './stations.ts';

/** Prostokąt na ziemi, przez który nikt nie przejdzie. */
interface Obstacle {
  x: number;
  z: number;
  sin: number;
  cos: number;
  halfX: number;
  halfZ: number;
}

/** Tyle miejsca od środka człowieka do rzeczy wystarcza, żeby jej nie dotykał. */
export const ROOM_M = 0.35;
/** Metr drogi przez przeszkodę jest gorszy niż tyle metrów naokoło. */
const BLOCKED_COSTS = 25;
/** W której części drogi człowiek może skręcić i o ile zboczyć. */
const BENDS_AT = [0.5, 0.3, 0.7, 0.12, 0.88] as const;
const ASIDE_M = [0, 1.5, -1.5, 3, -3, 5, -5, 7.5, -7.5, 11, -11, 15, -15] as const;
/** Kto stoi przy stanowisku, może najpierw odejść od niego w dowolną stronę na taką odległość. */
const STEP_ASIDE_M = [2, 3.5, 6, 10] as const;
const SIDES = 16;

const OBSTACLES = findObstacles();

/** Odległość od najbliższego stosu, stanowiska, kozła, stopy żurawia albo hali. W środku przeszkody jest ujemna. */
export function clearanceM([x, z]: Point2): number {
  let nearest = Infinity;
  for (const { x: middleX, z: middleZ, sin, cos, halfX, halfZ } of OBSTACLES) {
    const [dx, dz] = [x - middleX, z - middleZ];
    const outX = Math.abs(dx * cos - dz * sin) - halfX;
    const outZ = Math.abs(dx * sin + dz * cos) - halfZ;
    const outside = Math.hypot(Math.max(0, outX), Math.max(0, outZ));
    nearest = Math.min(nearest, outside > 0 ? outside : Math.max(outX, outZ));
  }
  return nearest;
}

/** Miejsce, w którym trzeba skręcić, żeby dojść z punktu do punktu najkrótszą wolną drogą. */
export function bendAround(from: Point2, to: Point2, random: SeededRandom): Point2 {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const lengthM = Math.max(0.01, Math.hypot(dx, dz));
  const [strayX, strayZ] = [random.between(-0.7, 0.7), random.between(-0.7, 0.7)];
  const onTheWay = BENDS_AT.flatMap((share) =>
    ASIDE_M.map((asideM): Point2 => [
      from[0] + dx * share + (dz / lengthM) * asideM + strayX,
      from[1] + dz * share - (dx / lengthM) * asideM + strayZ,
    ]),
  );
  const atTheStart = STEP_ASIDE_M.flatMap((reachM) =>
    Array.from({ length: SIDES }, (_, side): Point2 => {
      const angle = ((side + strayX) / SIDES) * 2 * Math.PI;
      return [from[0] + Math.sin(angle) * reachM, from[1] + Math.cos(angle) * reachM];
    }),
  );
  return freestBend(from, [...onTheWay, ...atTheStart], to);
}

/** Wybiera zakręt, przez który prowadzi najkrótsza wolna droga. */
export function freestBend(from: Point2, bends: readonly Point2[], to: Point2): Point2 {
  let [best, bestCost] = [bends[0], Infinity];
  for (const bend of bends) {
    const lengthM = Math.hypot(bend[0] - from[0], bend[1] - from[1]) + Math.hypot(to[0] - bend[0], to[1] - bend[1]);
    if (lengthM < bestCost) {
      const cost = lengthM + BLOCKED_COSTS * (blockedM(from, bend) + blockedM(bend, to));
      if (cost < bestCost) {
        [best, bestCost] = [bend, cost];
      }
    }
  }
  return best;
}

/** Ile metrów prostego odcinka prowadzi przez przeszkody. */
export function blockedM(from: Point2, to: Point2): number {
  const lengthM = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return lengthM * OBSTACLES.reduce((sum, obstacle) => sum + shareInside(obstacle, from, to), 0);
}

/** Jaka część odcinka leży w przeszkodzie powiększonej o miejsce dla człowieka. */
function shareInside({ x, z, sin, cos, halfX, halfZ }: Obstacle, from: Point2, to: Point2): number {
  const [fromX, fromZ, toX, toZ] = [from[0] - x, from[1] - z, to[0] - x, to[1] - z];
  // Punkty odcinka w układzie prostokąta, w którym ma on boki równoległe do osi.
  const alongX = between(fromX * cos - fromZ * sin, toX * cos - toZ * sin, halfX + ROOM_M);
  const alongZ = between(fromX * sin + fromZ * cos, toX * sin + toZ * cos, halfZ + ROOM_M);
  return Math.max(0, Math.min(alongX.end, alongZ.end) - Math.max(alongX.start, alongZ.start));
}

/** Od której do której części drogi z `from` do `to` liczba jest najwyżej `half` od zera. */
function between(from: number, to: number, half: number): { start: number; end: number } {
  const step = to - from;
  if (Math.abs(step) < 1e-6) {
    return Math.abs(from) < half ? { start: 0, end: 1 } : { start: 1, end: 0 };
  }
  const [first, second] = [(-half - from) / step, (half - from) / step];
  return { start: Math.max(0, Math.min(first, second)), end: Math.min(1, Math.max(first, second)) };
}

function findObstacles(): Obstacle[] {
  const stacks = SPACE.materialy.map(({ rodzaj, x_m, z_m, obrot_deg }) => {
    const { from, to } = STACK_KINDS[rodzaj];
    return box([x_m, z_m], radians(obrot_deg), from, to);
  });
  const stations = STATIONS.filter(({ podloga_m }) => podloga_m === undefined).flatMap((station) => {
    const place: Point2 = [station.x_m, station.z_m];
    const [halfX, halfZ] = WORKPIECE_HALF_M[station.przedmiot];
    const turn = stationFacing(station);
    const [welderX, welderZ] = WELDER_AT_M;
    return [
      box(place, turn, [-halfX, -halfZ], [halfX, halfZ]),
      ...(hasWelder(station) ? [box(place, turn, [welderX - 0.5, welderZ - 0.4], [welderX + 0.5, welderZ + 0.4])] : []),
    ];
  });
  const halls = SPACE.hale.map(({ x_m, z_m, szerokosc_m, dlugosc_m }) =>
    box([x_m, z_m], 0, [-szerokosc_m / 2, -dlugosc_m / 2], [szerokosc_m / 2, dlugosc_m / 2]),
  );
  return [...stacks, ...stations, ...halls, ...findTrestles(), ...findCraneFeet()];
}

function findCraneFeet(): Obstacle[] {
  const { x, z, halfX, halfZ } = CRANE_FEET;
  return [SPACE.zuraw_z_syrena, SPACE.drugi_zuraw].flatMap(({ promien_m, kat_deg, obrot_deg }) => {
    const [middleX, , middleZ] = around(promien_m, kat_deg);
    return [[-x, -z], [-x, z], [x, -z], [x, z]].map(([footX, footZ]) =>
      box([middleX, middleZ], radians(obrot_deg), [footX - halfX, footZ - halfZ], [footX + halfX, footZ + halfZ]),
    );
  });
}

function findTrestles(): Obstacle[] {
  const { promien_m, kat_deg } = SPACE.podpory;
  const { firstM, everyM, lastM, halfX, halfZ } = TRESTLES;
  const count = Math.ceil((firstM - lastM) / everyM);
  return Array.from({ length: count }, (_, index) => {
    const [x, , z] = around(promien_m - firstM + index * everyM, kat_deg);
    return box([x, z], radians(kat_deg), [-halfX, -halfZ], [halfX, halfZ]);
  });
}

/** Prostokąt od rogu do rogu, w układzie obróconym o `turn` i przesuniętym do podanego miejsca. */
function box(place: Point2, turn: number, from: Point2, to: Point2): Obstacle {
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const [middleX, middleZ] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  return {
    x: place[0] + middleX * cos + middleZ * sin,
    z: place[1] - middleX * sin + middleZ * cos,
    sin,
    cos,
    halfX: (to[0] - from[0]) / 2,
    halfZ: (to[1] - from[1]) / 2,
  };
}
