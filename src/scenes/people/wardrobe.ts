import type { SeededRandom } from '../../random.ts';
import type { Fabric, Figure } from './crowd.ts';
import type { Dye } from './figureBuilder.ts';
import type { PieceName } from './pieces.ts';

type WornDye = Exclude<Dye, 'own'>;

/** Człowiek w pełnym stroju: ubranie, głowa, a dalej rzeczy, które nosi. */
export interface DressedFigure extends Figure {
  pieces: readonly [body: PieceName, head: PieceName, ...carried: PieceName[]];
  outfit: Record<WornDye, string | Fabric>;
}

/** Stroje według R6 i R8: zgaszone barwy, kraty, paski i kwiaty. Twarze są gładkie, bez rysów. */
const SKINS = ['#d9a889', '#cf9c7c', '#e0b496', '#c99272', '#dcae90'] as const;
const HAIR = ['#4a3425', '#2f2620', '#6b4a2f', '#8d8a86', '#a5835a', '#57402e', '#3a2c24'] as const;
const DARK_SHOES = ['#2b2724', '#3a2d26', '#1f2124'] as const;

const WORK_CLOTHES = ['#3d4f70', '#46597c', '#4f6286', '#5b6c84', '#66707f', '#54616a', '#6f685c', '#735f50'] as const;
const WORK_SHIRTS: readonly (string | Fabric)[] = [
  '#9db2c8', '#b9ab96', '#ddd6c8', '#8f4a38', '#5f6b57', '#7b8796',
  ['#d8cdb9', '#8a3b33', 'krata'], ['#b8c4cf', '#44597a', 'krata'], ['#d9d2c2', '#5d6f86', 'paski'],
];
const HELMETS = ['#f1ede2', '#f1ede2', '#f1ede2', '#e9b93a', '#e9b93a', '#dd8238', '#7d95b4'] as const;
const DARK_CAPS = ['#2e3644', '#3b3633', '#4a4540', '#26292f'] as const;

const JACKETS = ['#4a4f5e', '#5a4b43', '#6b5f52', '#3f4a5c', '#6a5a63', '#4f5a50', '#7a6552', '#3a3f4a'] as const;
const TROUSERS = ['#3b4152', '#4a4038', '#5b5248', '#2f3543', '#54505a', '#6a5d4e'] as const;
const SHIRTS: readonly (string | Fabric)[] = [
  '#e6dfd2', '#b8c6d6', '#c9b79a', '#8c9bb0', '#d8c3ae',
  ['#d9cfbd', '#8a4a3c', 'krata'], ['#c3ccd4', '#4f6484', 'krata'], ['#cfc2a4', '#5f6b4c', 'krata'], ['#e2dccf', '#6b7c96', 'paski'],
];
const KNITWEAR: readonly (string | Fabric)[] = [
  '#7a3f3a', '#4d6274', '#6e6a4c', '#8a6a48', '#5a4a62', '#a08a6a', ['#6a4a42', '#c7a878', 'paski'], ['#44566e', '#b7a98e', 'paski'],
];
const DRESSES: readonly (string | Fabric)[] = [
  ['#b84c4a', '#f3e3c8', 'kwiaty'], ['#4f6a92', '#f2dfc4', 'kwiaty'], ['#e6d6b8', '#b5574a', 'kwiaty'], ['#7b5a86', '#f0d9c4', 'kwiaty'],
  ['#5f7f6b', '#f4e6c6', 'kwiaty'], ['#d9a04c', '#7a3f34', 'kwiaty'], '#a8566a', '#c98a5a', '#6a7da0',
];
const BLOUSES: readonly (string | Fabric)[] = [
  '#f0e6d8', '#e8c6b8', '#c9d3de', '#e2cf9e', ['#f0e4d0', '#b0605c', 'kwiaty'], ['#dfe3e6', '#6a86a8', 'paski'],
];
const SKIRTS: readonly (string | Fabric)[] = ['#5b4a5e', '#3f4c66', '#7a5a48', '#6a6f58', '#8a4a48', ['#7d6a58', '#4a3f3a', 'krata']];
const COATS = ['#a5764f', '#8a5560', '#5e6f86', '#b09a78', '#6f5a72', '#7c4a40', '#5f7466'] as const;
const SCARVES = ['#c9504a', '#e0c08a', '#5f86a8', '#d9d0c2', '#b7748a', '#7f9a68'] as const;
const LIGHT_SHOES = ['#8a5a44', '#c2ad92', '#4a3a36', '#6a3f3a', '#2f2a2a'] as const;
const BAGS = ['#6a4030', '#3a2f2c', '#8a6a48', '#5a3a42'] as const;

