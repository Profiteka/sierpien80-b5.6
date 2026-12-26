import scena1 from '../../../../content/scena1.json' with { type: 'json' };
import { SeededRandom } from '../../../random.ts';
import { type Journey, towards } from '../../people/journey.ts';
import type { MoveName } from '../../people/moveLibrary.ts';
import type { Point2 } from '../../solidBuilder.ts';

const PEOPLE = scena1.ludzie;
const ROAD_HALF_M = scena1.przestrzen.droga.szerokosc_m / 2;
const SQUARE = PEOPLE.tlum_na_placu;

/** Ludzie odkładają narzędzia nie wszyscy naraz. */
const DEPART_S = { from: 1.5, to: 15 } as const;
/** Młoty, które słychać, milkną wcześniej, żeby przed syreną zapadła cisza. */
const LAST_HAMMER_S = 9;
const PACE_MS = { min: 1.05, max: 1.45 } as const;
/** Z hal wychodzi po tyle osób z każdych wrót. */
const PER_DOOR = 6;

/** Co robią ludzie, gdy przerwali pracę i stoją w grupach. */
const RESTING: readonly MoveName[] = [
  'rozmawia', 'rozmawia', 'slucha', 'slucha', 'stoi', 'rece_na_biodrach', 'rece_skrzyzowane', 'pokazywanie',
];

type Place = { x_m: number; z_m: number };
export type Station = (typeof PEOPLE.stanowiska)[number];

/** Pracownik na dole: co robi przed strajkiem, dokąd potem idzie i jak stoi w grupie. */
export interface Worker {
  journey: Journey;
  job: MoveName;
  rest: MoveName;
  /** Wysokość podłoża, na przykład rusztowania. */
  floorM: number;
  /** Od 0 do 1: przesunięcie ruchu względem innych. */
  offset: number;
  /** Stal, w którą uderza. Ma ją tylko ten, kogo młot słychać. */
  struck?: string;
  /** Trasa, którą chodzi z ładunkiem, zanim przerwie pracę. */
  route?: Route;
}

export interface Route {
  from: Point2;
  to: Point2;
}

/** Połowa szerokości i połowa głębokości rzeczy, przy której ludzie pracują. Kształty rysuje `workpieces.ts`. */
export const WORKPIECE_HALF_M: Record<string, Point2> = {
  plyta: [1.7, 0.95],
  burta: [1.5, 0.8],
  belki: [1.9, 0.6],
  rusztowanie: [1.6, 0],
};
/** Tyle od krawędzi stoi ten, kto pracuje, i ten, kto patrzy. */
const STEP_BACK_M = { working: 0.34, watching: 1.25 } as const;
/** Kolejne miejsca wokół rzeczy: najpierw dalszy bok, bo stamtąd widać twarze i narzędzia, potem końce i bliższy bok. */
const PLACES: readonly Point2[] = [[-0.55, -1], [0.55, -1], [-1, 0], [1, 0], [0, 1]];
/** Na pomoście wszyscy stoją po tej samej stronie, twarzą do kadłuba, a kto patrzy, stoi przy poręczy. */
const PLACES_ON_SCAFFOLD: readonly Point2[] = [[-0.55, -1], [0.55, -1], [-1.8, -1]];
const NEEDS_WORKPIECE: ReadonlySet<string> = new Set(['mlot_duzy', 'mlot', 'przecinak', 'spawanie', 'szlifowanie']);
const STRIKING: ReadonlySet<string> = new Set(['mlot_duzy', 'mlot', 'przecinak']);

/** Zwrot stanowiska: jego bliższy bok jest od strony żurawia. */
export function stationFacing({ x_m, z_m, obrot_deg = 0 }: Station): number {
  return towards([x_m, z_m], [0, 0]) + (obrot_deg * Math.PI) / 180;
}

/**
 * Etapy od S1-1 do S1-3. Ludzie pracują na stanowiskach i noszą materiały, a gdy ruszy zegar marszu,
 * odkładają narzędzia i schodzą się w grupy. Kilkadziesiąt osób wychodzi z hal.
 */
