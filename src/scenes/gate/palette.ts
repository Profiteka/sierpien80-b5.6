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
  gold: '#e0ab4c',
  blankFill: '#c4bcb8',
  horn: '#c9c6c4',
  hornInside: '#55536a',
  board: '#f3dcb4',
  boardLine: '#b5563c',
  bush: '#5c7a4a',
  leaf: '#6f9450',
  leafDark: '#4c7040',
  trunk: '#6d5a5c',

  ground: '#9c93ad',
  joint: 'rgba(58, 48, 78, 0.55)',
  hall: '#9a8698',
  hallRoof: '#5d5a80',
  town: '#5a5686',

  // Barwy świecące: tych nic już nie przyciemnia.
  lampGlass: '#ffe0a0',
  window: '#ffc56b',
  windowDim: '#c98a55',
} as const;

/** Kolorowe żarówki na bramie i wianku. */
export const BULBS = ['#ffd35c', '#ff5a4e', '#6fe08a', '#5cb8ff', '#ffd35c', '#ff8f4a'] as const;

/** Barwa zewnętrznych płatków i środka kwiatu. */
export type Blossom = readonly [petals: string, middle: string];
export const BLOSSOMS = {
  red: ['#b3222f', '#e8424a'],
  pink: ['#e0709c', '#ffa9c8'],
  cream: ['#fff1e2', '#ffd98a'],
  yellow: ['#f0a92c', '#ffd764'],
} as const satisfies Record<string, Blossom>;
