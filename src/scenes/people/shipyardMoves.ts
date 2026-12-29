import { mix, mixPoint, smooth } from '../../curves.ts';
import type { Point3 } from '../solidBuilder.ts';
import { idle, type Move, pose, STANCE_WIDE, sway } from './moves.ts';
import { type Gait, STROLL } from './gait.ts';
import { ANKLE_M, type Stance } from './skeleton.ts';
import { walking } from './walks.ts';

/** Dłonie trzymają się narzędzia, a ono pracuje w swoim miejscu, choć tułów się pochyla. */
const WITH_TOOL = { handsWith: 'ground', gripL: 0.85, gripR: 0.85, propScale: 1 } as const satisfies Partial<Stance>;

/** Klęk na prawym kolanie. */
const KNEELING = {
  hips: [0, -0.46, -0.02],
  footL: [0.14, ANKLE_M, 0.3],
  footR: [-0.12, ANKLE_M + 0.03, -0.4],
  footTurnR: { pitch: 105 },
  kneeR: [-0.1, -1, 1],
} as const satisfies Partial<Stance>;

/** Miejsce na trzonku w podanej odległości od jego końca. Trzonek biegnie wzdłuż osi Y przedmiotu. */
function along(end: Point3, pitchDeg: number, distanceM: number): Point3 {
  const pitch = (pitchDeg * Math.PI) / 180;
  return [end[0], end[1] + distanceM * Math.cos(pitch), end[2] + distanceM * Math.sin(pitch)];
}

/** Gdzie jest koniec elektrody względem spawacza: wysokość i odległość przed nim. */
export const WELDING_TIP_M = { height: 0.64, ahead: 0.85 } as const;

/** Zamach narzędziem: wolno w górę, chwila zawieszenia, szybko w dół. Zwraca wysokość od 0 do 1. */
function swing(phase: number, strikeAt: number): number {
  return smooth(0.04, strikeAt - 0.16, phase) * (1 - smooth(strikeAt - 0.12, strikeAt, phase) ** 1.6);
}

const BEAM_AT: Point3 = [-0.17, 1.5, 0];
const SLEDGE = { top: [0.02, 1.6, 0.14], struck: [0, 0.93, 0.44], topDeg: -42, struckDeg: 116 } as const;
const HAMMER = { top: [-0.25, 1.36, 0.2], struck: [-0.13, 0.94, 0.42], topDeg: -8, struckDeg: 104 } as const;
const TAPPING = { top: [-0.2, 0.86, 0.3], struck: [-0.07, 0.6, 0.44], topDeg: 20, struckDeg: 105 } as const;

