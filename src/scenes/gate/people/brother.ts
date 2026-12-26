import scena2 from '../../../../content/scena2.json' with { type: 'json' };
import type { Crowd } from '../../people/crowd.ts';
import { NO_STRIDE, type Stride, towards, Walk } from '../../people/journey.ts';
import { type MoveLibrary, type MoveName, MOVES } from '../../people/moveLibrary.ts';
import { phaseAt } from '../../people/moves.ts';
import { Performer } from '../../people/performer.ts';
import type { Point2, Point3 } from '../../solidBuilder.ts';
import { SPACE } from '../gateSpace.ts';

const { droga: ROUTE, tempo_m_s: PACE_M_S } = scena2.ludzie.brat;
const [FROM, VIA, TO] = ROUTE.map(([x, z]): Point2 => [x, z]);
/** Tyle macha przy kracie, zanim sięgnie po paczkę. */
const WAVES_S = 1.6;
/** Tyle trzyma paczkę między prętami, zanim przyciągnie ją do siebie. */
const HOLDS_S = 0.9;

export const BROTHER_MOVES: readonly MoveName[] = ['idzie_machajac', 'macha', 'siega', 'siega_z_paczka', 'trzyma_paczke', 'drepcze'];

/** Miejsce za kratą, w którym brat staje i rozmawia. */
export const BROTHER_PLACE = TO;
/** Miejsce, w które brat wyciąga dłoń między prętami. */
export const HANDOVER: Point3 = [TO[0], 1.15, SPACE.brama.z_m + 0.21];
/** Tak blisko brata trzeba wsunąć paczkę między pręty. Wystarczy też położyć ją na jego dłoni. */
const REACH_M = { aside: 0.55, low: 0.4, high: 1.9, beforeBars: 0.12, toHand: 0.2 } as const;

/** Czy brat dosięgnie paczki, która jest w tym miejscu. */
export function canReach({ x, y, z }: { x: number; y: number; z: number }): boolean {
  const [handX, handY, handZ] = HANDOVER;
  const isBetweenBars =
    z < SPACE.brama.z_m + REACH_M.beforeBars && Math.abs(x - handX) < REACH_M.aside && y > REACH_M.low && y < REACH_M.high;
  return isBetweenBars || Math.hypot(x - handX, y - handY, z - handZ) < REACH_M.toHand;
}

/** Brat Jan: wychodzi z głębi stoczni, macha, sięga przez kratę i zabiera paczkę. */
export class Brother {
  private readonly crowd: Crowd;
  private readonly moves: MoveLibrary;
  private readonly person: number;
  private readonly walk = new Walk({
    from: FROM, via: VIA, to: TO,
    facing: towards(FROM, VIA), facingAtEnd: 0, departS: 0, paceMS: PACE_M_S,
  });
  private readonly stride: Stride = { ...NO_STRIDE };
  private performer: Performer | null = null;
  private walkedS: number | null = null;
  private atBarsS = 0;
  private hasParcelS: number | null = null;

  constructor(crowd: Crowd, moves: MoveLibrary, person: number) {
    this.crowd = crowd;
    this.moves = moves;
    this.person = person;
    crowd.place(person, FROM[0], 0, FROM[1], 0, 0);
  }

  /** Brat pojawia się w głębi stoczni i idzie do kraty. */
  approach(): void {
    this.walkedS ??= 0;
  }

  /** Czy stoi przy kracie i wyciąga rękę. */
  get isReaching(): boolean {
    return this.performer !== null && this.atBarsS > WAVES_S && this.hasParcelS === null;
  }

  takeParcel(): void {
    this.hasParcelS ??= 0;
  }

  /** Czy paczka jest już widoczna w jego dłoni, więc ta z dłoni gracza może zniknąć. */
  get showsParcel(): boolean {
    return this.hasParcelS !== null && this.hasParcelS > 0.4;
  }

  highlight(strength: number): void {
    this.crowd.highlight(this.person, strength);
  }

  update(deltaS: number): void {
    if (this.walkedS === null) {
      return;
    }
    this.walkedS += deltaS;
    if (this.performer) {
      this.actAtBars(this.performer, deltaS);
    } else {
      this.stepTowardsBars(this.walkedS);
    }
  }

  private stepTowardsBars(walkedS: number): void {
    const { crowd, moves, person, stride } = this;
    this.walk.at(walkedS, stride);
    crowd.place(person, stride.x, 0, stride.z, stride.facing);
    const waving = phaseAt(MOVES.macha, walkedS, 0);
    crowd.move(person, moves.at('macha', waving), moves.at('idzie_machajac', (stride.goneM / MOVES.idzie_machajac.loop) % 1), stride.pace);
    if (stride.settled === 1 && stride.pace < 0.02) {
      this.performer = new Performer(crowd, moves, person, { x: TO[0], z: TO[1], facing: 0 }, 'macha', waving);
    }
  }

  private actAtBars(performer: Performer, deltaS: number): void {
    this.atBarsS += deltaS;
    if (this.hasParcelS !== null) {
      this.hasParcelS += deltaS;
      performer.perform(this.hasParcelS < HOLDS_S ? 'siega_z_paczka' : 'trzyma_paczke');
    } else if (this.atBarsS > WAVES_S) {
      performer.perform('siega');
    }
    performer.update(deltaS);
  }
}