export function gatherInGroups(): Worker[] {
  const random = new SeededRandom(1980);
  const seats = new Map(PEOPLE.grupy.map((group) => [group, 0]));
  const habits = () => ({ rest: random.pick(RESTING), offset: random.between(0, 1), floorM: 0 });
  const paceMS = () => random.between(PACE_MS.min, PACE_MS.max);

  const atStations = PEOPLE.stanowiska.flatMap((station) => {
    const heard = station.zajecia.findIndex((job) => STRIKING.has(job));
    return station.zajecia.map((job, index): Worker => {
      const { from, facing } = placeAt(station, job, index);
      const departS = random.between(DEPART_S.from, index === heard ? LAST_HAMMER_S : DEPART_S.to);
      const isOnScaffold = station.podloga_m !== undefined;
      // Z rusztowania nikt nie schodzi: ludzie przerywają pracę i patrzą na plac.
      const way = isOnScaffold
        ? { via: from, to: from, facingAtEnd: random.between(-2.2, -1) }
        : walkToGroup(from, seats, random);
      return {
        ...habits(),
        journey: { from, facing, departS, paceMS: paceMS(), ...way },
        job: job as MoveName,
        floorM: station.podloga_m ?? 0,
        ...(index === heard && { struck: station.stal }),
      };
    });
  });

  const carriers = PEOPLE.trasy.map(({ niesie, od, do: end }): Worker => {
    const from: Point2 = [od[0], od[1]];
    return {
      ...habits(),
      journey: { from, facing: 0, departS: random.between(DEPART_S.from, DEPART_S.to), paceMS: paceMS(), ...walkToGroup(from, seats, random) },
      job: niesie as MoveName,
      route: { from, to: [end[0], end[1]] },
    };
  });

  const fromHalls = PEOPLE.wrota_hal.flatMap((door) =>
    Array.from({ length: PER_DOOR }, (_, index): Worker => {
      const from: Point2 = [door.x_m, door.z_m + random.between(-2.2, 2.2)];
      const inwards = door.x_m < 0 ? 1 : -1;
      return {
        ...habits(),
        journey: {
          from,
          facing: (inwards * Math.PI) / 2,
          paceMS: paceMS(),
          departS: 5 + index * 2.6 + random.between(0, 2),
          ...walkToGroup(from, seats, random),
        },
        job: 'stoi',
      };
    }),
  );
  return [...atStations, ...carriers, ...fromHalls];
}

/** Etap S1-4: pochód idzie drogą do bramy, a ludzie z grup dołączają do niego z boków. */
export function formProcession(): Journey[] {
  const { liczba, szerokosc_m, czolo_z_m, koniec_z_m, tempo_m_s, z_boku } = PEOPLE.pochod;
  const random = new SeededRandom(14);
  const inSquare = (): Point2 => [random.between(-24, 24), random.between(SQUARE.z_m[0] + 6, SQUARE.z_m[1])];
  const column = Array.from({ length: liczba }, (_, index): Journey => {
    // Czoło pochodu jest trochę węższe i luźniejsze niż środek.
    const share = index / liczba;
    const z = czolo_z_m + (koniec_z_m - czolo_z_m) * share ** 0.94 + random.between(-0.8, 0.8);
    const half = (szerokosc_m / 2) * Math.min(1, 0.55 + share * 6);
    const x = random.between(-half, half);
    return {
      from: [x, z],
      via: [x + random.between(-0.6, 0.6), SQUARE.z_m[1]],
      to: inSquare(),
      facing: Math.PI,
      facingAtEnd: Math.PI,
      departS: 0,
      paceMS: tempo_m_s * random.between(0.96, 1.05),
    };
  });
  const joining = Array.from({ length: z_boku }, (_, index): Journey => {
    const group = PEOPLE.grupy[index % PEOPLE.grupy.length];
    const from: Point2 = [group.x_m + random.between(-3.4, 3.4), group.z_m + random.between(-3.4, 3.4)];
    const side = Math.sign(group.x_m);
    const via: Point2 = [side * random.between(ROAD_HALF_M - 1.6, ROAD_HALF_M), from[1] - random.between(6, 16)];
    return {
      from,
      via,
      to: [via[0] * 0.9, SQUARE.z_m[1] - random.between(0, 20)],
      facing: towards(from, [0, from[1]]),
      facingAtEnd: Math.PI,
      departS: random.between(0, 16),
      paceMS: tempo_m_s * random.between(1.02, 1.12),
    };
  });
  return [...column, ...joining];
}

