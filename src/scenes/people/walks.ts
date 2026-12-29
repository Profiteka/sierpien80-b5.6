import { mix, smooth } from '../../curves.ts';
import { type Gait, STROLL, walk } from './gait.ts';
import { type Move, settle, sway } from './moves.ts';
import type { Stance } from './skeleton.ts';
import { withRightArm } from './stanceMix.ts';

/** Tyle kroków lewą nogą trwa pętla ruchu, w którym idący także rozmawia albo się rozgląda. */
const STRIDES = 3;
const BRISK: Gait = { strideM: 1.54, arms: 1.25, leanDeg: 3.5, sway: 1.1 };
const HEAVY: Gait = { strideM: 1.31, arms: 0.7, leanDeg: 6, sway: 1.5 };
const LOOSE: Gait = { strideM: 1.38, arms: 0, leanDeg: 2, sway: 1.2 };
/** Dłoń, którą idący coś opowiada. */
const TELLING = { elbowR: [-0.7, -0.6, -0.5], gripR: 0.15 } as const satisfies Partial<Stance>;

/** Chód: pętla ruchu to dwa kroki, a jej długość podajemy w metrach. `carry` opisuje ręce i tułów kogoś, kto coś niesie. */
export function walking(gait: Gait, carry: Partial<Stance> = {}): Move {
  return { loop: gait.strideM, pose: (phase) => walk(phase, gait, carry) };
}

/** Kilka kroków, w których głowa i ręce robią coś jeszcze. `add` dostaje część całej pętli. */
function walkingAnd(gait: Gait, add: (stance: Stance, phase: number) => Stance): Move {
  return { loop: STRIDES * gait.strideM, pose: (phase) => add(walk((phase * STRIDES) % 1, gait), phase) };
}

/** Głowa i trochę też barki obrócone w bok ponad to, co robią przy chodzie. */
function looking(stance: Stance, yawDeg: number, pitchDeg = 0): Stance {
  const { headTurn, chestTurn } = stance;
  return {
    ...stance,
    headTurn: { ...headTurn, yaw: (headTurn.yaw ?? 0) + 0.8 * yawDeg, pitch: (headTurn.pitch ?? 0) + pitchDeg },
    chestTurn: { ...chestTurn, yaw: (chestTurn.yaw ?? 0) + 0.2 * yawDeg },
  };
}

/** Odmiany chodu. Dzięki nim w pochodzie nie wszyscy idą tym samym krokiem. */
export const WALKS = {
  idzie: walking(STROLL),
  idzie_sprezyscie: walking(BRISK),
  idzie_ciezko: walking(HEAVY),
  idzie_rece_w_kieszeniach: walking(LOOSE, {
    handL: [0.2, 0.92, 0.05], handR: [-0.2, 0.92, 0.05], elbowL: [0.8, 0, -1], elbowR: [-0.8, 0, -1], gripL: 0.6, gripR: 0.6,
  }),
  /** Opowiada coś idącemu po lewej: patrzy na niego i podkreśla słowa ręką, a potem znów patrzy przed siebie. */
  idzie_i_mowi: walkingAnd(STROLL, (stance, phase) => {
    const share = smooth(0.02, 0.16, phase) * (1 - smooth(0.62, 0.8, phase));
    const beat = 0.5 + 0.5 * settle(sway(phase, 4), 1.3);
    const telling: Stance = { ...stance, ...TELLING, handR: [mix(-0.16, -0.24, beat), mix(1.06, 1.2, beat), mix(0.3, 0.37, beat)] };
    return looking(withRightArm(stance, telling, share), 48 * share, 2 * sway(phase, 4) * share);
  }),
  /** Słucha idącego po prawej i przytakuje. */
  idzie_i_slucha: walkingAnd({ ...STROLL, arms: 0.8 }, (stance, phase) => {
    const share = smooth(0.06, 0.24, phase) * (1 - smooth(0.7, 0.9, phase));
    return looking(stance, -42 * share, share * (2 + 5 * sway(phase, 5)));
  }),
  idzie_i_rozglada_sie: walkingAnd({ ...STROLL, arms: 0.9 }, (stance, phase) => {
    const left = smooth(0.05, 0.17, phase) * (1 - smooth(0.36, 0.48, phase));
    const right = smooth(0.52, 0.64, phase) * (1 - smooth(0.82, 0.94, phase));
    return looking(stance, 55 * left - 46 * right, -7 * left - 3 * right);
  }),
} as const satisfies Record<string, Move>;

/** Kroki tych, którzy idą sami. Zwykły powtarza się, bo tak chodzi najwięcej osób. */
export const EVERYDAY_STEPS: readonly (keyof typeof WALKS)[] = [
  'idzie', 'idzie', 'idzie', 'idzie_sprezyscie', 'idzie_sprezyscie', 'idzie_ciezko', 'idzie_rece_w_kieszeniach', 'idzie_i_rozglada_sie',
];
