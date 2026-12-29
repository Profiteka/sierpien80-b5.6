import scena1 from '../../../../content/scena1.json' with { type: 'json' };
import { smooth } from '../../../curves.ts';
import { SeededRandom } from '../../../random.ts';
import { type Journey, type Stride, towards, Walk } from '../../people/journey.ts';
import type { MoveName } from '../../people/moveLibrary.ts';
import { EVERYDAY_STEPS } from '../../people/walks.ts';
import type { Point2 } from '../../solidBuilder.ts';
import { freestBend } from '../yard/obstacles.ts';
import { RESTING, seatInGroup } from './choreography.ts';

const { liczba: COLUMN, z_boku: JOINING, szerokosc_m, czolo_z_m: FRONT_M, koniec_z_m: END_M, tempo_m_s: PACE_MS } = scena1.ludzie.pochod;
const { grupki: COMPANIES, rusza_m_s: WAVE_MS } = scena1.ludzie.pochod;
const HALF_M = szerokosc_m / 2;
/** Tu, już poza kolumną, idą ci, którzy dochodzą z boków. */
const EDGE_M = HALF_M + 0.8;
/** Tyle metrów przed swoją grupą dochodzący może wejść na drogę. */
const ENTRIES_M = [11, 8, 14, 5, 17, 20, 2, 24] as const;
const SQUARE_Z_M = scena1.ludzie.tlum_na_placu.z_m;
const GROUPS = scena1.ludzie.grupy;

/** Kto idzie z kimś, ten mówi albo słucha. Mówiący patrzy w lewo, a słuchający w prawo. */
const TALKS: MoveName = 'idzie_i_mowi';
const LISTENS: MoveName = 'idzie_i_slucha';
export const PROCESSION_MOVES: ReadonlySet<MoveName> = new Set([...RESTING, ...EVERYDAY_STEPS, TALKS, LISTENS]);

/** Tyle dzieli idących ramię w ramię i tyle mogą być przed sobą. */
const SHOULDERS_M = { from: 0.74, to: 0.9 } as const;
const STAGGER_M = 0.32;
/** Z tylu wylosowanych miejsc grupka zajmuje to, w którym jest najluźniej. */
const TRIES = 9;
const HEIGHT = { from: 0.94, to: 1.07 } as const;

/**
 * Nurt: na drodze każdy, kto przechodzi przez to samo miejsce, zbacza tak samo, więc ludzie falują, ale na
 * siebie nie wpadają. `byM` to odchylenie, `everyM` długość fali, a `acrossM` jej przesunięcie w poprzek drogi.
 */
const STREAM = [
  { byM: 0.45, everyM: 52, acrossM: 40 },
  { byM: 0.22, everyM: 23, acrossM: -31 },
] as const;
/** O tyle zbacza dodatkowo każda grupka. */
const OWN_DRIFT = { byM: 0.12, everyM: 13 } as const;
/** Pochód na przemian się zagęszcza i rozciąga. Ta fala biegnie przez całą drogę. */
const SURGE = { byM: 0.4, everyS: 14, everyM: 45 } as const;
const OWN_SURGE = { byM: 0.2, everyS: 9 } as const;
const SURGES_AFTER_S = 5;

const TURN = 2 * Math.PI;

/** Człowiek w pochodzie. */
export interface MarchPlan {
  journey: Journey;
  /** Co robi, zanim ruszy, i jakim krokiem potem idzie. */
  rest: MoveName;
  step: MoveName;
  /** Wzrost względem przeciętnego. Wyższy robi dłuższe kroki. */
  scale: number;
  /** Od 0 do 1: przesunięcie ruchu względem innych. */
  offset: number;
  /** Od 0 do 1, wspólne dla idących razem: kiedy zbaczają i kiedy przyspieszają. */
  company: number;
}

/** Etap S1-4: pochód idzie drogą do bramy, a ludzie z grup dołączają do niego z boków. */
export function formProcession(): MarchPlan[] {
  const random = new SeededRandom(14);
  return [...formColumn(random), ...formJoining(random)];
}

/** Położenie jednego człowieka w pochodzie. */
export class Marcher {
  readonly plan: MarchPlan;

  private readonly walk: Walk;

  constructor(plan: MarchPlan) {
    this.plan = plan;
    this.walk = new Walk(plan.journey);
  }

  /** Wpisuje do `target` położenie w podanej chwili marszu. */
  at(walkS: number, target: Stride): void {
    const { company, journey: { from, departS } } = this.plan;
    const wave = Math.sin(TURN * (walkS / SURGE.everyS + from[1] / SURGE.everyM));
    const own = Math.sin(TURN * (walkS / OWN_SURGE.everyS + company));
    this.walk.at(walkS, target, smooth(0, SURGES_AFTER_S, walkS - departS) * (SURGE.byM * wave + OWN_SURGE.byM * own));
    this.drift(target);
  }