/** Człowiek na placu przy bramie i chwila, w której się tam pojawia. */
export interface Attendee {
  place: Point2;
  appearsS: number;
}

/** Tłum na placu przy bramie. Najpierw zapełnia się miejsce przy samej bramie, potem dalsze. */
export function fillSquare(): Attendee[] {
  const { x_m, z_m, na_poczatku, na_koncu, przybywa_przez_s } = SQUARE;
  const random = new SeededRandom(10);
  const gate = scena1.przestrzen.brama.z_m;
  const places = Array.from({ length: na_koncu }, (): Point2 => [
    random.between(x_m[0], x_m[1]),
    random.between(z_m[0], z_m[1]),
  ]);
  const distance = ([x, z]: Point2) => Math.hypot(x * 0.8, z - gate);
  places.sort((a, b) => distance(a) - distance(b));
  return places.map((place, index) => {
    const joined = Math.max(0, index - na_poczatku) / (na_koncu - na_poczatku);
    return { place, appearsS: index < na_poczatku ? -10 : joined * przybywa_przez_s + random.between(0, 3) };
  });
}

/** Miejsce przy rzeczy, nad którą się pracuje, twarzą do niej. */
function placeAt(station: Station, job: string, index: number): { from: Point2; facing: number } {
  const [halfX, halfZ] = WORKPIECE_HALF_M[station.przedmiot];
  const [sideX, sideZ] = (station.podloga_m === undefined ? PLACES : PLACES_ON_SCAFFOLD)[index];
  const back = NEEDS_WORKPIECE.has(job) ? STEP_BACK_M.working : STEP_BACK_M.watching;
  const isAtEnd = sideZ === 0;
  const local: Point2 = isAtEnd ? [sideX * (halfX + back), 0] : [sideX * halfX, sideZ * (halfZ + back)];
  const angle = stationFacing(station);
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  return {
    from: [station.x_m + local[0] * cos + local[1] * sin, station.z_m + local[1] * cos - local[0] * sin],
    facing: angle + (isAtEnd ? Math.atan2(-sideX, 0) : Math.atan2(0, -sideZ)),
  };
}

/** Człowiek idzie do najbliższej grupy i staje w kole, twarzą do środka. */
function walkToGroup(from: Point2, seats: Map<Place, number>, random: SeededRandom) {
  const distance = (place: Place) => Math.hypot(place.x_m - from[0], place.z_m - from[1]);
  // Pełniejsza grupa jest mniej atrakcyjna, więc ludzie rozkładają się równo.
  const [group, taken] = [...seats].reduce((best, next) =>
    distance(next[0]) + next[1] * 2.2 < distance(best[0]) + best[1] * 2.2 ? next : best,
  );
  seats.set(group, taken + 1);
  const ring = 1.5 + Math.floor(taken / 7) * 1.25;
  const angle = taken * 0.93 + random.between(-0.2, 0.2);
  const to: Point2 = [group.x_m + Math.cos(angle) * ring, group.z_m + Math.sin(angle) * ring];
  const via: Point2 = [(from[0] + to[0]) / 2 + random.between(-1, 1), (from[1] + to[1]) / 2 + random.between(-1, 1)];
  return { via, to, facingAtEnd: towards(to, [group.x_m, group.z_m]) };
}
