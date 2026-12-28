import scena2 from '../../../../content/scena2.json' with { type: 'json' };
import { SeededRandom } from '../../../random.ts';
import { towards } from '../../people/journey.ts';
import type { MoveName } from '../../people/moveLibrary.ts';
import type { Point2 } from '../../solidBuilder.ts';
import { playerPlace, SPACE } from '../gateSpace.ts';

const { rozmowcy: SPEAKERS, przechodnie: EXTRAS, kartki: LEAFLETS, tlum: CROWD, brat: BROTHER } = scena2.ludzie;
const { brama: GATE, biuro_przepustek: OFFICE } = SPACE;
const PLAYER_PLACES = Object.values(SPACE.miejsca_gracza);

/** Kto stoi przed bramą, a kto za nią. */
export type Side = 'plac' | 'stocznia';

/** Człowiek w tłumie: gdzie stoi, dokąd patrzy i co robi. */
export interface Bystander {
  side: Side;
  x: number;
  z: number;
  facing: number;
  move: MoveName;
}

/** Ludzie, którzy pojawiają się dopiero z kartkami. Pozostali w łańcuchu są rozmówcami. */
export const PASSERS = LEAFLETS.lancuch.flatMap(({ id, x_m, z_m, ruch }) =>
  x_m === undefined ? [] : [{ id, place: [x_m, z_m] as Point2, move: ruch as MoveName }],
);

/** Na tyle prób losujemy miejsce dla jednej osoby, zanim uznamy, że jest już za ciasno. */
const TRIES = 60;
/** Dwie osoby zajęte rozmową stoją bliżej siebie niż obcy. */
const TALKING = { share: 0.2, apartM: 0.78 } as const;
/** Szerokość pasa, którym gracz patrzy na rozmówcę, i drogi, którą przychodzi brat. */
const CLEAR = { sightM: 0.5, brotherM: 0.8 } as const;
const WAITING: readonly MoveName[] = ['stoi', 'stoi', 'rece_splecione', 'rece_splecione', 'rece_na_biodrach', 'rece_skrzyzowane', 'slucha'];

/** Prostokąt, w którym losują się miejsca, i to, jak bardzo ludzie stoją w nim luźniej z odległością od gracza. */
interface Area {
  side: Side;
  x: readonly [from: number, to: number];
  z: readonly [from: number, to: number];
  /** Wewnętrzny prostokąt, który zajmuje już inna grupa. */
  except?: Pick<Area, 'x' | 'z'>;
  looserPerM: number;
}

const SQUARE: Area = { side: 'plac', x: [-11, 11], z: [GATE.z_m + 0.9, 12], looserPerM: 0.03 };
const FAR_SQUARE: Area = { side: 'plac', x: [-19, 19], z: [GATE.z_m + 1.2, 20], except: SQUARE, looserPerM: 0.03 };
const YARD: Area = { side: 'stocznia', x: [-7, OFFICE.x_m - OFFICE.szerokosc_m / 2 - 0.5], z: [-12, GATE.z_m - 1.2], looserPerM: 0.03 };

/**
 * Rozstawia tłum. Nikt nie stoi tuż przy graczu ani w miejscu, z którego zasłoniłby mu bramę, rozmówcę albo brata.
 * Losowość jest stała, więc tłum wygląda zawsze tak samo.
 */
export function arrangeCrowd(): Bystander[] {
  const random = new SeededRandom(1980);
  const extras = EXTRAS.map(({ strona, x_m, z_m, ruch }): Bystander => {
    const side = strona as Side;
    return { side, x: x_m, z: z_m, facing: side === 'plac' ? Math.PI : 0, move: ruch as MoveName };
  });
  const taken = [...[...SPEAKERS, ...EXTRAS].map(({ x_m, z_m }): Point2 => [x_m, z_m]), ...PASSERS.map(({ place }) => place)];
  const place = (area: Area, amount: number) => fillArea(random, area, amount, taken);
  return [...extras, ...place(SQUARE, CROWD.przed_brama), ...place(FAR_SQUARE, CROWD.w_oddali), ...place(YARD, CROWD.za_brama)];
}

