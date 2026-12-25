import scena1 from '../../../../content/scena1.json' with { type: 'json' };
import { SeededRandom } from '../../../random.ts';
import type { Point2 } from '../../solidBuilder.ts';
import type { Person, Work } from './crowd.ts';

const PEOPLE = scena1.ludzie;
const ROAD_HALF_M = scena1.przestrzen.droga.szerokosc_m / 2;
const SQUARE = PEOPLE.tlum_na_placu;

/** Ludzie odkładają narzędzia nie wszyscy naraz. */
const DEPART_S = { from: 1.5, to: 15 } as const;
/** Młoty, które słychać, milkną wcześniej, żeby przed syreną zapadła cisza. */
const LAST_HAMMER_S = 9;
const PACE_MS = { min: 1.05, max: 1.45 } as const;

type Place = { x_m: number; z_m: number };

/**
 * Etapy od S1-1 do S1-3. Ludzie pracują na stanowiskach, a gdy ruszy zegar marszu, odkładają narzędzia
 * i schodzą się w grupy. Kilkadziesiąt osób wychodzi z hal.
 */
export function gatherInGroups(): Person[] {
  const random = new SeededRandom(1980);
  const seats = new Map(PEOPLE.grupy.map((group) => [group, 0]));
  const workers = PEOPLE.stanowiska.flatMap((spot, spotIndex) =>
    Array.from({ length: spot.liczba }, (_, index): Person => {
      const from = aroundSpot(spot, index, spot.liczba, spot.szerokosc_m ?? 1.7, random);
      const isHeard = spot.praca === 'mlot' && index === 0;
      const facing = towards(from, [spot.x_m, spot.z_m]);
      const common = {
        from,
        facing,
        paceMS: random.between(PACE_MS.min, PACE_MS.max),
        departS: random.between(DEPART_S.from, isHeard ? LAST_HAMMER_S : DEPART_S.to),
        work: spot.praca as Work,
        floorM: spot.podloga_m,
        // Kolejne stanowiska kują w różnych chwilach.
        heardPhase: isHeard ? (spotIndex * 0.618) % 1 : undefined,
      };
      // Z rusztowania nikt nie schodzi: ludzie przerywają pracę i patrzą na plac.
      return spot.podloga_m
        ? { ...common, via: from, to: from, facingAtEnd: random.between(-2.2, -1) }
        : { ...common, ...walkToGroup(from, seats, random) };
    }),
  );
  const fromHalls = PEOPLE.wrota_hal.flatMap((door) =>
    Array.from({ length: 6 }, (_, index): Person => {
      const from: Point2 = [door.x_m, door.z_m + random.between(-2.2, 2.2)];
      const inwards = door.x_m < 0 ? 1 : -1;
      return {
        from,
        facing: (inwards * Math.PI) / 2,
        paceMS: random.between(PACE_MS.min, PACE_MS.max),
        departS: 5 + index * 2.6 + random.between(0, 2),
        ...walkToGroup(from, seats, random),
      };
    }),
  );
  return [...workers, ...fromHalls];
}

/** Etap S1-4: pochód idzie drogą do bramy, a ludzie z grup dołączają do niego z boków. */
export function formProcession(): Person[] {
  const { liczba, szerokosc_m, czolo_z_m, koniec_z_m, tempo_m_s, z_boku } = PEOPLE.pochod;
  const random = new SeededRandom(14);
  const inSquare = (): Point2 => [random.between(-24, 24), random.between(SQUARE.z_m[0] + 6, SQUARE.z_m[1])];
  const column = Array.from({ length: liczba }, (_, index): Person => {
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
  const joining = Array.from({ length: z_boku }, (_, index): Person => {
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

/** Tłum na placu przy bramie. Najpierw zapełnia się miejsce przy samej bramie, potem dalsze. */
export function fillSquare(): Person[] {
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
    return {
      from: place,
      via: place,
      to: place,
      facing: Math.PI,
      facingAtEnd: Math.PI,
      departS: index < na_poczatku ? -10 : joined * przybywa_przez_s + random.between(0, 3),
      paceMS: 0,
    };
  });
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

/** Miejsce w kole wokół stanowiska. */
function aroundSpot(spot: Place, index: number, count: number, radiusM: number, random: SeededRandom): Point2 {
  const angle = (index / count) * 2 * Math.PI + random.between(-0.3, 0.3);
  const reach = radiusM * random.between(0.85, 1.25);
  return [spot.x_m + Math.cos(angle) * reach, spot.z_m + Math.sin(angle) * reach];
}

/** Zwrot postaci w stronę punktu. Zero to +Z, czyli strona gracza. */
function towards([x, z]: Point2, [targetX, targetZ]: Point2): number {
  return Math.atan2(targetX - x, targetZ - z);
}
