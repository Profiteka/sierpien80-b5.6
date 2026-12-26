import type { Crowd } from './crowd.ts';
import { turnBetween } from './journey.ts';
import { type MoveLibrary, type MoveName, MOVES } from './moveLibrary.ts';
import { phaseAt } from './moves.ts';

const BLEND_S = 0.35;
const TURN_DEG_S = 150;
/** Przy większym obrocie człowiek przestępuje z nogi na nogę, zamiast obracać się jak figurka. */
const STEPPING_DEG = 12;

export interface Placement {
  x: number;
  z: number;
  floorM?: number;
  facing: number;
  scale?: number;
}

/** Osoba z tłumu, która reaguje: płynnie zmienia ruchy i obraca się w wybraną stronę. */
export class Performer {
  readonly person: number;

  private readonly crowd: Crowd;
  private readonly moves: MoveLibrary;
  private readonly placement: Required<Placement>;
  private readonly offset: number;
  private wantedMove: MoveName;
  private wantedFacing: number;
  private current: MoveName;
  private next: MoveName | null = null;
  private share = 0;
  private clockS = 0;

  /** @param offset od 0 do 1, żeby osoby o tym samym ruchu nie poruszały się równo */
  constructor(crowd: Crowd, moves: MoveLibrary, person: number, placement: Placement, move: MoveName, offset = 0) {
    this.crowd = crowd;
    this.moves = moves;
    this.person = person;
    this.placement = { floorM: 0, scale: 1, ...placement };
    this.offset = offset;
    this.wantedMove = move;
    this.current = move;
    this.wantedFacing = placement.facing;
  }

  perform(move: MoveName): void {
    this.wantedMove = move;
  }

  turnTo(facing: number): void {
    this.wantedFacing = facing;
  }

  /** Przestawia bez kroków. Do chodzenia, gdy położenie wylicza ktoś inny. */
  moveTo(x: number, z: number, facing: number): void {
    Object.assign(this.placement, { x, z, facing });
    this.wantedFacing = facing;
  }

  update(deltaS: number): void {
    this.clockS += deltaS;
    const isTurning = this.turn(deltaS);
    this.blend(deltaS, isTurning ? 'drepcze' : this.wantedMove);
    const { x, z, floorM, facing, scale } = this.placement;
    this.crowd.place(this.person, x, floorM, z, facing, scale);
    this.crowd.move(this.person, this.poseOf(this.current), this.poseOf(this.next ?? this.current), this.share);
  }

  private turn(deltaS: number): boolean {
    const { placement } = this;
    const missing = turnBetween(0, this.wantedFacing - placement.facing, 1);
    const step = (TURN_DEG_S * Math.PI * deltaS) / 180;
    placement.facing += Math.min(step, Math.max(-step, missing * Math.min(1, deltaS * 6)));
    return Math.abs(missing) > (STEPPING_DEG * Math.PI) / 180;
  }

  private blend(deltaS: number, wanted: MoveName): void {
    if (this.next === null && wanted !== this.current) {
      this.next = wanted;
    }
    if (this.next !== null) {
      this.share += deltaS / BLEND_S;
      if (this.share >= 1) {
        this.current = this.next;
        this.next = null;
        this.share = 0;
      }
    }
  }

  private poseOf(move: MoveName): number {
    return this.moves.at(move, phaseAt(MOVES[move], this.clockS, this.offset));
  }
}
