import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { Point3 } from '../solidBuilder.ts';

/**
 * Szkielet postaci, wspólny dla obu scen. Postać ma 1,75 m, stoi na ziemi i patrzy w stronę +Z,
 * więc jej lewa strona to +X. Numer kości to jej miejsce na liście i odczytuje go program cieniujący.
 */
export const BONES = [
  'pelvis', 'chest', 'head',
  'upperArmL', 'forearmL', 'upperArmR', 'forearmR',
  'thighL', 'shinL', 'thighR', 'shinR',
  'prop',
] as const;
export type Bone = (typeof BONES)[number];

/** Stawy, wokół których obracają się kości, gdy postać stoi prosto z opuszczonymi rękami. */
export const JOINTS: Record<Bone, Point3> = {
  pelvis: [0, 0.95, 0],
  chest: [0, 1.07, 0],
  head: [0, 1.5, 0],
  upperArmL: [0.185, 1.41, 0],
  forearmL: [0.185, 1.13, 0],
  upperArmR: [-0.185, 1.41, 0],
  forearmR: [-0.185, 1.13, 0],
  thighL: [0.095, 0.92, 0],
  shinL: [0.095, 0.5, 0],
  thighR: [-0.095, 0.92, 0],
  shinR: [-0.095, 0.5, 0],
  prop: [0, 0, 0],
};

export const ANKLE_M = 0.08;
const UPPER_ARM_M = 0.28;
const FOREARM_M = 0.33;
const THIGH_M = 0.42;
const SHIN_M = 0.42;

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
  /** Środki dłoni. */
  handL: Point3;
  handR: Point3;
  /** Kierunki, w które wystają łokcie i kolana. */
  elbowL: Point3;
  elbowR: Point3;
  kneeL: Point3;
  kneeR: Point3;
  /** Kostki. Wysokość ponad `ANKLE_M` to uniesiona stopa. */
  footL: Point3;
  footR: Point3;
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
  handL: [0.25, 0.81, 0.04],
  handR: [-0.25, 0.81, 0.04],
  elbowL: [0.35, 0, -1],
  elbowR: [-0.35, 0, -1],
  kneeL: [0.12, 0, 1],
  kneeR: [-0.12, 0, 1],
  footL: [0.11, ANKLE_M, 0.02],
  footR: [-0.11, ANKLE_M, -0.02],
  prop: [0, 0, 0],
  propTurn: {},
  propScale: 0,
};

/** Liczb na jedną kość: trzy wiersze macierzy po cztery wartości. */
export const FLOATS_PER_BONE = 12;
export const FLOATS_PER_POSE = BONES.length * FLOATS_PER_BONE;

/** Zamienia pozę na macierze kości i zapisuje je wierszami, tak jak czyta je program cieniujący. */
export function writePose(stance: Stance, target: Float32Array, offset = 0): void {
  const pelvis = new Matrix4().makeTranslation(...add(JOINTS.pelvis, stance.hips)).multiply(rotation(stance.hipsTurn));
  const chest = child(pelvis, 'pelvis', 'chest', stance.chestTurn);
  const head = child(chest, 'chest', 'head', stance.headTurn);
  const matrices: Record<Bone, Matrix4> = {
    pelvis,
    chest,
    head,
    ...limb(chest, 'chest', ['upperArmL', 'forearmL'], [UPPER_ARM_M, FOREARM_M], stance.handL, stance.elbowL, -1),
    ...limb(chest, 'chest', ['upperArmR', 'forearmR'], [UPPER_ARM_M, FOREARM_M], stance.handR, stance.elbowR, -1),
    ...limb(pelvis, 'pelvis', ['thighL', 'shinL'], [THIGH_M, SHIN_M], stance.footL, stance.kneeL, 1),
    ...limb(pelvis, 'pelvis', ['thighR', 'shinR'], [THIGH_M, SHIN_M], stance.footR, stance.kneeR, 1),
    prop: new Matrix4().compose(
      new Vector3(...stance.prop),
      new Quaternion().setFromRotationMatrix(rotation(stance.propTurn)),
      new Vector3().setScalar(stance.propScale),
    ),
  } as Record<Bone, Matrix4>;
  BONES.forEach((bone, index) => {
    // Bryła jest ustawiona względem ziemi, a kość obraca ją wokół swojego stawu.
    const [x, y, z] = JOINTS[bone];
    const { elements } = matrices[bone].multiply(new Matrix4().makeTranslation(-x, -y, -z));
    for (let row = 0; row < 3; row++) {
      for (let column = 0; column < 4; column++) {
        target[offset + index * FLOATS_PER_BONE + row * 4 + column] = elements[column * 4 + row];
      }
    }
  });
}

function child(parent: Matrix4, parentBone: Bone, bone: Bone, turn: Turn): Matrix4 {
  const [px, py, pz] = JOINTS[parentBone];
  const [x, y, z] = JOINTS[bone];
  return parent.clone().multiply(new Matrix4().makeTranslation(x - px, y - py, z - pz)).multiply(rotation(turn));
}

/**
 * Ręka albo noga z dwóch kości: dłoń lub kostka trafia w podany punkt, a zgięcie wystaje w podaną stronę.
 * @param front w którą stronę zgina się staw, gdy postać stoi prosto: kolano do przodu, łokieć do tyłu
 */
function limb(
  parent: Matrix4,
  parentBone: Bone,
  [upper, lower]: readonly [Bone, Bone],
  [upperM, lowerM]: readonly [number, number],
  target: Point3,
  bendTowards: Point3,
  front: 1 | -1,
): Partial<Record<Bone, Matrix4>> {
  const [px, py, pz] = JOINTS[parentBone];
  const [x, y, z] = JOINTS[upper];
  const start = new Vector3(x - px, y - py, z - pz).applyMatrix4(parent);
  const reach = new Vector3(...target).sub(start);
  const distance = Math.min(upperM + lowerM - 0.002, Math.max(Math.abs(upperM - lowerM) + 0.02, reach.length()));
  const along = reach.normalize();
  const hint = new Vector3(...bendTowards);
  const aside = hint.clone().addScaledVector(along, -hint.dot(along)).normalize();
  // Trójkąt o znanych bokach: rzut zgięcia na prostą od stawu do celu.
  const forward = (upperM * upperM - lowerM * lowerM + distance * distance) / (2 * distance);
  const out = Math.sqrt(Math.max(0, upperM * upperM - forward * forward));
  const bend = start.clone().addScaledVector(along, forward).addScaledVector(aside, out);
  const end = start.clone().addScaledVector(along, distance);
  return { [upper]: boneBetween(start, bend, hint, front), [lower]: boneBetween(bend, end, hint, front) };
}

function boneBetween(from: Vector3, to: Vector3, hint: Vector3, front: 1 | -1): Matrix4 {
  const up = from.clone().sub(to).normalize();
  const ahead = hint.clone().addScaledVector(up, -hint.dot(up)).normalize().multiplyScalar(front);
  return new Matrix4().makeBasis(up.clone().cross(ahead), up, ahead).setPosition(from);
}

function rotation({ pitch = 0, yaw = 0, roll = 0 }: Turn): Matrix4 {
  const radians = Math.PI / 180;
  return new Matrix4().makeRotationFromEuler(new Euler(pitch * radians, yaw * radians, -roll * radians, 'YXZ'));
}

function add([ax, ay, az]: Point3, [bx, by, bz]: Point3): Point3 {
  return [ax + bx, ay + by, az + bz];
}
