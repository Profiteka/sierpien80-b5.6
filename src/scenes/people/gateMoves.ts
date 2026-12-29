import { mix, smooth } from '../../curves.ts';
import type { Point3 } from '../solidBuilder.ts';
import { idle, type Move, pose, settle, STANCE_WIDE, sway } from './moves.ts';
import { JOINTS, type Stance } from './skeleton.ts';
import { swingAround } from './stanceMix.ts';

/** Pręt, za który chwyta dłoń, jest tak daleko z boku, gdy człowiek stoi dokładnie między dwoma prętami. */
const BAR_ASIDE_M = 0.3;
/** Dłonie na prętach bramy zostają na swoim miejscu, choć ciało się porusza. */
const AT_BARS = { handsWith: 'ground', gripL: 0.8, gripR: 0.8 } as const satisfies Partial<Stance>;

/** Dłoń nad głową, która macha: raz na pętlę w prawo i w lewo. Nadgarstek spóźnia się za przedramieniem. */
const waving = (phase: number): Pick<Stance, 'handR' | 'elbowR' | 'wristR' | 'gripR'> => ({
  handR: [-0.42 - 0.13 * sway(phase), 1.79 - 0.03 * sway(phase) ** 2, 0.16],
  elbowR: [-1, -0.45, 0.1],
  wristR: { roll: 20 * sway(phase, 1, -0.12) },
  gripR: 0.04,
});

/** Lewa dłoń trzyma pręt, a prawa jest wyciągnięta między prętami, wnętrzem do góry. Paczka kładzie się na niej. */
const reaching = (phase: number): Partial<Stance> => ({
  ...AT_BARS,
  hips: [-0.02, -0.022, 0.06],
  hipsTurn: { yaw: 6, pitch: 3 },
  chestTurn: { pitch: 11 + 0.8 * sway(phase, 2), yaw: 8 },
  headTurn: { pitch: -7, yaw: -10 },
  handR: [0, 1.075 + 0.006 * sway(phase, 2), 0.62],
  handL: [BAR_ASIDE_M, 1.3, 0.4],
  elbowR: [0.2, -1, -0.2],
  elbowL: [0.9, -0.8, -0.2],
  wristR: { yaw: -60 },
  // Palce co chwilę zapraszają: „daj”.
  gripR: 0.1 + 0.25 * smooth(0.55, 0.9, sway(phase, 1)),
  footL: [0.13, 0.08, 0.16],
  footR: [-0.12, 0.08, -0.12],
  prop: [0, 1.15, 0.66],
});

/** Plik kartek trzymany oburącz przed sobą. */
const HOLDING_SHEETS: Partial<Stance> = {
  handR: [-0.085, 1.1, 0.25],
  handL: [0.085, 1.09, 0.27],
  elbowL: [0.8, -0.8, -0.4],
  elbowR: [-0.8, -0.8, -0.4],
  gripL: 0.55,
  gripR: 0.6,
  prop: [0, 1.12, 0.3],
  propTurn: { pitch: -16 },
};

/** Tak daleko przed sobą i tak wysoko dwie osoby spotykają się dłońmi, gdy podają sobie kartki. */
export const PASS_M = { ahead: 0.47, height: 1.2 } as const;

/** Prawa ręka wyciągnięta do drugiej osoby. Ciało idzie za ręką: prawy bark i biodro do przodu, ciężar na przedniej nodze. */
const passing = (phase: number): Partial<Stance> => ({
  hips: [-0.015, -0.016, 0.045],
  hipsTurn: { yaw: 7, pitch: 2 },
  chestTurn: { pitch: 6 + 0.6 * sway(phase), yaw: 12, roll: -2 },
  headTurn: { pitch: 6, yaw: -14 },
  handR: [-0.02, PASS_M.height - 0.02, PASS_M.ahead - 0.1],
  elbowR: [-0.8, -1, -0.2],
  footL: [0.12, 0.08, 0.12],
  footR: [-0.11, 0.08, -0.08],
});

/**
 * Odpowiada graczowi i wyciągniętą ręką pokazuje bramę. Druga ręka jest przy ciele i trzyma to, co ktoś w niej miał.
 * @param side ręka: 1 to lewa, −1 prawa
 * @param target gdzie sięga dłoń: jak daleko w bok i jak daleko przed siebie. Ujemna druga liczba to kierunek za plecami.
 */
const pointing = (side: 1 | -1, [asideM, aheadM]: readonly [number, number]): Move => ({
  loop: 4.6,
  pose: (phase) => {
    const raised = smooth(0.02, 0.2, phase) * (1 - smooth(0.7, 0.95, phase));
    const shoulder = JOINTS[side > 0 ? 'upperArmL' : 'upperArmR'];
    const shown = swingAround(shoulder, [side * 0.25, 0.87, 0.12], [side * asideM, 1.4 + 0.02 * sway(phase, 4), aheadM], raised);
    const resting: Point3 = [side * -0.21, mix(0.95, 1.03, 0.5 + 0.5 * settle(sway(phase, 2), 1.4)), 0.19];
    const [handL, handR] = side > 0 ? [shown, resting] : [resting, shown];
    const [gripL, gripR] = side > 0 ? [0.25 - 0.15 * raised, 0.45] : [0.45, 0.25 - 0.15 * raised];
    return pose({
      ...idle(phase, 0),
      hips: [side * 0.03 * raised, -0.012, 0],
      headTurn: { pitch: 2 * sway(phase, 4), yaw: side * 8 * raised },
      chestTurn: { yaw: side * 14 * raised, roll: side * -3 * raised, pitch: 2 },
      handL, handR, gripL, gripR,
      elbowL: [0.5, -1, -0.4],
      elbowR: [-0.5, -1, -0.4],
      prop: [resting[0], resting[1] - 0.02, resting[2] + 0.05],
      propTurn: { pitch: 24, roll: side * -10 },
    });
  },
});
const BEHIND = [0.7, -0.2] as const;
const AHEAD = [0.5, 0.47] as const;

