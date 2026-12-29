import scena2 from '../../../../content/scena2.json' with { type: 'json' };
import { mix, smooth } from '../../../curves.ts';
import { Actor } from '../../people/actor.ts';
import type { Crowd } from '../../people/crowd.ts';
import type { Gait } from '../../people/gait.ts';
import { NO_STRIDE, type Stride, towards, Walk } from '../../people/journey.ts';
import type { MoveLibrary, MoveName } from '../../people/moveLibrary.ts';
import type { Point2, Point3 } from '../../solidBuilder.ts';
import { SPACE } from '../gateSpace.ts';

const { droga: ROUTE, tempo_m_s: PACE_M_S } = scena2.ludzie.brat;
const [FROM, VIA, TO] = ROUTE.map(([x, z]): Point2 => [x, z]);
/** Idzie szybko, bo ktoś na niego czeka. */
const GAIT: Gait = { strideM: 1.54, arms: 1.1, leanDeg: 4, sway: 1.05 };
/** Wychodzi z głębi stoczni już w marszu. */
const ALREADY_WALKS_S = 1;
/** Zauważa gracza i macha mu w drodze, od tej do tej sekundy. */
const WAVES_S = { from: 0.7, to: 3.6 } as const;
/** Paczka dociera do jego dłoni, palce się na niej zamykają i dopiero wtedy przyciąga ją do siebie. */
const TAKES_S = { grabs: 0.35, drawsIn: 0.6 } as const;
/** Tyle patrzy na paczkę, zanim znów podniesie wzrok, i wtedy kiwa głową. */
const THANKS_S = { looksUp: 1.1, nodFrom: 1.7, nodTo: 2.4 } as const;
const NOD_M = 0.45;

export const BROTHER_MOVES: readonly MoveName[] = ['stoi', 'macha', 'siega', 'trzyma_paczke'];

/** Miejsce za kratą, w którym brat staje i rozmawia. */
export const BROTHER_PLACE = TO;
/** Miejsce, w które brat wyciąga dłoń między prętami. */
export const HANDOVER: Point3 = [TO[0], 1.15, SPACE.brama.z_m + 0.21];
/** Tak blisko brata trzeba wsunąć paczkę między pręty. Wystarczy też położyć ją na jego dłoni. */
const REACH_M = { aside: 0.55, low: 0.4, high: 1.9, beforeBars: 0.12, toHand: 0.2 } as const;
/** Gdy paczka jest blisko, dłoń wychodzi jej naprzeciw, ale tylko o tyle. */
const MEETS = { withinM: 0.75, aside: 0.16, down: 0.2, up: 0.14, ahead: 0.08, palmBelowM: 0.075, reachS: 0.5 } as const;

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
  private readonly actor: Actor;
  private readonly walk = new Walk({
    from: FROM, via: VIA, to: TO,
    facing: towards(FROM, VIA), facingAtEnd: 0, departS: 0, paceMS: PACE_M_S,
  });
  private readonly stride: Stride = { ...NO_STRIDE };
  private walkedS: number | null = null;
  private isWaving = false;
  private isAtBars = false;
  /** Od ilu sekund ma paczkę. */
  private tookS: number | null = null;

  constructor(crowd: Crowd, moves: MoveLibrary, person: number) {
    this.crowd = crowd;
    this.actor = new Actor(crowd, moves, person, { x: FROM[0], z: FROM[1] }, 'stoi');
    this.actor.isVisible = false;
  }

  /** Brat pojawia się w głębi stoczni i idzie do kraty. */
  approach(): void {
    this.walkedS ??= ALREADY_WALKS_S;
    this.actor.isVisible = true;
  }

  /** Czy stoi przy kracie i wyciąga rękę. */
  get isReaching(): boolean {
    return this.isAtBars && this.tookS === null && this.actor.isSettled;
  }

  takeParcel(): void {
    this.tookS ??= 0;
  }

  /** Czy paczka jest już widoczna w jego dłoni, więc ta z dłoni gracza może zniknąć. */
  get showsParcel(): boolean {
    return this.actor.holds;
  }

  highlight(strength: number): void {
    this.crowd.highlight(this.actor.person, strength);
  }

  /** @param parcel środek paczki, którą trzyma gracz */
  update(deltaS: number, playersEyes: Point3, parcel: Point3): void {
    const { actor } = this;
    if (this.walkedS !== null) {
      actor.lookAt(playersEyes);
      if (!this.isAtBars) {
        this.walkedS += deltaS;
        this.stepTowardsBars(this.walkedS);
      } else if (this.tookS === null) {
        this.meetParcel(parcel);
      } else {
        this.tookS += deltaS;
        this.drawParcelIn(this.tookS, playersEyes);
      }
    }
    actor.update(deltaS);
  }

  private stepTowardsBars(walkedS: number): void {
    const { actor, walk, stride } = this;
    walk.at(walkedS, stride);
    const sinceS = walkedS - ALREADY_WALKS_S;
    const isWaving = sinceS > WAVES_S.from && sinceS < WAVES_S.to;
    if (isWaving !== this.isWaving) {
      actor.gestureWith(isWaving ? 'macha' : null);
      this.isWaving = isWaving;
    }
    if (stride.settled === 1 && stride.pace === 0) {
      this.isAtBars = true;
      actor.perform('siega');
    } else {
      actor.walkTo(stride, GAIT);
    }
  }

  /** Dłoń podąża za paczką, którą gracz podsuwa do kraty. */
  private meetParcel([x, y, z]: Point3): void {
    const { right } = this.actor.hands;
    const [handX, handY, handZ] = HANDOVER;
    const { withinM, aside, down, up, ahead, palmBelowM, reachS } = MEETS;
    if (Math.hypot(x - handX, y - handY, z - handZ) < withinM) {
      right.reach([
        handX + clamp(x - handX, -aside, aside),
        handY - palmBelowM + clamp(y - handY, -down, up),
        handZ - 0.04 + clamp(z - handZ, 0, ahead),
      ], reachS);
    } else {
      right.release(reachS);
    }
  }

  private drawParcelIn(tookS: number, [eyesX, eyesY, eyesZ]: Point3): void {
    const { actor } = this;
    actor.hands.right.release(TAKES_S.grabs);
    actor.holds = tookS > TAKES_S.grabs;
    if (tookS > TAKES_S.drawsIn) {
      actor.perform('trzyma_paczke');
    }
    const { looksUp, nodFrom, nodTo } = THANKS_S;
    const middle = mix(nodFrom, nodTo, 0.45);
    const nod = smooth(nodFrom, middle, tookS) * (1 - smooth(middle, nodTo, tookS));
    actor.lookAt(tookS < looksUp ? HANDOVER : [eyesX, eyesY - NOD_M * nod, eyesZ]);
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
