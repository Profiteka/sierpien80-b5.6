import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { degrees } from '../../../angles.ts';
import { mix, mixPoint, smooth } from '../../../curves.ts';
import type { Actor } from '../../people/actor.ts';
import type { Crowd } from '../../people/crowd.ts';
import { PASS_M } from '../../people/gateMoves.ts';
import { towards, turnBetween } from '../../people/journey.ts';
import type { MoveName } from '../../people/moveLibrary.ts';
import { toWorld } from '../../people/placement.ts';
import { eulerOf, FLOATS_PER_POSE, writeProp } from '../../people/skeleton.ts';
import type { Point3 } from '../../solidBuilder.ts';

export const LEAFLET_MOVES: readonly MoveName[] = ['trzyma_kartki', 'siega_po_kartki', 'podaje_kartki', 'czyta_kartke'];

/** Tyle ma pierwszy odbiorca, żeby puścić kratę i się odwrócić. */
const LEAD_S = 0.7;
/** Przebieg jednego podania w sekundach od chwili, w której dający wyciąga rękę. */
const AT_S = {
  receiverReaches: 0.2,
  bothHold: 1.05,
  giverLetsGo: 1.25,
  receiverTurns: 1.4,
  /** Plik jest już przy piersi, więc kartka odbiorcy może się pojawić schowana w środku. */
  isDrawnIn: 1.95,
  next: 2.05,
} as const;
const REACH_S = 0.85;
const DRAW_IN_S = 0.75;
/** Tak daleko od środka pliku chwyta go każda z dwóch dłoni. */
const GRIP_M = 0.085;
/** Nikt nie obraca się do sąsiada zupełnie przodem. Tę część obrotu zostawia barkom i głowie. */
const LEFT_TO_SHOULDERS = 0.3;
const FACE_M = 1.56;
/** Plik względem prawej dłoni: przy piersi i w chwili podawania. Podawany jest przechylony, więc gracz widzi kartki. */
const AT_CHEST = { place: [0.085, 0.02, 0.05], pitch: -16 } as const;
const PASSED = { place: [0, 0.012, GRIP_M], roll: 38 } as const;

const HALF_TURN = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
const ONE = new Vector3(1, 1, 1);

/** Miejsce i obrót pliku. */
interface Hold {
  place: Vector3;
  turn: Quaternion;
}

/**
 * Plik kartek z komunikatami idzie z rąk do rąk (F2-08): od stoczniowca, między prętami bramy, w głąb tłumu.
 * Każdy bierze jedną kartkę i podaje resztę sąsiadowi. Przez chwilę plik trzymają obie osoby, więc nigdy nie
 * przeskakuje między dłońmi.
 */
export class LeafletChain {
  private readonly crowd: Crowd;
  private readonly people: readonly Actor[];
  /** Plik jest osobną postacią bez ciała. */
  private readonly stack: number;
  private readonly stackPose = new Float32Array(FLOATS_PER_POSE);
  private readonly script: readonly (readonly [atS: number, act: () => void])[];
  private clockS: number | null = null;
  private done = 0;
  private holder = 0;
  /** Czy trzymający oddaje plik następnej osobie, czy dopiero go zabrał poprzedniej. */
  private isGiving = true;
  /** Od ilu sekund plik trzymają dwie osoby. */
  private sharedS: number | null = null;
  private passedAt: Point3 | null = null;

  constructor(crowd: Crowd, people: readonly Actor[], stack: number) {
    this.crowd = crowd;
    this.people = people;
    this.stack = stack;
    people[0].holds = true;
    people[0].turnTo(almostFacing(people[0], people[1]));
    this.script = people.slice(1).flatMap((_, index) => this.passing(index));
  }

  /** Czy kartki są w drodze albo już ją skończyły. */
  get isPassing(): boolean {
    return this.clockS !== null;
  }

  start(): void {
    if (this.clockS === null) {
      const [giver, receiver] = this.people;
      this.clockS = -LEAD_S;
      receiver.turnTo(almostFacing(receiver, giver));
      receiver.lookAt(faceOf(giver));
      giver.lookAt(faceOf(receiver));
    }
  }

  /** Kieruje ludźmi. Wywołuj przed ich `update`. Zwraca miejsce, w którym plik właśnie zmienił właściciela. */
  direct(deltaS: number): Point3 | null {
    this.passedAt = null;
    if (this.clockS !== null) {
      this.clockS += deltaS;
      this.sharedS = this.sharedS === null ? null : this.sharedS + deltaS;
      while (this.script[this.done]?.[0] <= this.clockS) {
        this.script[this.done++][1]();
      }
    }
    return this.passedAt;
  }

