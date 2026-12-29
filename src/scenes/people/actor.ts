import { Matrix4, Vector3 } from 'three';
import { shorterWay } from '../../angles.ts';
import { mixPoint, smooth } from '../../curves.ts';
import type { Point2, Point3 } from '../solidBuilder.ts';
import { Acting } from './acting.ts';
import type { Crowd } from './crowd.ts';
import { Footsteps } from './footsteps.ts';
import type { Gait } from './gait.ts';
import { Gaze } from './gaze.ts';
import { HandGuide } from './handGuide.ts';
import type { Stride } from './journey.ts';
import { type MoveLibrary, type MoveName, SHOWING_PROP } from './moveLibrary.ts';
import { type Placement, toLocal, toWorld } from './placement.ts';
import { chestFrame, FLOATS_PER_POSE, pointOn, type Stance, writePose } from './skeleton.ts';

/** Obrót całego ciała: najszybciej, jak szybko się rozpędza i jak łagodnie dochodzi do celu. */
const TURN = { radS: 2, radS2: 8, ease: 4.5 } as const;
const SETTLED_RAD = 0.02;
/** Kto przez chwilę niczego nie zmienia, wraca do ruchu z biblioteki i przestaje zajmować procesor. */
const REST = { afterS: 0.5, lastsS: 0.6 } as const;
/** Dłoń po drodze do celu lekko się unosi. */
const ARC_M = 0.05;
/** Środki dłoni, gdy postać stoi prosto z opuszczonymi rękami. */
const PALMS = { left: [0.185, 0.8, 0], right: [-0.185, 0.8, 0] } as const satisfies Record<string, Point3>;

const scratch = { toGround: new Matrix4(), back: new Matrix4(), point: new Vector3() };

/**
 * Osoba, która reaguje na gracza i na innych: płynnie zmienia ruchy, obraca się krokami, patrzy na wybrane
 * miejsce i sięga dłonią do podanego punktu. Jej pozę liczy procesor, ale tylko wtedy, gdy coś się dzieje.
 */
export class Actor {
  readonly person: number;
  readonly hands = { left: new HandGuide(), right: new HandGuide() };
  isVisible = true;
  /** Czy trzyma swoją rzecz: kartkę, paczkę albo kwiaty. */
  holds: boolean;

  private readonly crowd: Crowd;
  private readonly moves: MoveLibrary;
  private readonly placement: Placement;
  private readonly acting: Acting;
  private readonly gaze = new Gaze();
  private readonly steps = new Footsteps();
  private readonly pose = new Float32Array(FLOATS_PER_POSE);
  private wantedFacing: number;
  private turnRadS = 0;
  private isWalking = false;
  /** Od 0 do 1: jak bardzo rządzi już ruch z biblioteki. */
  private rest = 1;
  private calmS = 0;

  /** @param offset od 0 do 1, żeby osoby o tym samym ruchu nie poruszały się równo */
  constructor(crowd: Crowd, moves: MoveLibrary, person: number, placement: Partial<Placement> & Pick<Placement, 'x' | 'z'>, move: MoveName, offset = 0) {
    this.crowd = crowd;
    this.moves = moves;
    this.person = person;
    this.placement = { floorM: 0, scale: 1, facing: 0, ...placement };
    this.acting = new Acting(move, offset, (stance) => this.gaze.appliedTo(stance));
    this.holds = SHOWING_PROP.has(move);
    this.wantedFacing = this.placement.facing;
  }

  /** Miejsce, w którym stoi. */
  get place(): Point2 {
    return [this.placement.x, this.placement.z];
  }

  get facing(): number {
    return this.placement.facing;
  }

  /** Czy skończył się obracać i jest już cały w wybranym ruchu. */
  get isSettled(): boolean {
    return this.acting.isSteady && !this.isTurning && this.steps.areStill;
  }

  perform(move: MoveName): void {
    this.acting.perform(move);
  }

  /** Prawa ręka wykonuje osobny ruch, a reszta ciała robi dalej swoje. `null` kończy gest. */
  gestureWith(move: MoveName | null): void {
    this.acting.gestureWith(move);
  }

  turnTo(facing: number): void {
    this.wantedFacing = facing;
  }

  /** Patrzy na punkt w scenie. `null` oddaje głowę ruchowi. */
  lookAt(target: Point3 | null): void {
    this.gaze.target = target;
  }

