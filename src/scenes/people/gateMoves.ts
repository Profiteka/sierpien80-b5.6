import { idle, mix, mixPoint, type Move, pose, smooth, STANCE_WIDE, sway } from './moves.ts';

/** Ruchy ludzi pod bramą w scenie 2. Klucze są wartościami pól „ruch” w `content/scena2.json`. */
export const AT_THE_GATE = {
  /** Obie dłonie na prętach kraty. */
  trzyma_krate: {
    loop: 9,
    pose: (phase) =>
      pose({
        ...idle(phase, 20),
        chestTurn: { pitch: 7 + sway(phase, 2), yaw: 3 * sway(phase) },
        handL: [0.21, 1.28, 0.4],
        handR: [-0.21, 1.2, 0.4],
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
        handR: [-0.24, 1.52, 0.38],
        elbowR: [-1, -0.6, 0],
        handL: [0.19, 1.02, 0.03],
        elbowL: [1, -0.1, -0.5],
      }),
  },
  macha: {
    loop: 1.1,
    pose: (phase) =>
      pose({
        ...STANCE_WIDE,
        chestTurn: { roll: 4, yaw: -4 },
        headTurn: { pitch: -4 },
        handR: [-0.34 - 0.17 * sway(phase), 1.86, 0.18],
        elbowR: [-1, -0.3, 0.1],
      }),
  },
  /** Wyciąga ręce między prętami po paczkę. */
  siega: {
    loop: 5,
    pose: (phase) =>
      pose({
        hips: [0, -0.02, 0.05],
        chestTurn: { pitch: 15 + sway(phase) },
        headTurn: { pitch: -8, yaw: 3 * sway(phase) },
        handR: [-0.07, 1.16 + 0.01 * sway(phase, 2), 0.58],
        handL: [0.09, 1.06, 0.5],
        elbowL: [0.7, -1, -0.2],
        elbowR: [-0.7, -1, -0.2],
        footL: [0.1, 0.08, 0.16],
      }),
  },
  trzyma_paczke: {
    loop: 8,
    pose: (phase) =>
      pose({
        ...idle(phase, 0),
        headTurn: { pitch: 2 + 3 * sway(phase, 2), yaw: 4 * sway(phase) },
        handR: [-0.13, 1.05, 0.27],
        handL: [0.13, 0.98, 0.27],
        elbowL: [0.8, -0.8, -0.4],
        elbowR: [-0.8, -0.8, -0.4],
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
  /** Odpowiada graczowi i ręką wskazuje bramę za sobą. */
  wskazuje_brame: {
    loop: 4.6,
    pose: (phase) => {
      const raised = smooth(0.02, 0.16, phase) * (1 - smooth(0.72, 0.95, phase));
      return pose({
        ...idle(phase, 0),
        headTurn: { pitch: 2 * sway(phase, 4), yaw: -8 * raised },
        chestTurn: { yaw: -16 * raised, pitch: 2 },
        handR: mixPoint([-0.24, 0.9, 0.12], [-0.6, 1.36 + 0.03 * sway(phase, 4), -0.1], raised),
        elbowR: [-0.8, -0.8, -0.2],
        handL: [0.21, mix(0.86, 1, 0.5 + 0.5 * sway(phase, 2)), 0.17],
      });
    },
  },
  /** Drepcze w miejscu, gdy się obraca. */
  drepcze: {
    loop: 0.9,
    pose: (phase) =>
      pose({
        hips: [0.015 * sway(phase), -0.015, 0],
        footL: [0.1, 0.08 + 0.06 * Math.max(0, sway(phase)), 0.02],
        footR: [-0.1, 0.08 + 0.06 * Math.max(0, -sway(phase)), 0],
      }),
  },
} as const satisfies Record<string, Move>;