/** Ruchy przy pracy w stoczni. Klucze są wartościami pola „zajecia” w `content/scena1.json`. */
export const SHIPYARD_WORK = {
  /** Ciężki młot trzymany oburącz. */
  mlot_duzy: {
    loop: 1.95,
    series: { play: 5, length: 8 },
    strikeAt: 0.66,
    pose: (phase) => {
      const lift = swing(phase, 0.66);
      const end = mixPoint(SLEDGE.struck, SLEDGE.top, lift);
      const pitch = mix(SLEDGE.struckDeg, SLEDGE.topDeg, lift);
      return pose({
        ...STANCE_WIDE,
        hips: [0, mix(-0.1, -0.02, lift), mix(-0.07, -0.02, lift)],
        chestTurn: { pitch: mix(36, -9, lift), yaw: mix(-4, 8, lift) },
        headTurn: { pitch: mix(-8, 14, lift) },
        handL: end,
        handR: along(end, pitch, mix(0.16, 0.42, lift)),
        elbowL: [0.9, -0.5, 0.1],
        elbowR: [-0.9, -0.5, 0.1],
        prop: end,
        propTurn: { pitch },
        ...WITH_TOOL,
      });
    },
  },
  /** Młotek w prawej dłoni, lewa przytrzymuje blachę. */
  mlot: {
    loop: 1.15,
    series: { play: 6, length: 10 },
    strikeAt: 0.62,
    pose: (phase) => {
      const lift = swing(phase, 0.62);
      const end = mixPoint(HAMMER.struck, HAMMER.top, lift);
      return pose({
        ...STANCE_WIDE,
        hips: [0, -0.07, -0.12],
        chestTurn: { pitch: mix(42, 30, lift), yaw: mix(8, -6, lift) },
        headTurn: { pitch: 4 },
        handL: [0.2, 0.8, 0.5],
        elbowL: [0.9, 0.2, -0.4],
        handR: end,
        elbowR: [-0.9, 0.1, -0.6],
        prop: end,
        propTurn: { pitch: mix(HAMMER.struckDeg, HAMMER.topDeg, lift) },
        ...WITH_TOOL,
      });
    },
  },
  /** Drobne uderzenia w przecinak, na klęczkach. */
  przecinak: {
    loop: 0.62,
    series: { play: 5, length: 12 },
    strikeAt: 0.6,
    pose: (phase) => {
      const lift = swing(phase, 0.6);
      const end = mixPoint(TAPPING.struck, TAPPING.top, lift);
      return pose({
        ...KNEELING,
        chestTurn: { pitch: mix(34, 28, lift), yaw: mix(6, -4, lift) },
        headTurn: { pitch: 10 },
        handL: [0.09, 0.36, 0.5],
        elbowL: [0.9, 0, -0.4],
        handR: end,
        elbowR: [-0.9, 0, -0.5],
        prop: end,
        propTurn: { pitch: mix(TAPPING.struckDeg, TAPPING.topDeg, lift) },
        ...WITH_TOOL,
      });
    },
  },
  /** W kucki, z uchwytem spawalniczym. */
  spawanie: {
    loop: 7,
    pose: (phase) => {
      const seam = 0.14 * sway(phase);
      return pose({
        hips: [0.3 * seam, -0.52, -0.16],
        chestTurn: { pitch: 34 + 2 * sway(phase, 2), yaw: 20 * seam },
        headTurn: { pitch: 8 },
        footL: [0.17, ANKLE_M, 0.1],
        footR: [-0.17, ANKLE_M + 0.03, -0.08],
        kneeL: [0.5, 0, 1],
        kneeR: [-0.5, 0, 1],
        handR: [-0.06 + seam, 0.8, 0.46],
        handL: [0.1 + seam, 0.84, 0.38],
        elbowL: [1, -0.6, -0.2],
        elbowR: [-1, -0.6, -0.2],
        prop: [-0.06 + seam, 0.8, 0.46],
        propTurn: { pitch: 112 },
        ...WITH_TOOL,
      });
    },
  },
  /** Szlifierka przesuwana po blasze tam i z powrotem. */
  szlifowanie: {
    loop: 2.6,
    pose: (phase) => {
      const x = 0.17 * sway(phase);
      return pose({
        ...STANCE_WIDE,
        hips: [0.3 * x, -0.09, -0.14],
        chestTurn: { pitch: 44, yaw: 60 * x },
        headTurn: { pitch: 6 },
        handR: [x - 0.12, 0.84, 0.44],
        handL: [x + 0.1, 0.86, 0.56],
        elbowL: [1, 0.2, -0.2],
        elbowR: [-1, 0.2, -0.4],
        prop: [x, 0.8, 0.52],
        propTurn: { yaw: 25 },
        ...WITH_TOOL,
      });
    },
  },
  zamiatanie: {
    loop: 1.9,
    pose: (phase) => {
      const x = 0.2 * sway(phase);
      const end: Point3 = [-0.04 + 0.2 * x, 1.24, 0.2];
      const pitch = 152 - 6 * sway(phase, 1, 0.25);
      return pose({
        ...STANCE_WIDE,
        hips: [0.2 * x, -0.03, -0.03],
        chestTurn: { pitch: 16, yaw: 55 * x },
        headTurn: { pitch: 14 },
        handR: along(end, pitch, 0.08),
        handL: along(end, pitch, 0.48),
        elbowL: [1, -0.2, -0.1],
        elbowR: [-1, -0.1, -0.2],
        prop: end,
        propTurn: { pitch, yaw: 40 * x },
        ...WITH_TOOL,
      });
    },
  },
  /** Brygadzista z rozłożonym planem. */
  plan: {
    loop: 9,
    pose: (phase) =>
      pose({
        ...idle(phase, 0),
        headTurn: { pitch: 22 + 4 * sway(phase, 2), yaw: 12 * sway(phase) },
        handL: [0.27, 1.12, 0.36],
        handR: [-0.27, 1.12, 0.36],
        elbowL: [0.8, -1, -0.3],
        elbowR: [-0.8, -1, -0.3],
        prop: [0, 1.12, 0.38],
        propTurn: { pitch: 52 },
        ...WITH_TOOL,
      }),
  },
  /** Pokazuje coś wyciągniętą ręką. */
  pokazywanie: {
    loop: 8,
    pose: (phase) => {
      const raised = smooth(-0.3, 0.5, sway(phase));
      return pose({
        ...idle(phase, 12),
        chestTurn: { yaw: -14 * raised, pitch: 2 },
        handR: mixPoint([-0.24, 0.95, 0.14], [-0.34, 1.52 + 0.05 * sway(phase, 4), 0.5], raised),
        elbowR: [-0.8, -0.7, -0.3],
        handL: [0.19, 1.02, 0.03],
        elbowL: [1, -0.1, -0.5],
      });
    },
  },
} as const satisfies Record<string, Move>;

