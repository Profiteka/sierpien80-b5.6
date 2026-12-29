import { Euler, Matrix4, Vector3 } from 'three';
import { radians } from '../../angles.ts';
import type { Point3 } from '../solidBuilder.ts';

/**
 * Szkielet postaci, wspólny dla obu scen. Postać ma 1,75 m, stoi na ziemi i patrzy w stronę +Z,
 * więc jej lewa strona to +X. Numer kości to jej miejsce na liście i odczytuje go program cieniujący.
 */
export const BONES = [
  'pelvis', 'chest', 'head',
  'upperArmL', 'forearmL', 'handL', 'fingersL', 'fingertipsL',
  'upperArmR', 'forearmR', 'handR', 'fingersR', 'fingertipsR',
  'thighL', 'shinL', 'footL',
  'thighR', 'shinR', 'footR',
  'prop',
] as const;
export type Bone = (typeof BONES)[number];

/** Stawy, wokół których obracają się kości, gdy postać stoi prosto z opuszczonymi rękami. */
export const JOINTS: Readonly<Record<Bone, Point3>> = {
  pelvis: [0, 0.95, 0],
  chest: [0, 1.07, 0],
  head: [0, 1.5, 0],
  upperArmL: [0.185, 1.41, 0],
  forearmL: [0.185, 1.13, 0],
  handL: [0.185, 0.87, 0],
  fingersL: [0.181, 0.796, 0.008],
  fingertipsL: [0.176, 0.764, 0.008],
  upperArmR: [-0.185, 1.41, 0],
  forearmR: [-0.185, 1.13, 0],
  handR: [-0.185, 0.87, 0],
  fingersR: [-0.181, 0.796, 0.008],
  fingertipsR: [-0.176, 0.764, 0.008],
  thighL: [0.095, 0.92, 0],
  shinL: [0.095, 0.5, 0],
  footL: [0.095, 0.08, 0],
  thighR: [-0.095, 0.92, 0],
  shinR: [-0.095, 0.5, 0],
  footR: [-0.095, 0.08, 0],
  prop: [0, 0, 0],
};

export const ANKLE_M = 0.08;
export const UPPER_ARM_M = 0.28;
/** Od łokcia do środka dłoni, czyli do miejsca, którym się chwyta. */
export const FOREARM_M = 0.33;
export const LEG_M = 0.84;
/** Zgięcie palców w pięść: w nasadzie i w połowie długości. */
const FIST_DEG = [72, 88] as const;

/** Obrót w stopniach: pochylenie do przodu, zwrot w lewo i przechył w lewo postaci. */
export interface Turn {
  pitch?: number;
  yaw?: number;
  roll?: number;
}

/** Poza opisana tak, jak widzi ją człowiek: gdzie są dłonie i stopy, a nie jakie kąty mają stawy. */
export interface Stance {
  /** Przesunięcie miednicy względem stania prosto. */
  hips: Point3;
  hipsTurn: Turn;
  chestTurn: Turn;
  headTurn: Turn;
  /**
   * Do czego odnoszą się dłonie, łokcie i trzymana rzecz. „chest”: idą za tułowiem, a liczby podaje się tak,
   * jakby stał prosto. „ground”: zostają w miejscu, na przykład na pręcie bramy, choć tułów się porusza.
   */
  handsWith: 'chest' | 'ground';
  /** Środki dłoni. */
  handL: Point3;
  handR: Point3;
  /** Kierunki, w które wystają łokcie i kolana. */
  elbowL: Point3;
  elbowR: Point3;
  /** Zgięcie dłoni w nadgarstku względem przedramienia. */
  wristL: Turn;
  wristR: Turn;
  /** Palce: 0 to dłoń otwarta, 1 to pięść. */
  gripL: number;
  gripR: number;
  kneeL: Point3;
  kneeR: Point3;
  /** Kostki. Wysokość ponad `ANKLE_M` to uniesiona stopa. */
  footL: Point3;
  footR: Point3;
  /** Obrót stopy względem ziemi. Pochylenie do przodu unosi piętę. */
  footTurnL: Turn;
  footTurnR: Turn;
  /** Trzymany prop: miejsce, zwrot i skala. Skala zero go chowa. */
  prop: Point3;
  propTurn: Turn;
  propScale: number;
}