  /** Idzie. Wywołuj w każdej klatce drogi, przed `update`. */
  walkTo(stride: Stride, gait: Gait): void {
    const { x, z, facing } = stride;
    Object.assign(this.placement, { x, z, facing });
    this.wantedFacing = facing;
    this.acting.stepAlong(stride, gait);
    this.isWalking = true;
  }

  /** Środek dłoni w scenie po ostatnim `update`. Działa, dopóki pozę liczy procesor. */
  palm(side: keyof typeof PALMS): Point3 {
    return toWorld(this.placement, pointOn(this.pose, side === 'left' ? 'handL' : 'handR', PALMS[side]));
  }

  update(deltaS: number): void {
    const { crowd, moves, person, placement, acting, pose, steps } = this;
    this.settle(deltaS);
    acting.update(deltaS);
    this.gaze.update(deltaS, placement);
    this.turn(deltaS);
    crowd.place(person, placement.x, placement.floorM, placement.z, placement.facing, this.isVisible ? placement.scale : 0);
    const fromLibrary = acting.move ? moves.at(acting.move, acting.phase) : undefined;
    if (this.rest === 1) {
      crowd.move(person, fromLibrary!);
      return;
    }
    const stance = { ...acting.stance, propScale: this.holds ? 1 : 0 };
    this.guideHands(deltaS, stance);
    if (this.isWalking) {
      steps.follow(stance, placement);
    } else {
      steps.update(deltaS, stance, placement, this.turnRadS);
    }
    this.isWalking = false;
    writePose(stance, pose);
    crowd.act(person, pose, fromLibrary, smooth(0, 1, this.rest));
  }

  private get missingTurn(): number {
    return shorterWay(this.wantedFacing - this.placement.facing);
  }

  private get isTurning(): boolean {
    return Math.abs(this.missingTurn) > SETTLED_RAD || Math.abs(this.turnRadS) > SETTLED_RAD;
  }

  /** Czy pozę musi teraz liczyć procesor. */
  private get isBusy(): boolean {
    const { acting, holds, gaze, hands: { left, right } } = this;
    return this.isWalking || !this.isSettled || !gaze.isResting || !left.isFree || !right.isFree || holds !== SHOWING_PROP.has(acting.move!);
  }

  /** Przechodzi między pozą liczoną przez procesor a ruchem z biblioteki. Ruszający zaczyna od pozy, którą już widać. */
  private settle(deltaS: number): void {
    this.calmS = this.isBusy ? 0 : this.calmS + deltaS;
    if (this.rest === 1 && this.calmS === 0) {
      this.steps.follow(this.acting.stance, this.placement);
      this.rest = 0;
    } else if (this.rest < 1) {
      const change = ((this.calmS > REST.afterS ? 1 : -1) * deltaS) / REST.lastsS;
      this.rest = Math.min(1, Math.max(0, this.rest + change));
    }
  }

  private turn(deltaS: number): void {
    const { radS, radS2, ease } = TURN;
    const wanted = Math.min(radS, Math.max(-radS, this.missingTurn * ease));
    this.turnRadS += Math.min(radS2 * deltaS, Math.max(-radS2 * deltaS, wanted - this.turnRadS));
    this.placement.facing += this.turnRadS * deltaS;
  }

  /** Prowadzi dłonie do wskazanych miejsc. Resztę ręki dopasowuje szkielet. */
  private guideHands(deltaS: number, stance: Stance): void {
    const { left, right } = this.hands;
    if (left.isFree && right.isFree) {
      return;
    }
    const { toGround, back, point } = scratch;
    if (stance.handsWith === 'chest') {
      chestFrame(stance, toGround);
    } else {
      toGround.identity();
    }
    back.copy(toGround).invert();
    const guide = (hand: HandGuide, place: Point3): Point3 => {
      hand.update(deltaS);
      if (hand.isFree) {
        return place;
      }
      const { target, strength } = hand;
      const [x, y, z] = mixPoint(point.set(...place).applyMatrix4(toGround).toArray(), toLocal(this.placement, target), strength);
      return point.set(x, y + ARC_M * Math.sin(Math.PI * strength), z).applyMatrix4(back).toArray();
    };
    stance.handL = guide(left, stance.handL);
    stance.handR = guide(right, stance.handR);
  }
}
