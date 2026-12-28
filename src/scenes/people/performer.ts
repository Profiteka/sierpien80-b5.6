import { shorterWay } from '../../angles.ts';
import type { Point2 } from '../solidBuilder.ts';
import type { Crowd } from './crowd.ts';
import { type MoveLibrary, type MoveName, MOVES } from './moveLibrary.ts';
import { phaseAt } from './moves.ts';

const BLEND_S = 0.35;
const TURN_DEG_S = 150;
/** Przy większym obrocie człowiek przestępuje z nogi na nogę, zamiast obracać się jak figurka. */
const STEPPING_DEG = 12;
/** Od tego obrotu człowiek stoi już dokładnie tak, jak miał stanąć. */
const SETTLED_DEG = 1.5;

export interface Placement {
  x: number;
  z: number;
  floorM?: number;
  facing: number;
  scale?: number;
}

/** Ruch i chwila, w której się zaczął. Dzięki niej gest zawsze zaczyna się od początku. */
interface Performance {
  move: MoveName;
  sinceS: number;
}

/** Osoba z tłumu, która reaguje: płynnie zmienia ruchy i obraca się w wybraną stronę. */
export class Performer {
  readonly person: number;
  isVisible = true;

  private readonly crowd: Crowd;
  private readonly moves: MoveLibrary;
  private readonly placement: Required<Placement>;
  private wantedMove: MoveName;
  private steppingMove: MoveName = 'drepcze';
  private wantedFacing: number;
  private current: Performance;
  private next: Performance | null = null;
  private share = 0;
  private clockS = 0;

  /** @param offset od 0 do 1, żeby osoby o tym samym ruchu nie poruszały się równo */
  constructor(crowd: Crowd, moves: MoveLibrary, person: number, placement: Placement, move: MoveName, offset = 0) {
    this.crowd = crowd;
    this.moves = moves;
    this.person = person;
    this.placement = { floorM: 0, scale: 1, ...placement };
    this.wantedMove = move;
    this.current = { move, sinceS: -offset * MOVES[move].loop };
    this.wantedFacing = placement.facing;
  }

  /** Miejsce, w którym stoi. */
  get place(): Point2 {
    return [this.placement.x, this.placement.z];
  }

  /** Czy skończył się obracać i jest już cały w wybranym ruchu. */
  get isSettled(): boolean {
    return this.next === null && this.current.move === this.wantedMove && Math.abs(this.missingTurn) < (SETTLED_DEG * Math.PI) / 180;
  }

  /** @param whileTurning ruch na czas większego obrotu. Musi go mieć ten, kto coś wtedy trzyma. */
  perform(move: MoveName, whileTurning: MoveName = 'drepcze'): void {
    this.wantedMove = move;
    this.steppingMove = whileTurning;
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
    this.blend(deltaS, isTurning ? this.steppingMove : this.wantedMove);
    const { x, z, floorM, facing, scale } = this.placement;
    this.crowd.place(this.person, x, floorM, z, facing, this.isVisible ? scale : 0);
    this.crowd.move(this.person, this.poseOf(this.current), this.poseOf(this.next ?? this.current), this.share);
  }

  private get missingTurn(): number {
    return shorterWay(this.wantedFacing - this.placement.facing);
  }

  private turn(deltaS: number): boolean {
    const missing = this.missingTurn;
    const step = (TURN_DEG_S * Math.PI * deltaS) / 180;
    this.placement.facing += Math.min(step, Math.max(-step, missing * Math.min(1, deltaS * 6)));
    return Math.abs(missing) > (STEPPING_DEG * Math.PI) / 180;
  }

  private blend(deltaS: number, wanted: MoveName): void {
    if (this.next === null && wanted !== this.current.move) {
      this.next = { move: wanted, sinceS: this.clockS };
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

  private poseOf({ move, sinceS }: Performance): number {
    return this.moves.at(move, phaseAt(MOVES[move], this.clockS - sinceS, 0));
  }
}
