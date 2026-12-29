import { AnimationClip, Bone, type KeyframeTrack, Matrix4, Quaternion, QuaternionKeyframeTrack, Skeleton, Vector3, VectorKeyframeTrack } from 'three';
import { FRAMES } from '../../src/scenes/people/moveLibrary.ts';
import type { Move } from '../../src/scenes/people/moves.ts';
import { BONES, type Bone as BoneName, FLOATS_PER_POSE, JOINTS, writePose } from '../../src/scenes/people/skeleton.ts';

/** Kość, od której odchodzi dana kość. */
const PARENTS: Readonly<Record<BoneName, BoneName | 'root'>> = {
  pelvis: 'root',
  chest: 'pelvis',
  head: 'chest',
  upperArmL: 'chest',
  forearmL: 'upperArmL',
  handL: 'forearmL',
  fingersL: 'handL',
  fingertipsL: 'fingersL',
  upperArmR: 'chest',
  forearmR: 'upperArmR',
  handR: 'forearmR',
  fingersR: 'handR',
  fingertipsR: 'fingersR',
  thighL: 'pelvis',
  shinL: 'thighL',
  footL: 'shinL',
  thighR: 'pelvis',
  shinR: 'thighR',
  footR: 'shinR',
  prop: 'root',
};

/** Szkielet w pozie spoczynkowej: postać stoi prosto z opuszczonymi rękami. Pierwsza kość, `root`, leży na ziemi między stopami. */
export function createSkeleton(): Skeleton {
  const root = new Bone();
  root.name = 'root';
  const bones: Partial<Record<BoneName | 'root', Bone>> = { root };
  for (const name of BONES) {
    const parent = PARENTS[name];
    const bone = new Bone();
    bone.name = name;
    bone.position.set(...JOINTS[name]);
    if (parent !== 'root') {
      bone.position.sub(new Vector3(...JOINTS[parent]));
    }
    bones[parent]!.add(bone);
    bones[name] = bone;
  }
  root.updateMatrixWorld(true);
  return new Skeleton([root, ...BONES.map((name) => bones[name]!)]);
}

/** Numer kości w pliku. Przed kośćmi z aplikacji stoi `root`. */
export const jointIndex = (bone: number) => bone + 1;

/** Ruch z aplikacji zapisany jako obroty kości. Ostatnia klatka jest taka sama jak pierwsza, więc pętla się domyka. */
export function recordClip(name: string, move: Move): AnimationClip {
  const times: number[] = [];
  const keys = BONES.map(() => ({ positions: [] as number[], turns: [] as number[], scales: [] as number[] }));
  const pose = new Float32Array(FLOATS_PER_POSE);
  const [place, turn, scale] = [new Vector3(), new Quaternion(), new Vector3()];
  for (let frame = 0; frame <= FRAMES; frame++) {
    times.push((frame / FRAMES) * move.loop);
    writePose(move.pose((frame % FRAMES) / FRAMES), pose);
    const world = BONES.map((_, bone) => jointMatrix(pose, bone));
    BONES.forEach((bone, index) => {
      const parent = PARENTS[bone];
      const local = parent === 'root' ? world[index] : world[BONES.indexOf(parent)].clone().invert().multiply(world[index]);
      if (local.determinant() === 0) {
        // Rzecz, której postać teraz nie trzyma, ma wielkość zero i nie ma obrotu.
        place.setFromMatrixPosition(local);
        turn.identity();
        scale.setScalar(0);
      } else {
        local.decompose(place, turn, scale);
      }
      const { positions, turns, scales } = keys[index];
      keepClose(turn, turns);
      place.toArray(positions, positions.length);
      turn.toArray(turns, turns.length);
      scale.toArray(scales, scales.length);
    });
  }
  const tracks = BONES.flatMap((bone, index): KeyframeTrack[] => {
    const { positions, turns, scales } = keys[index];
    return [
      new QuaternionKeyframeTrack(`${bone}.quaternion`, times, turns),
      // Pozostałe kości trzymają się stałych miejsc w swoich stawach.
      ...(PARENTS[bone] === 'root' ? [new VectorKeyframeTrack(`${bone}.position`, times, positions)] : []),
      ...(bone === 'prop' ? [new VectorKeyframeTrack(`${bone}.scale`, times, scales)] : []),
    ];
  });
  return new AnimationClip(name, move.loop, tracks).optimize();
}

/** Położenie stawu i obrót kości. W zapisie aplikacji macierz przestawia bryłę, która stoi prosto. */
function jointMatrix(pose: Float32Array, bone: number): Matrix4 {
  const [a, b, c, d, e, f, g, h, i, j, k, l] = pose.subarray(bone * 12, (bone + 1) * 12);
  return new Matrix4().set(a, b, c, d, e, f, g, h, i, j, k, l, 0, 0, 0, 1).multiply(new Matrix4().makeTranslation(...JOINTS[BONES[bone]]));
}

/** Ten sam obrót można zapisać na dwa sposoby. Wybiera bliższy poprzedniemu, żeby kość nie obróciła się naokoło. */
function keepClose(turn: Quaternion, previous: readonly number[]): void {
  const last = previous.slice(-4);
  if (last.length > 0 && turn.dot(new Quaternion().fromArray(last)) < 0) {
    turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
  }
}
