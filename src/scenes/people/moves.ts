import type { Point3 } from '../solidBuilder.ts';
import { ANKLE_M, STANDING, type Stance } from './skeleton.ts';

/** Zapętlony ruch postaci. */
export interface Move {
  /** Czas jednej pętli w sekundach, a przy chodzie droga dwóch kroków w metrach. */
  loop: number;
  /** Tyle pętli postać wykonuje, zanim odpocznie. Przerwa kończy się po `length` pętlach. */
  series?: { play: number; length: number };
  /** Chwila uderzenia narzędziem jako część pętli. */
  strikeAt?: number;
  /** Poza w danej części pętli, od 0 do 1. */
  pose(phase: number): Stance;
}

/** Kolejna pętla ruchu i jej część w danej chwili. `offset` od 0 do 1 przesuwa jedną osobę względem innych. */
function beatAt({ loop, series }: Move, clockS: number, offset: number): number {
  return clockS / loop + offset * (series?.length ?? 1);
}

function isPlaying({ series }: Move, beat: number): boolean {
  return !series || Math.floor(beat) % series.length < series.play;
}

/** Część pętli w danej chwili. W przerwie między seriami postać czeka w pozie z początku pętli. */
export function phaseAt(move: Move, clockS: number, offset: number): number {
  const beat = beatAt(move, clockS, offset);
  return isPlaying(move, beat) ? beat % 1 : 0;
}

/** Czy narzędzie uderzyło w ciągu ostatnich `deltaS` sekund. Dzięki temu uderzenie widać i słychać razem. */
export function hasStruck(move: Move, clockS: number, deltaS: number, offset: number): boolean {
  if (move.strikeAt === undefined) {
    return false;
  }
  const strike = Math.floor(beatAt(move, clockS, offset) - move.strikeAt);
  return strike > Math.floor(beatAt(move, clockS - deltaS, offset) - move.strikeAt) && isPlaying(move, strike);
}

/** Płynne wahanie od −1 do 1. Całkowita liczba powtórzeń domyka pętlę. */
export const sway = (phase: number, times = 1, shift = 0) => Math.sin((phase * times + shift) * 2 * Math.PI);
export const mix = (from: number, to: number, share: number) => from + (to - from) * share;
export const mixPoint = (from: Point3, to: Point3, share: number): Point3 => [
  mix(from[0], to[0], share),
  mix(from[1], to[1], share),
  mix(from[2], to[2], share),
];

export function smooth(from: number, to: number, value: number): number {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
}

/** Ciężar ciała raz na jednej, raz na drugiej nodze, do tego oddech i spokojne spojrzenia na boki. */
export function idle(phase: number, lookDeg = 14): Pick<Stance, 'hips' | 'hipsTurn' | 'chestTurn' | 'headTurn'> {
  const lean = sway(phase);
  return {
    hips: [0.022 * lean, -0.006 - 0.004 * lean * lean, 0.006 * sway(phase, 2)],
    hipsTurn: { roll: -1.6 * lean },
    chestTurn: { roll: 2.2 * lean, pitch: 1.5 + 0.7 * sway(phase, 3), yaw: 2 * sway(phase, 1, 0.2) },
    headTurn: { yaw: lookDeg * (0.7 * sway(phase, 1, 0.35) + 0.3 * sway(phase, 2, 0.1)), pitch: 2 * sway(phase, 2, 0.6) },
  };
}

/** Stopy szerzej, jedna z przodu. */
export const STANCE_WIDE = { footL: [0.2, ANKLE_M, 0.12], footR: [-0.2, ANKLE_M, -0.14] } as const satisfies Partial<Stance>;
/** Poza opisana różnicami względem swobodnego stania. */
export function pose(changes: Partial<Stance>): Stance {
  return { ...STANDING, ...changes };
}