  /** Kładzie plik w dłoniach. Wywołuj po `update` ludzi. */
  update(): void {
    const { crowd, people, stack, stackPose, holder, isGiving } = this;
    const [before, now, after] = [people[holder - 1], people[holder], people[holder + 1]];
    const { place, turn } = holdOf(now, isGiving ? after : before, isGiving);
    if (this.sharedS !== null) {
      const next = holdOf(after, now, false);
      const share = smooth(0, AT_S.giverLetsGo - AT_S.bothHold, this.sharedS);
      place.lerp(next.place, share);
      turn.slerp(sameSheet(next.turn, turn), share);
    }
    writeProp(new Matrix4().compose(place, turn, ONE), stackPose);
    crowd.place(stack, 0, 0, 0, 0, now.isVisible ? 1 : 0);
    crowd.act(stack, stackPose);
  }

  /** Kolejne chwile jednego podania. */
  private passing(index: number): [atS: number, act: () => void][] {
    const [giver, receiver, following] = this.people.slice(index);
    const between = mixPoint(chestOf(giver), chestOf(receiver), 0.5);
    const gripOf = (person: Actor) => mixPoint(between, chestOf(person), GRIP_M / PASS_M.ahead);
    const startS = index * AT_S.next;
    return [
      [startS, () => {
        this.isGiving = true;
        giver.perform('podaje_kartki');
        giver.hands.right.reach(gripOf(giver), REACH_S);
        giver.lookAt(faceOf(receiver));
        following?.turnTo(almostFacing(following, receiver));
        following?.lookAt(between);
      }],
      [startS + AT_S.receiverReaches, () => {
        receiver.perform('siega_po_kartki');
        receiver.hands.right.reach(gripOf(receiver), REACH_S);
        receiver.lookAt(between);
      }],
      [startS + AT_S.bothHold, () => {
        receiver.perform('trzyma_kartki');
        giver.lookAt(between);
        this.sharedS = 0;
        this.passedAt = between;
      }],
      [startS + AT_S.giverLetsGo, () => {
        this.holder = index + 1;
        this.isGiving = false;
        this.sharedS = null;
        giver.perform('czyta_kartke');
        giver.hands.right.release(DRAW_IN_S);
        giver.lookAt(null);
        receiver.hands.right.release(DRAW_IN_S);
      }],
      [startS + AT_S.receiverTurns, () => {
        // Ostatnia osoba zostaje z resztą pliku i na nią patrzy.
        receiver.turnTo(following ? almostFacing(receiver, following) : receiver.facing);
        receiver.lookAt(following ? faceOf(following) : null);
      }],
      [startS + AT_S.isDrawnIn, () => {
        receiver.holds = true;
      }],
    ];
  }
}

function chestOf({ place: [x, z] }: Actor): Point3 {
  return [x, PASS_M.height, z];
}

function faceOf({ place: [x, z] }: Actor): Point3 {
  return [x, FACE_M, z];
}

function almostFacing(person: Actor, other: Actor): number {
  return turnBetween(towards(person.place, other.place), person.facing, LEFT_TO_SHOULDERS);
}

/** Plik w prawej dłoni tej osoby. Im dalej sięga ona w stronę drugiej, tym bardziej plik jest już ułożony do podania. */
function holdOf(person: Actor, other: Actor, isGiver: boolean): Hold {
  const share = person.hands.right.strength;
  const facing = turnBetween(person.facing, towards(person.place, other.place), share);
  const [x, floorM, z] = person.palm('right');
  // Obie osoby widzą ten sam przechył z przeciwnych stron.
  const roll = (isGiver ? 1 : -1) * PASSED.roll * share;
  return {
    place: new Vector3(...toWorld({ x, z, floorM, facing, scale: 1 }, mixPoint(AT_CHEST.place, PASSED.place, share))),
    turn: new Quaternion().setFromEuler(eulerOf({ yaw: degrees(facing), pitch: mix(AT_CHEST.pitch, 0, share), roll }, new Euler())),
  };
}

/** Plik wygląda tak samo po obrocie o pół koła, więc z dwóch obrotów wybieramy ten, do którego jest bliżej. */
function sameSheet(turn: Quaternion, near: Quaternion): Quaternion {
  const turned = turn.clone().multiply(HALF_TURN);
  return turned.angleTo(near) < turn.angleTo(near) ? turned : turn;
}
