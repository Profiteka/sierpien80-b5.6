import assert from 'node:assert/strict';
import { mix } from '../../src/curves.ts';
import type { Crowd } from '../../src/scenes/people/crowd.ts';
import { type MoveName, MOVES } from '../../src/scenes/people/moveLibrary.ts';
import { type Placement, toWorld } from '../../src/scenes/people/placement.ts';
import { type Bone, FLOATS_PER_POSE, pointOn, writePose } from '../../src/scenes/people/skeleton.ts';
import type { Point3 } from '../../src/scenes/solidBuilder.ts';

interface Recorded {
  placement: Placement;
  /** Poza policzona przez procesor. Bez niej postać wykonuje ruch z biblioteki. */
  acted: Float32Array | null;
  move: number;
  share: number;
}

/** Tłum bez karty graficznej. Składa pozy tak jak program cieniujący, więc wiadomo, gdzie są dłonie i trzymane rzeczy. */
export class RecordedCrowd {
  private readonly people = new Map<number, Recorded>();
  private readonly names: readonly MoveName[];

  /** @param names te same ruchy i w tej samej kolejności, co w `MoveLibrary` */
  constructor(names: readonly MoveName[]) {
    this.names = [...new Set(names)];
  }

  get asCrowd(): Crowd {
    return this as unknown as Crowd;
  }

  place(person: number, x: number, floorM: number, z: number, facing: number, scale = 1): void {
    const { acted = null, move = 0, share = 0 } = this.people.get(person) ?? {};
    this.people.set(person, { placement: { x, floorM, z, facing, scale }, acted, move, share });
  }

  move(person: number, move: number): void {
    Object.assign(this.people.get(person)!, { acted: null, move, share: 0 });
  }

  act(person: number, pose: Float32Array, next = 0, share = 0): void {
    Object.assign(this.people.get(person)!, { acted: pose.slice(), move: next, share });
  }

  /** Czy pozę tej osoby liczył w ostatniej klatce procesor. */
  isActing(person: number): boolean {
    return this.people.get(person)!.acted !== null;
  }

  /** Gdzie w scenie jest punkt kości podany tak, jakby postać stała prosto. */
  pointOf(person: number, bone: Bone, rest: Point3): Point3 {
    return toWorld(this.people.get(person)!.placement, pointOn(this.poseOf(person), bone, rest));
  }

  private poseOf(person: number): Float32Array {
    const { acted, move, share } = this.people.get(person)!;
    if (acted && share === 0) {
      return acted;
    }
    const pose = new Float32Array(FLOATS_PER_POSE);
    writePose(MOVES[this.names[Math.floor(move)]].pose(move % 1), pose);
    return acted ? pose.map((value, index) => mix(acted[index], value, share)) : pose;
  }
}

/** Szybciej w spokojnej scenie nie rusza się nic, a skok pozy w jednej klatce daje wielokrotnie więcej. */
const FASTEST_M_S: readonly (readonly [Bone, Point3, number])[] = [
  ['handL', [0.185, 0.8, 0], 4.4],
  ['handR', [-0.185, 0.8, 0], 4.4],
  ['head', [0, 1.62, 0.1], 2.2],
  ['footL', [0.095, 0.08, 0], 4.8],
  ['footR', [-0.095, 0.08, 0], 4.8],
];

/** Sprawdza klatka po klatce, czy żadna część ciała jednej osoby nie przeskoczyła. */
export class JumpWatch {
  private readonly crowd: RecordedCrowd;
  private readonly person: number;
  private last: Point3[] | null = null;

  constructor(crowd: RecordedCrowd, person: number) {
    this.crowd = crowd;
    this.person = person;
  }

  check(deltaS: number, what: string): void {
    const now = FASTEST_M_S.map(([bone, rest]) => this.crowd.pointOf(this.person, bone, rest));
    this.last?.forEach((before, index) => {
      const [bone, , fastest] = FASTEST_M_S[index];
      const speed = Math.hypot(...before.map((value, axis) => value - now[index][axis])) / deltaS;
      assert.ok(speed < fastest, `${what}: ${bone} ma ${speed.toFixed(1)} m/s`);
    });
    this.last = now;
  }
}