/** Ruchy ludzi pod bramą w scenie 2. Klucze są wartościami pól „ruch” w `content/scena2.json`. */
export const AT_THE_GATE = {
  /** Obie dłonie na prętach kraty. */
  trzyma_krate: {
    loop: 9,
    pose: (phase) =>
      pose({
        ...idle(phase, 20),
        ...AT_BARS,
        chestTurn: { pitch: 7 + sway(phase, 2), yaw: 4 * settle(sway(phase, 1, 0.35)) },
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
        ...AT_BARS,
        chestTurn: { pitch: 6, roll: -5, yaw: 6 },
        handR: [-BAR_ASIDE_M, 1.52, 0.4],
        elbowR: [-1, -0.6, 0],
        handL: [0.19, 1.02, 0.03],
        elbowL: [1, -0.1, -0.5],
      }),
  },
  macha: {
    loop: 0.95,
    pose: (phase) =>
      pose({ ...STANCE_WIDE, hips: [-0.012 * sway(phase), -0.012, 0], chestTurn: { roll: 4 - 1.5 * sway(phase), yaw: -4 }, headTurn: { pitch: -4, roll: -3 }, ...waving(phase) }),
  },
  siega: { loop: 5, pose: (phase) => pose(reaching(phase)) },
  trzyma_paczke: {
    loop: 8,
    pose: (phase) =>
      pose({
        ...idle(phase, 0),
        headTurn: { pitch: 2 + 3 * sway(phase, 2), yaw: 4 * sway(phase) },
        handR: [-0.1, 1.04, 0.28],
        handL: [0.1, 1.0, 0.27],
        elbowL: [0.8, -0.8, -0.4],
        elbowR: [-0.8, -0.8, -0.4],
        wristL: { roll: 20 },
        gripL: 0.45,
        gripR: 0.5,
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
        gripL: 0.7,
        gripR: 0.7,
        prop: [0, 1.02, 0.25],
        propTurn: { pitch: 12, roll: -14 },
        propScale: 1,
      }),
  },
  pokazuje_w_lewo: pointing(1, BEHIND),
  pokazuje_w_prawo: pointing(-1, BEHIND),
  pokazuje_przed_siebie_w_lewo: pointing(1, AHEAD),
  pokazuje_przed_siebie_w_prawo: pointing(-1, AHEAD),

  /** Po plik wyciąga się pusta dłoń, a lewa czeka przy piersi, żeby go podtrzymać. */
  siega_po_kartki: {
    loop: 5,
    pose: (phase) => pose({ ...HOLDING_SHEETS, ...passing(phase), handL: [0.15, 1.0, 0.2], elbowL: [0.9, -0.5, -0.5], gripR: 0.15 }),
  },
  /** W prawej dłoni jest plik dla sąsiada, a w lewej została jedna kartka. */
  podaje_kartki: {
    loop: 5,
    pose: (phase) =>
      pose({
        ...HOLDING_SHEETS,
        ...passing(phase),
        elbowR: [-0.1, -1, -0.2],
        wristR: { yaw: -40 },
        handL: [0.11, 1.06, 0.24],
        gripL: 0.7,
        prop: [0.05, 1.1, 0.31],
        propTurn: { pitch: -24, yaw: 14 },
      }),
  },
  trzyma_kartki: {
    loop: 9,
    pose: (phase) => pose({ ...idle(phase, 0), headTurn: { pitch: 13 + 6 * settle(sway(phase, 2)), yaw: 9 * settle(sway(phase)) }, ...HOLDING_SHEETS }),
  },
  /** Jedna kartka trzymana oburącz na wysokości piersi. Wzrok idzie po wierszach. */
  czyta_kartke: {
    loop: 7,
    pose: (phase) =>
      pose({
        ...idle(phase, 0),
        headTurn: { pitch: 21 + 2 * sway(phase), yaw: 4 * settle(sway(phase, 3), 1.4) },
        handR: [-0.09, 1.17 + 0.006 * sway(phase, 2), 0.29],
        handL: [0.09, 1.17 + 0.006 * sway(phase, 2), 0.29],
        elbowL: [0.7, -1, -0.3],
        elbowR: [-0.7, -1, -0.3],
        gripL: 0.55,
        gripR: 0.55,
        prop: [0, 1.24 + 0.006 * sway(phase, 2), 0.32],
        propTurn: { pitch: -52 },
        propScale: 1,
      }),
  },
} as const satisfies Record<string, Move>;
