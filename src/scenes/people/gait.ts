import { hermite, mix, through } from '../../curves.ts';
import type { Point3 } from '../solidBuilder.ts';
import { ANKLE_M, FOREARM_M, JOINTS, LEG_M, STANDING, type Stance, UPPER_ARM_M } from './skeleton.ts';

/** Czym różni się chód jednego człowieka od drugiego. */
export interface Gait {
  /** Droga dwóch kroków w metrach. Dłuższy krok sam mocniej unosi i opuszcza biodra. */
  strideM: number;
  /** Wymach rąk: 1 to zwykły spacer. */
  arms: number;
  /** Pochylenie tułowia do przodu. */
  leanDeg: number;
  /** Kołysanie bioder i barków: 1 to przeciętne. */
  sway: number;
}

export const STROLL: Gait = { strideM: 1.42, arms: 1, leanDeg: 3, sway: 1 };

/** Stopa w cyklu kroku. Zero to chwila, w której pięta dotyka ziemi. */
const TOE_OFF = 0.6;
/** Obrót stopy: palce w górę przy lądowaniu, potem cała podeszwa na ziemi, a na końcu odbicie z palców. */
const FOOT_PITCH_DEG = [
  [0, -20], [0.07, -2], [0.12, 0], [0.32, 0], [0.42, 6], [0.5, 19], [TOE_OFF, 50], [0.67, 62], [0.8, 20], [0.9, -12], [1, -20],
] as const;
/** Wysokość kostki w powietrzu: część czasu przelotu i metry ponad `ANKLE_M`. */
const LIFT_M = [[0, 0.105], [0.22, 0.128], [0.6, 0.055], [0.85, 0.022], [1, 0.016]] as const;
/** Od kostki do pięty, do nasady palców i do czubka buta. Tędy przetacza się po ziemi stopa, która podpiera. */
const HEEL_M = -0.06;
const BALL_M = 0.12;
const TIP_M = 0.175;
/** Kostka mija biodro w tej części cyklu. */
const UNDER_HIP = 0.25;
const FOOT_APART_M = 0.072;

const cos = (phase: number) => Math.cos(phase * 2 * Math.PI);

/**
 * Krok: `phase` od 0 do 1 to dwa kroki, od dotknięcia ziemi lewą piętą. Stopa, która stoi, cofa się względem
 * ciała dokładnie tak szybko, jak człowiek idzie, więc nie ślizga się po ziemi. `carry` opisuje, czym różni się
 * góra ciała kogoś, kto coś niesie albo rozmawia.
 */
export function walk(phase: number, gait: Gait = STROLL, carry: Partial<Stance> = {}): Stance {
  const { strideM, arms, leanDeg, sway } = gait;
  const left = foot(phase, strideM);
  const right = foot(phase + 0.5, strideM);
  // Biodra są najniżej, gdy obie stopy stoją na ziemi, a najwyżej nad stopą, która podpiera.
  const reachM = UNDER_HIP * strideM + HEEL_M + 0.029;
  const lowM = Math.sqrt((LEG_M - 0.004) ** 2 - reachM ** 2) + 0.096 - JOINTS.thighL[1];
  const highM = -0.006;
  const twist = cos(phase - 0.02);
  const lean = Math.sin((phase - 0.05) * 2 * Math.PI);
  const nod = cos(2 * phase - 0.1);
  return {
    ...STANDING,
    hips: [0.02 * sway * lean, (lowM + highM) / 2 - ((highM - lowM) / 2) * cos(2 * (phase - 0.03)), 0.01],
    hipsTurn: { yaw: -5 * sway * twist, roll: -2.6 * sway * lean, pitch: 1 },
    chestTurn: { yaw: 11 * sway * twist, roll: 3.4 * sway * lean, pitch: leanDeg - 1 + 0.9 * nod },
    headTurn: { yaw: -6 * sway * twist, roll: -0.8 * sway * lean, pitch: -leanDeg + 1 - 0.9 * nod },
    ...swingArm(1, phase, arms),
    ...swingArm(-1, phase + 0.5, arms),
    footL: [FOOT_APART_M, left.y, left.z],
    footR: [-FOOT_APART_M, right.y, right.z],
    footTurnL: { yaw: 6, pitch: left.pitch },
    footTurnR: { yaw: -6, pitch: right.pitch },
    kneeL: [0.1, 0, 1],
    kneeR: [-0.1, 0, 1],
    ...carry,
  };
}

