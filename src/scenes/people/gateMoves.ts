import type { Point3 } from '../solidBuilder.ts';
import { idle, mix, mixPoint, type Move, pose, smooth, STANCE_WIDE, sway, walk } from './moves.ts';
import type { Stance } from './skeleton.ts';

/** Pręt, za który chwyta dłoń, jest tak daleko z boku, gdy człowiek stoi dokładnie między dwoma prętami. */
const BAR_ASIDE_M = 0.3;

/** Dłoń nad głową, która macha: raz na pętlę w prawo i w lewo. */
const waving = (phase: number): Pick<Stance, 'handR' | 'elbowR'> => ({
  handR: [-0.34 - 0.17 * sway(phase), 1.86, 0.18],
  elbowR: [-1, -0.3, 0.1],
});

/** Jedna ręka sięga między pręty, druga trzyma pręt obok. */
const reaching = (phase: number): Partial<Stance> => ({
  hips: [0, -0.02, 0.05],
  chestTurn: { pitch: 13 + sway(phase), yaw: 9 },
  headTurn: { pitch: -8, yaw: -8 + 2 * sway(phase) },
  handR: [0, 1.14 + 0.008 * sway(phase, 2), 0.6],
  handL: [0.13, 1.34, 0.4],
  elbowR: [-0.8, -1, -0.2],
  elbowL: [0.9, -0.8, -0.2],
  footL: [0.1, 0.08, 0.16],
  prop: [0, 1.15, 0.66],
});

/** Tak daleko przed sobą i tak wysoko dwie osoby spotykają się dłońmi, gdy podają sobie kartki. */
export const PASS_M = { ahead: 0.47, height: 1.3 } as const;

/** Prawa ręka wyciągnięta po kartki albo z kartkami. Obie osoby stoją twarzą do siebie i trzymają plik za dwa końce. */
const passing = (phase: number): Partial<Stance> => ({
  hips: [0, -0.012, 0.02],
  chestTurn: { pitch: 6 + 0.6 * sway(phase), yaw: 7 },
  headTurn: { pitch: 7, yaw: -4 },
  handR: [-0.02, PASS_M.height - 0.02, PASS_M.ahead - 0.1],
  handL: [0.16, 1.06, 0.21],
  elbowR: [-0.8, -1, -0.2],
  elbowL: [0.9, -0.5, -0.5],
  footL: [0.1, 0.08, 0.1],
  prop: [0, PASS_M.height, PASS_M.ahead],
});

/** Plik kartek trzymany oburącz przed sobą. */
const HOLDING_SHEETS: Partial<Stance> = {
  handR: [-0.085, 1.12, 0.26],
  handL: [0.085, 1.12, 0.26],
  elbowL: [0.8, -0.8, -0.4],
  elbowR: [-0.8, -0.8, -0.4],
  prop: [0, 1.14, 0.3],
  propTurn: { pitch: -14 },
  propScale: 1,
};

/** Drepcze w miejscu, gdy się obraca. */
const stepping = (phase: number, carry: Partial<Stance> = {}): Stance =>
  pose({
    hips: [0.015 * sway(phase), -0.015, 0],
    footL: [0.1, 0.08 + 0.06 * Math.max(0, sway(phase)), 0.02],
    footR: [-0.1, 0.08 + 0.06 * Math.max(0, -sway(phase)), 0],
    ...carry,
  });

/**
 * Odpowiada graczowi i wyciągniętą ręką pokazuje bramę.
 * @param side ręka: 1 to lewa, −1 prawa
 * @param aheadM jak daleko przed siebie sięga dłoń. Wartość ujemna to kierunek za plecami.
 */
const pointing = (side: 1 | -1, aheadM: number): Move => ({
  loop: 4.6,
  pose: (phase) => {
    const raised = smooth(0.02, 0.16, phase) * (1 - smooth(0.72, 0.95, phase));
    const shown = mixPoint([side * 0.24, 0.9, 0.12], [side * 0.6, 1.4 + 0.03 * sway(phase, 4), aheadM], raised);
    const resting: Point3 = [side * -0.21, mix(0.86, 1, 0.5 + 0.5 * sway(phase, 2)), 0.17];
    return pose({
      ...idle(phase, 0),
      headTurn: { pitch: 2 * sway(phase, 4), yaw: side * 8 * raised },
      chestTurn: { yaw: side * 14 * raised, pitch: 2 },
      handL: side > 0 ? shown : resting,
      handR: side > 0 ? resting : shown,
      elbowL: [0.8, -0.8, -0.2],
      elbowR: [-0.8, -0.8, -0.2],
    });
  },
});