  /** Odchyla człowieka w bok i obraca go w stronę, w którą naprawdę idzie. */
  private drift(target: Stride): void {
    const { x, z, facing } = target;
    const ownTurns = TURN * (z / OWN_DRIFT.everyM + this.plan.company);
    let slope = (OWN_DRIFT.byM * TURN * Math.cos(ownTurns)) / OWN_DRIFT.everyM;
    target.x += OWN_DRIFT.byM * Math.sin(ownTurns);
    for (const { byM, everyM, acrossM } of STREAM) {
      const turns = TURN * (z / everyM + x / acrossM);
      target.x += byM * Math.sin(turns);
      slope += (byM * TURN * Math.cos(turns)) / everyM;
    }
    // Kto idzie w poprzek drogi albo stoi, tego nurt nie obraca.
    target.facing = facing - slope * Math.cos(facing) * target.pace;
  }
}

function formColumn(random: SeededRandom): MarchPlan[] {
  const people: MarchPlan[] = [];
  while (people.length < COLUMN) {
    const size = Math.min(random.pick(COMPANIES), COLUMN - people.length);
    // Czoło pochodu jest trochę węższe i luźniejsze niż środek.
    const share = people.length / COLUMN;
    const z = FRONT_M + (END_M - FRONT_M) * share ** 0.94;
    const half = HALF_M * Math.min(1, 0.55 + share * 6);
    const seats = roomiest(random, size, z, half, people);
    const middle = seats.reduce((sum, [x]) => sum + x / size, 0);
    const goal: Point2 = [random.between(-24, 24), random.between(SQUARE_Z_M[0] + 6, SQUARE_Z_M[1])];
    const shared = { departS: (z - FRONT_M) / WAVE_MS + random.between(0, 0.45), paceMS: PACE_MS * random.between(0.99, 1.01), company: random.between(0, 1) };
    people.push(...seats.map(([x, seatZ], index): MarchPlan => {
      const aside = x - middle;
      return {
        ...habits(random, index, size),
        company: shared.company,
        journey: {
          from: [x, seatZ],
          via: [x, SQUARE_Z_M[1]],
          to: [goal[0] + aside, goal[1] + seatZ - z],
          facing: Math.PI + random.between(-0.9, 0.9),
          facingAtEnd: Math.PI,
          departS: shared.departS + random.between(0, 0.35),
          paceMS: shared.paceMS,
        },
      };
    }));
  }
  return people;
}

/** Miejsca dla grupki idącej ramię w ramię: tam, gdzie do innych jest najdalej. */
function roomiest(random: SeededRandom, size: number, z: number, half: number, others: readonly MarchPlan[]): Point2[] {
  const near = others.slice(-60).map(({ journey }) => journey.from);
  let best: Point2[] = [];
  let bestM = -1;
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const gapM = random.between(SHOULDERS_M.from, SHOULDERS_M.to);
    const reach = half - ((size - 1) * gapM) / 2;
    const left = random.between(-reach, reach) - ((size - 1) * gapM) / 2;
    const along = z + random.between(-1, 1);
    const seats = Array.from({ length: size }, (_, index): Point2 => [left + index * gapM, along + random.between(-STAGGER_M, STAGGER_M)]);
    const roomM = Math.min(9, ...seats.flatMap(([x, seatZ]) => near.map((other) => Math.hypot(x - other[0], seatZ - other[1]))));
    if (roomM > bestM) {
      [best, bestM] = [seats, roomM];
    }
  }
  return best;
}

/** Ludzie z grup przy drodze dochodzą do pochodu dwójkami i idą jego brzegiem. */
function formJoining(random: SeededRandom): MarchPlan[] {
  const people: MarchPlan[] = [];
  for (let pair = 0; people.length < JOINING; pair++) {
    const group = GROUPS[pair % GROUPS.length];
    const taken = 2 * Math.floor(pair / GROUPS.length);
    const side = Math.sign(group.x_m);
    const strayM = random.between(-1.5, 1.5);
    const leavesAtZ = SQUARE_Z_M[1] - random.between(0, 20);
    const shared = { departS: random.between(0, 16), paceMS: PACE_MS * random.between(1.01, 1.06), company: random.between(0, 1) };
    for (const index of [0, 1]) {
      const from = seatInGroup(group, taken + index, random);
      const lane = side * (EDGE_M + 0.8 * index);
      const to: Point2 = [lane, leavesAtZ];
      people.push({
        ...habits(random, index, 2),
        company: shared.company,
        journey: {
          from,
          via: freestBend(from, ENTRIES_M.map((aheadM): Point2 => [lane, group.z_m - aheadM + strayM]), to),
          to,
          facing: towards(from, [group.x_m, group.z_m]),
          facingAtEnd: Math.PI,
          departS: shared.departS + random.between(0, 0.35),
          paceMS: shared.paceMS,
        },
      });
    }
  }
  return people;
}

/** Wygląd i krok jednej osoby. W grupce ostatni od lewej strony drogi mówi, a pozostali go słuchają. */
function habits(random: SeededRandom, index: number, size: number): Omit<MarchPlan, 'journey' | 'company'> {
  const isTalking = size > 1 && random.between(0, 1) < 0.6;
  return {
    rest: random.pick(RESTING),
    step: isTalking ? (index === size - 1 ? TALKS : LISTENS) : random.pick(EVERYDAY_STEPS),
    scale: random.between(HEIGHT.from, HEIGHT.to),
    offset: random.between(0, 1),
  };
}