/** Stoczniowiec. `body` narzuca strój, na przykład fartuch spawacza. */
export function dressWorker(random: SeededRandom, detail: Figure['detail'], body?: PieceName): DressedFigure {
  const suit = random.pick(WORK_CLOTHES);
  const trousers = random.between(0, 1) < 0.6 ? suit : random.pick(WORK_CLOTHES);
  const chosen = body ?? random.pick(['ogrodniczki', 'ogrodniczki', 'bluza_robocza', 'bluza_robocza', 'koszula_robocza'] as const);
  const head = body === 'fartuch' ? 'maska' : random.pick(['kask', 'kask', 'kask', 'kask', 'beret', 'wlosy_krotkie'] as const);
  return {
    pieces: [chosen, head],
    detail,
    outfit: {
      ...complexion(random),
      hat: head === 'beret' ? random.pick(DARK_CAPS) : random.pick(HELMETS),
      top: random.pick(WORK_SHIRTS),
      outer: suit,
      bottom: chosen === 'ogrodniczki' ? suit : trousers,
      shoes: random.pick(DARK_SHOES),
      accent: '#6b4a34',
    },
  };
}

/** Mieszkaniec Gdańska albo ktoś z rodziny strajkujących. */
export function dressTownsman(random: SeededRandom, detail: Figure['detail']): DressedFigure {
  const body = random.pick(['marynarka', 'marynarka', 'koszula', 'sweter', 'kamizelka'] as const);
  const head = random.pick(['wlosy_krotkie', 'wlosy_krotkie', 'wlosy_dluzsze', 'beret', 'kaszkiet'] as const);
  const jacket = random.pick(JACKETS);
  return {
    pieces: [body, head],
    detail,
    outfit: {
      ...complexion(random),
      hat: random.pick([...DARK_CAPS, ...JACKETS]),
      top: random.pick(body === 'sweter' ? KNITWEAR : SHIRTS),
      outer: jacket,
      bottom: random.pick(TROUSERS),
      shoes: random.pick(DARK_SHOES),
      accent: '#5a3c2a',
    },
  };
}

export function dressTownswoman(random: SeededRandom, detail: Figure['detail']): DressedFigure {
  const body = random.pick(['sukienka', 'sukienka', 'spodnica', 'kardigan', 'kardigan', 'plaszcz'] as const);
  const head = random.pick(['wlosy_bob', 'wlosy_bob', 'wlosy_dlugie', 'kok', 'chustka'] as const);
  const bag = random.pick([[], [], ['torebka'], ['siatka']] as const);
  return {
    pieces: [body, head, ...bag],
    detail,
    outfit: {
      ...complexion(random),
      hat: random.pick(SCARVES),
      top: random.pick(body === 'sukienka' ? DRESSES : BLOUSES),
      outer: random.pick(body === 'plaszcz' ? COATS : [...COATS, ...JACKETS]),
      bottom: random.pick(SKIRTS),
      shoes: random.pick(LIGHT_SHOES),
      accent: random.pick(BAGS),
    },
  };
}

/** Która barwa stroju rządzi z daleka na tułowiu i na nogach. */
const SEEN_FROM_FAR: Partial<Record<PieceName, readonly [upper: WornDye, lower: WornDye]>> = {
  ogrodniczki: ['outer', 'bottom'],
  bluza_robocza: ['outer', 'bottom'],
  koszula_robocza: ['top', 'bottom'],
  marynarka: ['outer', 'bottom'],
  kamizelka: ['outer', 'bottom'],
  koszula: ['top', 'bottom'],
  sweter: ['top', 'bottom'],
  sukienka: ['top', 'top'],
  spodnica: ['top', 'bottom'],
  kardigan: ['outer', 'bottom'],
  plaszcz: ['outer', 'outer'],
};
const IN_SKIRTS: readonly PieceName[] = ['sukienka', 'spodnica', 'kardigan', 'plaszcz'];
const BARE_HEADS: readonly PieceName[] = ['wlosy_krotkie', 'wlosy_dluzsze', 'wlosy_bob', 'wlosy_dlugie', 'kok'];

/** Ta sama osoba złożona z około stu trójkątów, do oglądania z daleka. */
export function seenFromFar({ pieces: [body, head], outfit }: DressedFigure): Figure {
  const [upper, lower] = SEEN_FROM_FAR[body] ?? ['outer', 'bottom'];
  return {
    pieces: [IN_SKIRTS.includes(body) ? 'z_daleka_spodnica' : 'z_daleka'],
    detail: 'distant',
    outfit: {
      skin: outfit.skin,
      hat: outfit[BARE_HEADS.includes(head) ? 'hair' : 'hat'],
      outer: outfit[upper],
      bottom: outfit[lower],
    },
  };
}

function complexion(random: SeededRandom): Pick<DressedFigure['outfit'], 'skin' | 'hair'> {
  return { skin: random.pick(SKINS), hair: random.pick(HAIR) };
}