/** Przy krótkim kroku stopa mniej się przetacza i niżej unosi. Jedynka to krok ze spaceru. */
function rollOf(strideM: number): number {
  return Math.min(1.08, 0.4 + (0.6 * strideM) / STROLL.strideM);
}

/** Kostka jednej nogi względem bioder i obrót stopy. */
function foot(phase: number, strideM: number): { y: number; z: number; pitch: number } {
  const step = phase % 1;
  if (step <= TOE_OFF) {
    return planted(step, strideM);
  }
  const flown = (step - TOE_OFF) / (1 - TOE_OFF);
  const [start, end] = [planted(TOE_OFF, strideM), planted(0, strideM)];
  const roll = rollOf(strideM);
  const liftM = (at: number) => through(LIFT_M, at) * roll;
  // Kostka odrywa się i ląduje tam i z taką prędkością, jaką miała i będzie miała na ziemi.
  const landing = -strideM * (1 - TOE_OFF);
  return {
    y: liftM(flown) + mix(start.y - liftM(0), end.y - liftM(1), flown),
    z: hermite(flown, start.z, 0.4 * landing, end.z, landing),
    pitch: through(FOOT_PITCH_DEG, step) * roll,
  };
}

/** Kostka, gdy stopa dotyka ziemi: toczy się po pięcie, stoi płasko, a potem unosi się na palcach. */
function planted(step: number, strideM: number): { y: number; z: number; pitch: number } {
  const pitch = through(FOOT_PITCH_DEG, step) * rollOf(strideM);
  const pivotM = pitch < 0 ? HEEL_M : BALL_M + (TIP_M - BALL_M) * Math.min(1, pitch / 45);
  const [sin, cosine] = [Math.sin((pitch * Math.PI) / 180), Math.cos((pitch * Math.PI) / 180)];
  return {
    y: ANKLE_M * cosine + pivotM * sin,
    z: (UNDER_HIP - step) * strideM + pivotM + ANKLE_M * sin - pivotM * cosine,
    pitch,
  };
}

/** Ręka idzie w parze z przeciwną nogą. Przedramię zgina się trochę później niż ramię, jak przy luźnym wymachu. */
function swingArm(side: 1 | -1, phase: number, strength: number): Partial<Stance> {
  const swing = (3 - 22 * cos(phase - 0.02)) * strength;
  const elbow = 13 + 11 * strength * (1 - cos(phase - 0.09));
  const { hand, elbow: hint } = hangingArm(side, swing, elbow, 7, 6 * strength * (1 - cos(phase - 0.05)));
  return side > 0 ? { handL: hand, elbowL: hint } : { handR: hand, elbowR: hint };
}

/**
 * Dłoń i kierunek łokcia dla ręki opisanej kątami: wychylenie do przodu, zgięcie w łokciu, odstawienie w bok
 * i skręcenie przedramienia do środka.
 */
function hangingArm(side: 1 | -1, swingDeg: number, elbowDeg: number, asideDeg: number, inwardsDeg = 0): { hand: Point3; elbow: Point3 } {
  const [x, y, z] = JOINTS.upperArmL;
  const upper = direction(side, swingDeg, asideDeg);
  const fore = direction(side, swingDeg + elbowDeg, asideDeg - inwardsDeg);
  return {
    hand: [side * x + upper[0] * UPPER_ARM_M + fore[0] * FOREARM_M, y + upper[1] * UPPER_ARM_M + fore[1] * FOREARM_M, z + upper[2] * UPPER_ARM_M + fore[2] * FOREARM_M],
    elbow: [side * 0.3, -Math.sin((swingDeg * Math.PI) / 180), -1],
  };
}

function direction(side: 1 | -1, aheadDeg: number, asideDeg: number): Point3 {
  const [ahead, aside] = [(aheadDeg * Math.PI) / 180, (asideDeg * Math.PI) / 180];
  return [side * Math.sin(aside), -Math.cos(ahead) * Math.cos(aside), Math.sin(ahead) * Math.cos(aside)];
}