/** Rzeczy, które zostały na ziemi: długie leżą, a skrzynka stoi. */
export const PUT_DOWN = {
  odlozone: { loop: 1, pose: () => pose({ handsWith: 'ground', prop: [-0.15, 0.06, 0.32], propTurn: { pitch: 90, yaw: 24 }, propScale: 1 }) },
  postawione: { loop: 1, pose: () => pose({ handsWith: 'ground', prop: [0, 0.05, 0.5], propScale: 1 }) },
} as const satisfies Record<string, Move>;

/** Pod ciężarem krok jest krótszy. */
const LADEN: Gait = { ...STROLL, strideM: 1.32 };

/** Chodzenie z ładunkiem. Klucze są wartościami pola „niesie” w `content/scena1.json`. */
export const CARRYING = {
  belka: walking(LADEN, {
    chestTurn: { pitch: 2, roll: 5 },
    handR: [-0.19, 1.55, 0.26],
    elbowR: [-0.6, -1, 0.4],
    prop: BEAM_AT,
    propTurn: { pitch: 90 },
    propScale: 1,
  }),
  skrzynka: walking(LADEN, {
    chestTurn: { pitch: -5 },
    handL: [0.22, 0.98, 0.32],
    handR: [-0.22, 0.98, 0.32],
    elbowL: [0.6, -1, -0.6],
    elbowR: [-0.6, -1, -0.6],
    prop: [0, 0.94, 0.4],
    propScale: 1,
  }),
  wozek: walking(LADEN, {
    chestTurn: { pitch: 15 },
    headTurn: { pitch: -10 },
    handL: [0.24, 0.94, 0.46],
    handR: [-0.24, 0.94, 0.46],
    elbowL: [0.6, -1, -0.6],
    elbowR: [-0.6, -1, -0.6],
    ...WITH_TOOL,
  }),
} as const satisfies Record<string, Move>;

/** Sygnalista pokazuje ruch, o który prosi polecenie. Strony są stronami gracza, który patrzy na niego z przodu. */
export const SIGNALS = {
  sygnal_w_lewo: { loop: 1.35, pose: (phase) => pointAside(-1, phase) },
  sygnal_w_prawo: { loop: 1.35, pose: (phase) => pointAside(1, phase) },
  sygnal_w_dol: {
    loop: 1.35,
    pose: (phase) => {
      const y = 0.99 + 0.13 * sway(phase);
      return pose({ handL: [0.56, y, 0.12], handR: [-0.56, y, 0.12], elbowL: [0, 0.4, -1], elbowR: [0, 0.4, -1], ...STANCE_WIDE });
    },
  },
} as const satisfies Record<string, Move>;

/** Wyprostowana ręka w bok, unosi się i opada. Sygnalista stoi przodem do gracza, więc jego lewa strona to prawa gracza. */
function pointAside(playerSide: -1 | 1, phase: number): Stance {
  const hand: Point3 = [playerSide * 0.77, 1.4 + 0.15 * sway(phase), 0.06];
  const stance = { ...STANCE_WIDE, chestTurn: { roll: 3 * playerSide }, headTurn: { yaw: 32 * playerSide } };
  return pose(playerSide > 0 ? { ...stance, handL: hand, elbowL: [0, -1, -0.4] } : { ...stance, handR: hand, elbowR: [0, -1, -0.4] });
}
