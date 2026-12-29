import type { World } from '@iwsdk/core';
import { type BufferGeometry, Mesh, Quaternion, Vector3 } from 'three';
import { shorterWay } from '../../angles.ts';
import { smooth } from '../../curves.ts';
import { type Hand, HANDS, pulse } from '../../xr/haptics.ts';
import { type Point3, SolidBuilder } from '../solidBuilder.ts';
import { createLitMaterial } from './dusk.ts';

/** Szerokość mieści się między prętami bramy. */
const SIZE_M: Point3 = [0.15, 0.11, 0.21];
/** Od dłoni do środka paczki, razem ze sznurkiem, za który trzyma ją gracz. */
const HANGS_M = 0.17;
/** Wahanie: jak mocno paczka wraca pod dłoń i jak szybko się uspokaja. */
const SWING = { pull: 70, calm: 4.5, turn: 7 } as const;
/** Gdy dłoń nagle znajdzie się dalej, gracz zmienił miejsce, więc paczka przenosi się razem z nim. */
const JUMP_M = 0.8;
/** Z takiej odległości druga dłoń może przejąć paczkę. */
const GRASP_M = 0.16;
/** Kontroler, którego nie widać tak długo, leży na stole. Paczka przechodzi wtedy do drugiej ręki. */
const LOST_HAND_S = 1.5;
const FLIGHT_S = 0.35;
const GLOW = { plain: 1, reachable: 1.6 } as const;

const UP = new Vector3(0, 1, 0);

/** Obiekty do obliczeń, wspólne dla wszystkich klatek. */
const scratch = { grip: new Vector3(), pull: new Vector3(), string: new Vector3(), ahead: new Vector3(), turn: new Quaternion() };

/** Paczka z jedzeniem, którą gracz trzyma za sznurek. Lekko się buja i nie da się jej zgubić. */
export class Parcel {
  readonly object: Mesh;

  private readonly world: World;
  private readonly material = createLitMaterial();
  private readonly speed = new Vector3();
  private heldBy: Hand = 'left';
  private lostS = 0;
  private yaw = 0;
  private wasReachable = false;
  private flight: { from: Vector3; to: Vector3; flownS: number } | null = null;

  constructor(world: World) {
    this.world = world;
    this.object = new Mesh(createParcelShape(), this.material);
  }

  /** Dłoń, która trzyma paczkę. */
  get hand(): Hand {
    return this.heldBy;
  }

  /** Środek paczki w scenie. */
  get place(): Vector3 {
    return this.object.position;
  }

  /** Paczka przelatuje z dłoni gracza w podane miejsce i już nie wraca. */
  give(to: Point3): void {
    this.flight = { from: this.place.clone(), to: new Vector3(...to), flownS: 0 };
  }

  /** @param isFree czy spust tej dłoni nie służy teraz do czegoś innego */
  update(deltaS: number, isFree: (hand: Hand) => boolean): void {
    if (this.flight) {
      this.fly(this.flight, deltaS);
      return;
    }
    this.changeHands(deltaS, isFree);
    this.hang(deltaS);
  }

  private changeHands(deltaS: number, isFree: (hand: Hand) => boolean): void {
    const { gamepads } = this.world.input.xr;
    const other = HANDS.find((hand) => hand !== this.heldBy)!;
    this.lostS = gamepads[this.heldBy] ? 0 : this.lostS + deltaS;
    if (this.lostS > LOST_HAND_S && gamepads[other]) {
      this.heldBy = other;
      return;
    }
    const pad = isFree(other) ? gamepads[other] : undefined;
    const isReachable = pad !== undefined && this.gripOf(other).distanceTo(this.place) < GRASP_M;
    if (isReachable && !this.wasReachable) {
      pulse(this.world, other, 'hover');
    }
    this.wasReachable = isReachable;
    this.material.color.setScalar(isReachable ? GLOW.reachable : GLOW.plain);
    if (isReachable && (pad.getButtonDown('xr-standard-trigger') || pad.getButtonDown('xr-standard-squeeze'))) {
      this.heldBy = other;
      pulse(this.world, other, 'press');
    }
  }

  /** Paczka zwisa pod dłonią jak wahadło. Obraca się za nią trochę później, bo skręca się sznurek. */
  private hang(deltaS: number): void {
    const { place, speed, object } = this;
    const grip = this.gripOf(this.heldBy);
    const pull = scratch.pull.copy(grip).addScaledVector(UP, -HANGS_M).sub(place);
    if (pull.length() > JUMP_M) {
      place.add(pull);
      pull.set(0, 0, 0);
      speed.set(0, 0, 0);
      this.yaw = this.yawOf(this.heldBy);
    }
    speed.addScaledVector(pull, SWING.pull * deltaS).multiplyScalar(Math.exp(-SWING.calm * deltaS));
    place.addScaledVector(speed, deltaS);
    const string = scratch.string.copy(place).sub(grip).setLength(HANGS_M);
    place.copy(grip).add(string);
    this.yaw += shorterWay(this.yawOf(this.heldBy) - this.yaw) * Math.min(1, deltaS * SWING.turn);
    object.quaternion.setFromUnitVectors(UP, string.normalize().negate()).multiply(scratch.turn.setFromAxisAngle(UP, this.yaw));
  }

  private fly(flight: NonNullable<typeof this.flight>, deltaS: number): void {
    flight.flownS += deltaS;
    const share = smooth(0, FLIGHT_S, flight.flownS);
    this.place.lerpVectors(flight.from, flight.to, share);
    this.object.quaternion.slerp(new Quaternion(), share);
  }

  private gripOf(hand: Hand): Vector3 {
    return this.world.player.gripSpaces[hand].getWorldPosition(scratch.grip);
  }

  private yawOf(hand: Hand): number {
    const turn = this.world.player.gripSpaces[hand].getWorldQuaternion(scratch.turn);
    const ahead = scratch.ahead.set(0, 0, -1).applyQuaternion(turn);
    return Math.atan2(-ahead.x, -ahead.z);
  }
}

/** Szary papier przewiązany sznurkiem na krzyż, a nad nim pętla do trzymania. */
export function createParcelShape(): BufferGeometry {
  const [width, height, depth] = SIZE_M;
  const [paper, string] = ['#b98d5c', '#ecdcb8'];
  const top = height / 2;
  const solid = new SolidBuilder()
    .box(SIZE_M, [0, 0, 0], paper)
    .box([width + 0.004, height + 0.004, 0.008], [0, 0, 0], string)
    .box([0.008, height + 0.004, depth + 0.004], [0, 0, 0], string)
    .box([0.026, 0.014, 0.026], [0, top + 0.006, 0], string);
  for (const side of [-1, 1]) {
    solid.rod([side * 0.012, top, 0], [side * 0.022, HANGS_M, 0], 0.0025, string, 5);
  }
  return solid.rod([-0.022, HANGS_M, 0], [0.022, HANGS_M, 0], 0.0025, string, 5).buildGeometry();
}
