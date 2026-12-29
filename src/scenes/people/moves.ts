import { mix } from '../../curves.ts';
import { ANKLE_M, STANDING, type Stance } from './skeleton.ts';

/** Zapętlony ruch postaci. */
export interface Move {
  /** Czas jednej pętli w sekundach, a przy chodzie jej długość w metrach. */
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
/** To samo wahanie, ale z postojem na obu końcach: tak człowiek przenosi ciężar ciała i spojrzenie. */
export const settle = (value: number, firmness = 2) => Math.tanh(value * firmness) / Math.tanh(firmness);

/** Ciężar ciała raz na jednej, raz na drugiej nodze, do tego oddech i spojrzenia, które na chwilę się zatrzymują. */
export function idle(phase: number, lookDeg = 14): Pick<Stance, 'hips' | 'hipsTurn' | 'chestTurn' | 'headTurn'> {
  const lean = settle(sway(phase));
  const look = settle(0.7 * sway(phase, 1, 0.35) + 0.5 * sway(phase, 2, 0.1));
  return {
    hips: [0.03 * lean, -0.009 - 0.003 * lean * lean, 0.005 * sway(phase, 2)],
    hipsTurn: { roll: -2.2 * lean, yaw: 2.5 * lean },
    chestTurn: { roll: 2.9 * lean, pitch: 1.6 + 0.7 * sway(phase, 3), yaw: 0.2 * lookDeg * look - 1.5 * lean },
    headTurn: { yaw: 0.8 * lookDeg * look, roll: -0.7 * lean, pitch: 1.5 + 2 * sway(phase, 2, 0.6) },
  };
}

/** Stopy szerzej, jedna z przodu. */
export const STANCE_WIDE = { footL: [0.2, ANKLE_M, 0.12], footR: [-0.2, ANKLE_M, -0.14] } as const satisfies Partial<Stance>;
/** Poza opisana różnicami względem swobodnego stania. */
export function pose(changes: Partial<Stance>): Stance {
  return { ...STANDING, ...changes };
}

/** Ruchy wspólne dla obu scen: stanie i rozmowa. */
export const EVERYDAY = {
  stoi: { loop: 9, pose: (phase) => pose(idle(phase)) },
  rece_splecione: {
    loop: 10,
    pose: (phase) =>
      pose({ ...idle(phase, 18), handL: [0.035, 0.93, 0.19], handR: [-0.035, 0.94, 0.2], elbowL: [1, -0.2, -0.6], elbowR: [-1, -0.2, -0.6], gripL: 0.5, gripR: 0.5 }),
  },
  rece_na_biodrach: {
    loop: 8,
    pose: (phase) =>
      pose({ ...idle(phase, 22), handL: [0.19, 1.02, 0.03], handR: [-0.19, 1.02, 0.03], elbowL: [1, -0.1, -0.5], elbowR: [-1, -0.1, -0.5], gripL: 0.5, gripR: 0.5, ...STANCE_WIDE }),
  },
  rece_skrzyzowane: {
    loop: 11,
    pose: (phase) =>
      pose({ ...idle(phase, 16), handL: [-0.12, 1.2, 0.2], handR: [0.12, 1.16, 0.23], elbowL: [1, -0.7, 0.35], elbowR: [-1, -0.7, 0.35], gripL: 0.4, gripR: 0.4 }),
  },
  rozmawia: {
    loop: 6.5,
    pose: (phase) => {
      const beat = 0.5 + 0.5 * settle(sway(phase, 3), 1.4);
      const other = 0.5 + 0.5 * settle(sway(phase, 2, 0.4), 1.4);
      return pose({
        ...idle(phase, 10),
        chestTurn: { pitch: 2.5 + 1.5 * sway(phase, 3, -0.06), yaw: 3 * sway(phase, 1, 0.2) + 2 * beat },
        headTurn: { pitch: 2 + 3 * sway(phase, 3, -0.04), yaw: 4 * sway(phase, 1, 0.3), roll: 2 * sway(phase, 2) },
        handR: [mix(-0.17, -0.23, beat), mix(1.02, 1.2, beat), mix(0.3, 0.38, beat)],
        elbowR: [-0.7, -0.6, -0.5],
        wristR: { roll: -14 * sway(phase, 3, -0.1) },
        gripR: mix(0.35, 0.1, beat),
        handL: [0.2, mix(0.92, 1.08, other), mix(0.2, 0.28, other)],
        elbowL: [0.7, -0.6, -0.5],
        gripL: mix(0.4, 0.15, other),
      });
    },
  },
  slucha: {
    loop: 7.5,
    pose: (phase) =>
      pose({ ...idle(phase, 6), headTurn: { pitch: 5 + 3.5 * sway(phase, 3), roll: 5, yaw: 4 * sway(phase) }, handR: [-0.1, 1.13, 0.2], elbowR: [-0.8, -0.8, 0], handL: [0.02, 1.08, 0.22], elbowL: [0.9, -0.6, -0.2], gripL: 0.5, gripR: 0.5 }),
  },
} as const satisfies Record<string, Move>;