/** Swobodne stanie. Pozostałe pozy opisują tylko to, czym się od niego różnią. */
export const STANDING: Stance = {
  hips: [0, 0, 0],
  hipsTurn: {},
  chestTurn: {},
  headTurn: {},
  handsWith: 'chest',
  handL: [0.235, 0.818, 0.07],
  handR: [-0.235, 0.818, 0.07],
  elbowL: [0.35, 0, -1],
  elbowR: [-0.35, 0, -1],
  wristL: {},
  wristR: {},
  gripL: 0.28,
  gripR: 0.28,
  kneeL: [0.16, 0, 1],
  kneeR: [-0.16, 0, 1],
  footL: [0.11, ANKLE_M, 0.02],
  footR: [-0.11, ANKLE_M, -0.02],
  footTurnL: { yaw: 9 },
  footTurnR: { yaw: -9 },
  prop: [0, 0, 0],
  propTurn: {},
  propScale: 0,
};

/** Liczb na jedną kość: trzy wiersze macierzy po cztery wartości. */
const FLOATS_PER_BONE = 12;
export const FLOATS_PER_POSE = BONES.length * FLOATS_PER_BONE;

/** Macierze i wektory do obliczeń. Pozy aktorów liczymy w każdej klatce, więc nic nie powstaje na nowo. */
const matrices = Object.fromEntries(BONES.map((bone) => [bone, new Matrix4()])) as Record<Bone, Matrix4>;
const scratch = {
  hands: new Matrix4(), turn: new Matrix4(), euler: new Euler(), scale: new Vector3(),
  start: new Vector3(), target: new Vector3(), hint: new Vector3(), along: new Vector3(), aside: new Vector3(),
  bend: new Vector3(), end: new Vector3(), up: new Vector3(), ahead: new Vector3(), across: new Vector3(),
};

/** Zamienia pozę na macierze kości i zapisuje je wierszami, tak jak czyta je program cieniujący. */
export function writePose(stance: Stance, target: Float32Array, offset = 0): void {
  const { pelvis, chest, head, prop } = matrices;
  const { hands, target: goal, hint } = scratch;
  chestFrame(stance, hands);
  if (stance.handsWith === 'ground') {
    hands.identity();
  }
  attach(head, chest, 'chest', 'head', stance.headTurn);
  bendLimb(chest, 'chest', 'upperArmL', 'forearmL', goal.set(...stance.handL).applyMatrix4(hands), hint.set(...stance.elbowL).transformDirection(hands), -1);
  addHand(['forearmL', 'handL', 'fingersL', 'fingertipsL'], stance.wristL, stance.gripL, 1);
  bendLimb(chest, 'chest', 'upperArmR', 'forearmR', goal.set(...stance.handR).applyMatrix4(hands), hint.set(...stance.elbowR).transformDirection(hands), -1);
  addHand(['forearmR', 'handR', 'fingersR', 'fingertipsR'], stance.wristR, stance.gripR, -1);
  bendLimb(pelvis, 'pelvis', 'thighL', 'shinL', goal.set(...stance.footL), hint.set(...stance.kneeL), 1);
  setRotation(matrices.footL, stance.footTurnL).setPosition(scratch.end);
  bendLimb(pelvis, 'pelvis', 'thighR', 'shinR', goal.set(...stance.footR), hint.set(...stance.kneeR), 1);
  setRotation(matrices.footR, stance.footTurnR).setPosition(scratch.end);
  setRotation(scratch.turn, stance.propTurn).scale(scratch.scale.setScalar(stance.propScale)).setPosition(...stance.prop);
  prop.multiplyMatrices(hands, scratch.turn);
  BONES.forEach((bone) => writeBone(bone, matrices[bone], target, offset));
}

/** Zapisuje samą trzymaną rzecz, na przykład plik kartek, który jest osobną postacią bez ciała. */
export function writeProp(place: Matrix4, target: Float32Array): void {
  writeBone('prop', place, target, 0);
}

/** Bryła jest ustawiona względem ziemi, a kość obraca ją wokół swojego stawu. */
function writeBone(bone: Bone, { elements }: Matrix4, target: Float32Array, offset: number): void {
  const [x, y, z] = JOINTS[bone];
  for (let row = 0; row < 3; row++) {
    const at = offset + BONES.indexOf(bone) * FLOATS_PER_BONE + row * 4;
    const [a, b, c] = [elements[row], elements[4 + row], elements[8 + row]];
    target[at] = a;
    target[at + 1] = b;
    target[at + 2] = c;
    target[at + 3] = elements[12 + row] - a * x - b * y - c * z;
  }
}

