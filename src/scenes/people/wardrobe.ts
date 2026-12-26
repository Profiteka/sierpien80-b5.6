import type { SeededRandom } from '../../random.ts';
import type { Fabric, Figure, Outfit } from './crowd.ts';
import type { PieceName } from './pieces.ts';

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

/** Stoczniowiec. `body` narzuca strój, na przykład fartuch spawacza. */
export function dressWorker(random: SeededRandom, detail: Figure['detail'], body?: PieceName): Figure {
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

function complexion(random: SeededRandom): Outfit {
  return { skin: random.pick(SKINS), hair: random.pick(HAIR) };
}