/** Ruchy ludzi pod bramą w scenie 2. Klucze są wartościami pól „ruch” w `content/scena2.json`. */
export const AT_THE_GATE = {
  /** Obie dłonie na prętach kraty. */
  trzyma_krate: {
    loop: 9,
    pose: (phase) =>
      pose({
        ...idle(phase, 20),
        chestTurn: { pitch: 7 + sway(phase, 2), yaw: 3 * sway(phase) },
        handL: [BAR_ASIDE_M, 1.28, 0.4],
        handR: [-BAR_ASIDE_M, 1.2, 0.4],
        elbowL: [0.6, -1, -0.3],
        elbowR: [-0.6, -1, -0.3],
      }),
  },
  /** Jedna ręka oparta wysoko o kratę. */
  opiera_sie: {
    loop: 10,
    pose: (phase) =>
      pose({
        ...idle(phase, 18),
        chestTurn: { pitch: 6, roll: -5, yaw: 6 },
        handR: [-BAR_ASIDE_M, 1.52, 0.4],
        elbowR: [-1, -0.6, 0],
        handL: [0.19, 1.02, 0.03],
        elbowL: [1, -0.1, -0.5],
      }),
  },
  macha: {
    loop: 1.1,
    pose: (phase) => pose({ ...STANCE_WIDE, chestTurn: { roll: 4, yaw: -4 }, headTurn: { pitch: -4 }, ...waving(phase) }),
  },
  /** Droga dwóch kroków, jak w zwykłym chodzie. */
  idzie_machajac: { loop: 1.42, pose: (phase) => walk(phase, { headTurn: { pitch: -3 }, ...waving(phase) }) },
  siega: { loop: 5, pose: (phase) => pose(reaching(phase)) },
  /** Ta sama poza, gdy paczka jest już w dłoni. */
  siega_z_paczka: { loop: 5, pose: (phase) => pose({ ...reaching(phase), propScale: 1 }) },
  trzyma_paczke: {
    loop: 8,
    pose: (phase) =>
      pose({
        ...idle(phase, 0),
        headTurn: { pitch: 2 + 3 * sway(phase, 2), yaw: 4 * sway(phase) },
        handR: [-0.1, 1.04, 0.28],
        handL: [0.1, 1.02, 0.28],
        elbowL: [0.8, -0.8, -0.4],
        elbowR: [-0.8, -0.8, -0.4],
        prop: [0, 1.05, 0.3],
        propScale: 1,
      }),
  },
  /** Bukiet trzymany przy piersi. */
  trzyma_kwiaty: {
    loop: 9,
    pose: (phase) =>
      pose({
        ...idle(phase, 12),
        handR: [-0.05, 1.05, 0.22],
        handL: [0.05, 1.12, 0.22],
        elbowL: [0.9, -0.7, -0.3],
        elbowR: [-0.9, -0.7, -0.3],
        prop: [0, 1.02, 0.25],
        propTurn: { pitch: 12, roll: -14 },
        propScale: 1,
      }),
  },
  pokazuje_w_lewo: pointing(1, -0.16),
  pokazuje_w_prawo: pointing(-1, -0.16),
  pokazuje_przed_siebie_w_lewo: pointing(1, 0.42),
  pokazuje_przed_siebie_w_prawo: pointing(-1, 0.42),
  drepcze: { loop: 0.9, pose: (phase) => stepping(phase) },

  siega_po_kartki: { loop: 5, pose: (phase) => pose(passing(phase)) },
  /** Ta sama poza z kartką w dłoni. */
  podaje_kartki: { loop: 5, pose: (phase) => pose({ ...passing(phase), propScale: 1 }) },
  trzyma_kartki: {
    loop: 9,
    pose: (phase) => pose({ ...idle(phase, 0), headTurn: { pitch: 12 + 6 * sway(phase, 2), yaw: 9 * sway(phase) }, ...HOLDING_SHEETS }),
  },
  drepcze_z_kartkami: { loop: 0.9, pose: (phase) => stepping(phase, HOLDING_SHEETS) },
  /** Jedna kartka trzymana oburącz na wysokości piersi. Wzrok idzie po wierszach. */
  czyta_kartke: {
    loop: 7,
    pose: (phase) =>
      pose({
        ...idle(phase, 0),
        headTurn: { pitch: 21 + 2 * sway(phase), yaw: 4 * sway(phase, 3) },
        handR: [-0.09, 1.17 + 0.006 * sway(phase, 2), 0.29],
        handL: [0.09, 1.17 + 0.006 * sway(phase, 2), 0.29],
        elbowL: [0.7, -1, -0.3],
        elbowR: [-0.7, -1, -0.3],
        prop: [0, 1.24 + 0.006 * sway(phase, 2), 0.32],
        propTurn: { pitch: -52 },
        propScale: 1,
      }),
  },
} as const satisfies Record<string, Move>;
