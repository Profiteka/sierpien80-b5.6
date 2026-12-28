/**
 * Barwy brył przed bramą według R5 i R8. To kolory samych przedmiotów. Granat zmierzchu i ciepło lamp
 * dodaje światło z `dusk.ts`.
 */
export const COLORS = {
  plaster: '#e0bfa6',
  plasterDark: '#a98f8c',
  coping: '#ecd0b6',
  concrete: '#a69aa8',
  steel: '#6a6b90',
  steelLight: '#8284a8',
  roof: '#5a5f96',
  door: '#4d5178',
  windowFrame: '#2f2f45',
  wood: '#8a6a52',
  gold: '#e2b356',
  goldLight: '#f7dc94',
  goldDark: '#a8783a',
  blankFill: '#b9b6be',
  horn: '#c9c6c4',
  hornInside: '#55536a',
  board: '#f3dcb4',
  boardLine: '#b5563c',
  bush: '#5c7a4a',
  leafLight: '#9dbb62',
  leaf: '#6f9450',
  leafDark: '#48693e',
  trunk: '#6d5a5c',

  ground: '#857c9e',
  joint: 'rgba(58, 48, 78, 0.55)',
  hall: '#9a8698',
  hallRoof: '#5d5a80',
  hull: '#8b8aa6',
  hullLight: '#c9bfc4',
  hullRed: '#b0444a',
  scaffold: '#b98546',
  plank: '#a2764c',
  town: '#5a5686',
  townLight: '#716b9c',

  // Barwy świecące: tych nic już nie przyciemnia.
  lampGlass: '#ffe0a0',
  window: '#ffc56b',
  windowDim: '#c98a55',
} as const;

/** Kolorowe żarówki na bramie i wianku. */
export const BULBS = ['#ffd35c', '#ff5a4e', '#6fe08a', '#5cb8ff', '#ffd35c', '#ff8f4a'] as const;

/** Ciemniejsza i jaśniejsza barwa płatków. */
export type Blossom = readonly [dark: string, light: string];
export const BLOSSOMS = {
  red: ['#a81d2c', '#d9323d'],
  pink: ['#d86a98', '#ffa3c6'],
  cream: ['#e6d8cf', '#fff6ea'],
  yellow: ['#f0ad22', '#ffe05e'],
  redHydrangea: ['#8f1826', '#c12633', '#e6444b'],
  pinkHydrangea: ['#c2578a', '#ea7fae', '#ffb3d0'],
} as const;