/** Kroki. `carry` opisuje, czym różni się góra ciała kogoś, kto coś niesie albo pcha. */
export function walk(phase: number, carry: Partial<Stance> = {}): Stance {
  const foot = (side: 1 | -1): Point3 => {
    const step = (phase + (side > 0 ? 0 : 0.5)) % 1;
    // Sześć dziesiątych cyklu stopa stoi na ziemi i cofa się względem ciała, potem przelatuje do przodu.
    const isSwinging = step > 0.6;
    const share = isSwinging ? (step - 0.6) / 0.4 : step / 0.6;
    const forward = isSwinging ? mix(-0.3, 0.32, smooth(0, 1, share)) : mix(0.32, -0.3, share);
    return [side * 0.075, ANKLE_M + (isSwinging ? 0.13 * Math.sin(Math.PI * share) : 0), forward];
  };
  const swingArm = sway(phase, 1, 0.22);
  return pose({
    hips: [0.012 * sway(phase, 1, 0.1), -0.03 + 0.018 * sway(phase, 2, 0.05), 0.02],
    hipsTurn: { yaw: -5 * swingArm },
    chestTurn: { yaw: 9 * swingArm, pitch: 3 },
    headTurn: { yaw: -4 * swingArm, pitch: -1 },
    handL: [0.23, 0.84 + 0.05 * Math.abs(swingArm), 0.04 - 0.24 * swingArm],
    handR: [-0.23, 0.84 + 0.05 * Math.abs(swingArm), 0.04 + 0.24 * swingArm],
    footL: foot(1),
    footR: foot(-1),
    kneeL: [0.05, 0, 1],
    kneeR: [-0.05, 0, 1],
    ...carry,
  });
}

/** Ruchy wspólne dla obu scen: stanie, rozmowa i chodzenie. */
export const EVERYDAY = {
  stoi: { loop: 9, pose: (phase) => pose(idle(phase)) },
  rece_splecione: {
    loop: 10,
    pose: (phase) =>
      pose({ ...idle(phase, 18), handL: [0.035, 0.93, 0.19], handR: [-0.035, 0.94, 0.2], elbowL: [1, -0.2, -0.6], elbowR: [-1, -0.2, -0.6] }),
  },
  rece_na_biodrach: {
    loop: 8,
    pose: (phase) =>
      pose({ ...idle(phase, 22), handL: [0.19, 1.02, 0.03], handR: [-0.19, 1.02, 0.03], elbowL: [1, -0.1, -0.5], elbowR: [-1, -0.1, -0.5], ...STANCE_WIDE }),
  },
  rece_skrzyzowane: {
    loop: 11,
    pose: (phase) =>
      pose({ ...idle(phase, 16), handL: [-0.12, 1.2, 0.2], handR: [0.12, 1.16, 0.23], elbowL: [1, -0.7, 0.35], elbowR: [-1, -0.7, 0.35] }),
  },
  rozmawia: {
    loop: 6.5,
    pose: (phase) => {
      const beat = 0.5 + 0.5 * sway(phase, 3);
      return pose({
        ...idle(phase, 10),
        handR: [-0.2, mix(1.02, 1.22, beat), mix(0.3, 0.38, beat)],
        elbowR: [-0.7, -0.6, -0.5],
        handL: [0.2, mix(0.92, 1.08, 0.5 + 0.5 * sway(phase, 2, 0.4)), 0.24],
        elbowL: [0.7, -0.6, -0.5],
      });
    },
  },
  slucha: {
    loop: 7.5,
    pose: (phase) =>
      pose({ ...idle(phase, 6), headTurn: { pitch: 5 + 3.5 * sway(phase, 3), roll: 5, yaw: 4 * sway(phase) }, handR: [-0.1, 1.13, 0.2], elbowR: [-0.8, -0.8, 0], handL: [0.02, 1.08, 0.22], elbowL: [0.9, -0.6, -0.2] }),
  },
  idzie: { loop: 1.42, pose: (phase) => walk(phase) },
} as const satisfies Record<string, Move>;
