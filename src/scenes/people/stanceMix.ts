import { Euler, Matrix4, Vector3 } from 'three';
import { degrees } from '../../angles.ts';
import { mix, mixPoint } from '../../curves.ts';
import type { Point3 } from '../solidBuilder.ts';
import { chestFrame, eulerOf, JOINTS, type Stance, type Turn } from './skeleton.ts';

/** Jak daleko zaszła zmiana pozy w każdej części ciała: 0 to poza dawna, 1 nowa. */
export interface Shares {
  head: number;
  torso: number;
  hands: number;
  feet: number;
}

const scratch = { frame: new Matrix4(), matrix: new Matrix4(), point: new Vector3(), euler: new Euler() };

/** Poza pośrednia. Dłonie idą po łuku wokół barków, więc ręce nie kurczą się w połowie drogi. */
export function mixStances(from: Stance, to: Stance, { head, torso, hands, feet }: Shares): Stance {
  const isAnchored = from.handsWith === 'ground' && to.handsWith === 'ground';
  const [a, b] = isAnchored ? [from, to] : [withChest(from), withChest(to)];
  return {
    hips: mixPoint(a.hips, b.hips, torso),
    hipsTurn: mixTurn(a.hipsTurn, b.hipsTurn, torso),
    chestTurn: mixTurn(a.chestTurn, b.chestTurn, torso),
    headTurn: mixTurn(a.headTurn, b.headTurn, head),
    handsWith: a.handsWith,
    handL: swingAround(JOINTS.upperArmL, a.handL, b.handL, hands),
    handR: swingAround(JOINTS.upperArmR, a.handR, b.handR, hands),
    elbowL: mixPoint(a.elbowL, b.elbowL, hands),
    elbowR: mixPoint(a.elbowR, b.elbowR, hands),
    wristL: mixTurn(a.wristL, b.wristL, hands),
    wristR: mixTurn(a.wristR, b.wristR, hands),
    gripL: mix(a.gripL, b.gripL, hands),
    gripR: mix(a.gripR, b.gripR, hands),
    kneeL: mixPoint(a.kneeL, b.kneeL, feet),
    kneeR: mixPoint(a.kneeR, b.kneeR, feet),
    footL: mixPoint(a.footL, b.footL, feet),
    footR: mixPoint(a.footR, b.footR, feet),
    footTurnL: mixTurn(a.footTurnL, b.footTurnL, feet),
    footTurnR: mixTurn(a.footTurnR, b.footTurnR, feet),
    prop: mixPoint(a.prop, b.prop, hands),
    propTurn: mixTurn(a.propTurn, b.propTurn, hands),
    propScale: mix(a.propScale, b.propScale, hands),
  };
}

/** Ta sama poza, w której prawa ręka robi to, co w `other`. */
export function withRightArm(stance: Stance, other: Stance, share: number): Stance {
  const [a, b] = [withChest(stance), withChest(other)];
  return {
    ...a,
    handR: swingAround(JOINTS.upperArmR, a.handR, b.handR, share),
    elbowR: mixPoint(a.elbowR, b.elbowR, share),
    wristR: mixTurn(a.wristR, b.wristR, share),
    gripR: mix(a.gripR, b.gripR, share),
  };
}

function mixTurn(from: Turn, to: Turn, share: number): Turn {
  return {
    pitch: mix(from.pitch ?? 0, to.pitch ?? 0, share),
    yaw: mix(from.yaw ?? 0, to.yaw ?? 0, share),
    roll: mix(from.roll ?? 0, to.roll ?? 0, share),
  };
}

/** Ta sama poza, w której dłonie i trzymana rzecz są opisane względem tułowia. */
function withChest(stance: Stance): Stance {
  if (stance.handsWith === 'chest') {
    return stance;
  }
  const toChest = chestFrame(stance, scratch.frame).invert();
  const place = (point: Point3): Point3 => scratch.point.set(...point).applyMatrix4(toChest).toArray();
  const direct = (direction: Point3): Point3 => scratch.point.set(...direction).transformDirection(toChest).toArray();
  return {
    ...stance,
    handsWith: 'chest',
    handL: place(stance.handL),
    handR: place(stance.handR),
    elbowL: direct(stance.elbowL),
    elbowR: direct(stance.elbowR),
    prop: place(stance.prop),
    propTurn: turnedBy(toChest, stance.propTurn),
  };
}

function turnedBy(frame: Matrix4, turn: Turn): Turn {
  const { euler, matrix } = scratch;
  matrix.makeRotationFromEuler(eulerOf(turn, euler)).premultiply(frame);
  euler.setFromRotationMatrix(matrix, 'YXZ');
  return { pitch: degrees(euler.x), yaw: degrees(euler.y), roll: -degrees(euler.z) };
}

/** Punkt na łuku wokół barku. Odległość od barku zmienia się równo, a kierunek obraca. */
export function swingAround(shoulder: Point3, from: Point3, to: Point3, share: number): Point3 {
  const start = from.map((value, axis) => value - shoulder[axis]);
  const end = to.map((value, axis) => value - shoulder[axis]);
  const [startM, endM] = [Math.hypot(...start), Math.hypot(...end)];
  const angle = Math.acos(Math.min(1, Math.max(-1, (start[0] * end[0] + start[1] * end[1] + start[2] * end[2]) / (startM * endM))));
  // Przy prawie tym samym i przy przeciwnym kierunku łuk jest nieokreślony.
  if (angle < 0.02 || angle > 2.9) {
    return mixPoint(from, to, share);
  }
  const reachM = mix(startM, endM, share);
  const [before, after] = [(Math.sin((1 - share) * angle) / Math.sin(angle) / startM) * reachM, (Math.sin(share * angle) / Math.sin(angle) / endM) * reachM];
  return [
    shoulder[0] + start[0] * before + end[0] * after,
    shoulder[1] + start[1] * before + end[1] * after,
    shoulder[2] + start[2] * before + end[2] * after,
  ];
}