function fillArea(random: SeededRandom, area: Area, amount: number, taken: Point2[]): Bystander[] {
  const placed: Bystander[] = [];
  const add = (spot: Point2, facing: number, move: MoveName) => {
    taken.push(spot);
    placed.push({ side: area.side, x: spot[0], z: spot[1], facing, move });
  };
  const isRoomy = (spot: Point2, apartM: number, exceptFor?: Point2) =>
    taken.every((other) => other === exceptFor || distance(spot, other) >= apartM);

  for (let tries = 0; placed.length < amount && tries < amount * TRIES; tries++) {
    const spot: Point2 = [random.between(...area.x), random.between(...area.z)];
    const apartM = CROWD.najblizej_siebie_m + Math.max(0, distance(spot, playerPlace('w_tlumie')) - 4) * area.looserPerM;
    if (!isOpen(spot, area) || !isRoomy(spot, apartM)) {
      continue;
    }
    const partner = random.between(0, 1) < TALKING.share && placed.length + 2 <= amount ? besideOf(random, spot) : null;
    if (partner && isOpen(partner, area) && isRoomy(partner, CROWD.najblizej_siebie_m)) {
      add(spot, towards(spot, partner), 'rozmawia');
      add(partner, towards(partner, spot), 'slucha');
    } else {
      add(spot, facingWithTheCrowd(random, spot, area.side), random.pick(WAITING));
    }
  }
  return placed;
}

function besideOf(random: SeededRandom, [x, z]: Point2): Point2 {
  const angle = random.between(0, 2 * Math.PI);
  return [x + TALKING.apartM * Math.sin(angle), z + TALKING.apartM * Math.cos(angle)];
}

/** Na placu wszyscy patrzą mniej więcej na bramę, a w stoczni na plac. */
function facingWithTheCrowd(random: SeededRandom, spot: Point2, side: Side): number {
  const target: Point2 = side === 'plac' ? [random.between(-2.5, 2.5), GATE.z_m - 1.5] : [random.between(-3, 3), 0];
  return towards(spot, target) + random.between(-0.3, 0.3);
}

/** Czy w tym miejscu nikt nie przeszkadza graczowi, niezależnie od reszty tłumu. */
function isOpen(spot: Point2, { side, x, z, except }: Area): boolean {
  const isInside = (area: Pick<Area, 'x' | 'z'>) =>
    spot[0] >= area.x[0] && spot[0] <= area.x[1] && spot[1] >= area.z[0] && spot[1] <= area.z[1];
  if (!isInside({ x, z }) || (except && isInside(except))) {
    return false;
  }
  if (side === 'stocznia') {
    const route = BROTHER.droga as [number, number][];
    return route.slice(1).every((end, i) => distanceToWay(spot, route[i], end) > CLEAR.brotherM);
  }
  return (
    PLAYER_PLACES.every(({ x_m, z_m, wolne_wokol_m }) => distance(spot, [x_m, z_m]) > wolne_wokol_m) &&
    !hidesGate(spot) &&
    SPEAKERS.every(({ x_m, z_m }) => distanceToWay(spot, playerPlace('w_tlumie'), [x_m, z_m]) > CLEAR.sightM)
  );
}

/** Czy osoba w tym miejscu zasłania graczowi bramę, kwiaty albo stoczniowców za kratą. */
export function hidesGate([x, z]: Point2): boolean {
  return z < 0 && Math.abs(Math.atan2(x, -z)) < (CROWD.odkryty_widok_na_brame_deg * Math.PI) / 180;
}

export function distance([x, z]: Point2, [otherX, otherZ]: Point2): number {
  return Math.hypot(x - otherX, z - otherZ);
}

/** Odległość punktu od prostego odcinka drogi. */
export function distanceToWay(spot: Point2, from: Point2, to: Point2): number {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const share = ((spot[0] - from[0]) * dx + (spot[1] - from[1]) * dz) / (dx * dx + dz * dz);
  const nearest = Math.min(1, Math.max(0, share));
  return distance(spot, [from[0] + dx * nearest, from[1] + dz * nearest]);
}