/** Przesunięcie i obrót tułowia względem stania prosto. Zamienia dłonie z układu „chest” na układ „ground”. */
export function chestFrame({ hips, hipsTurn, chestTurn }: Stance, target: Matrix4): Matrix4 {
  const { pelvis, chest } = matrices;
  const [x, y, z] = JOINTS.pelvis;
  setRotation(pelvis, hipsTurn).setPosition(x + hips[0], y + hips[1], z + hips[2]);
  attach(chest, pelvis, 'pelvis', 'chest', chestTurn);
  const [chestX, chestY, chestZ] = JOINTS.chest;
  return target.copy(chest).multiply(scratch.turn.makeTranslation(-chestX, -chestY, -chestZ));
}

/** Gdzie w tej pozie jest punkt kości podany tak, jakby postać stała prosto z opuszczonymi rękami. */
export function pointOn(pose: Float32Array, bone: Bone, [x, y, z]: Point3): Point3 {
  const at = BONES.indexOf(bone) * FLOATS_PER_BONE;
  const row = (index: number) => pose[at + index] * x + pose[at + index + 1] * y + pose[at + index + 2] * z + pose[at + index + 3];
  return [row(0), row(4), row(8)];
}

/** Kość przymocowana do innej w swoim stawie i obrócona względem niej. */
function attach(target: Matrix4, parent: Matrix4, parentBone: Bone, bone: Bone, turn: Turn): void {
  const [px, py, pz] = JOINTS[parentBone];
  const [x, y, z] = JOINTS[bone];
  target.multiplyMatrices(parent, setRotation(scratch.turn, turn).setPosition(x - px, y - py, z - pz));
}

function addHand([forearm, hand, fingers, tips]: readonly [Bone, Bone, Bone, Bone], wrist: Turn, grip: number, side: 1 | -1): void {
  attach(matrices[hand], matrices[forearm], forearm, hand, wrist);
  attach(matrices[fingers], matrices[hand], hand, fingers, { roll: side * FIST_DEG[0] * grip });
  attach(matrices[tips], matrices[fingers], fingers, tips, { roll: side * FIST_DEG[1] * grip });
}

/**
 * Ręka albo noga z dwóch kości: dłoń lub kostka trafia w podany punkt, a zgięcie wystaje w podaną stronę.
 * Koniec kończyny zostaje w `scratch.end`.
 * @param front w którą stronę zgina się staw, gdy postać stoi prosto: kolano do przodu, łokieć do tyłu
 */
function bendLimb(parent: Matrix4, parentBone: Bone, upper: Bone, lower: Bone, target: Vector3, hint: Vector3, front: 1 | -1): void {
  const { start, along, aside, bend, end } = scratch;
  const [upperM, lowerM] = front > 0 ? [LEG_M / 2, LEG_M / 2] : [UPPER_ARM_M, FOREARM_M];
  const [px, py, pz] = JOINTS[parentBone];
  const [x, y, z] = JOINTS[upper];
  start.set(x - px, y - py, z - pz).applyMatrix4(parent);
  along.subVectors(target, start);
  const distance = Math.min(upperM + lowerM - 0.002, Math.max(Math.abs(upperM - lowerM) + 0.02, along.length()));
  along.normalize();
  aside.copy(hint).addScaledVector(along, -hint.dot(along)).normalize();
  // Trójkąt o znanych bokach: rzut zgięcia na prostą od stawu do celu.
  const forward = (upperM * upperM - lowerM * lowerM + distance * distance) / (2 * distance);
  const out = Math.sqrt(Math.max(0, upperM * upperM - forward * forward));
  bend.copy(start).addScaledVector(along, forward).addScaledVector(aside, out);
  end.copy(start).addScaledVector(along, distance);
  setBoneBetween(matrices[upper], start, bend, hint, front);
  setBoneBetween(matrices[lower], bend, end, hint, front);
}

function setBoneBetween(target: Matrix4, from: Vector3, to: Vector3, hint: Vector3, front: 1 | -1): void {
  const { up, ahead, across } = scratch;
  up.subVectors(from, to).normalize();
  ahead.copy(hint).addScaledVector(up, -hint.dot(up)).normalize().multiplyScalar(front);
  target.makeBasis(across.crossVectors(up, ahead), up, ahead).setPosition(from);
}

function setRotation(target: Matrix4, turn: Turn): Matrix4 {
  return target.makeRotationFromEuler(eulerOf(turn, scratch.euler));
}

/** Ten sam obrót w zapisie, którego używa biblioteka grafiki. */
export function eulerOf({ pitch = 0, yaw = 0, roll = 0 }: Turn, target: Euler): Euler {
  return target.set(radians(pitch), radians(yaw), radians(-roll), 'YXZ');
}
