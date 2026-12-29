import { shorterWay } from '../../angles.ts';
import { smooth } from '../../curves.ts';
import type { Point2 } from '../solidBuilder.ts';

/** Droga jednej osoby: skąd, którędy i dokąd idzie. Zwroty w radianach, zero to strona +Z. */
export interface Journey {
  from: Point2;
  via: Point2;
  to: Point2;
  facing: number;
  facingAtEnd: number;
  /** Chwila wyjścia, liczona zegarem marszu. */
  departS: number;
  paceMS: number;
}

/** Położenie osoby w drodze. */
export interface Stride {
  x: number;
  z: number;
  facing: number;
  goneM: number;
  /** Jak szybko idzie: 0 to postój, 1 pełny krok. */
  pace: number;
  /** Co robi, gdy nie idzie: 0 to samo co przed drogą, 1 to samo co na jej końcu. */
  settled: number;
}

export const NO_STRIDE: Readonly<Stride> = { x: 0, z: 0, facing: 0, goneM: 0, pace: 0, settled: 0 };

/** Tyle trwa rozpędzanie się i zwalnianie. */
const RAMP_S = { start: 0.7, stop: 0.9 } as const;
/** Kto rusza albo staje, obraca się przez tyle sekund. */
const TURN_S = 0.8;
/** W tej odległości od zakrętu człowiek zaczyna i kończy skręcać. */
const BEND_M = 0.8;

export class Walk {
  readonly journey: Journey;

  private readonly firstM: number;
  private readonly totalM: number;
  private readonly headings: readonly [number, number];
  /** Szybkość między ruszeniem a zwalnianiem. Na krótkiej drodze nikt nie zdąży się rozpędzić. */
  private readonly speedMS: number;
  private readonly lastsS: number;

  constructor(journey: Journey) {
    this.journey = journey;
    const { from, via, to, paceMS } = journey;
    this.firstM = Math.hypot(via[0] - from[0], via[1] - from[1]);
    const secondM = Math.hypot(to[0] - via[0], to[1] - via[1]);
    this.totalM = this.firstM + secondM;
    const first = this.firstM > 0.01 ? towards(from, via) : towards(via, to);
    this.headings = [first, secondM > 0.01 ? towards(via, to) : first];
    const rampsS = RAMP_S.start + RAMP_S.stop;
    this.speedMS = Math.min(paceMS, this.totalM / (rampsS / 2));
    this.lastsS = this.totalM > 0 ? rampsS / 2 + this.totalM / this.speedMS : TURN_S;
  }

  /**
   * Wpisuje do `target` położenie w chwili `timeS`. Nic nie tworzy, bo jest wołane setki razy na klatkę.
   * @param aheadM o tyle człowiek wyprzedził swoje zwykłe tempo, a gdy liczba jest ujemna, został w tyle
   */
  at(timeS: number, target: Stride, aheadM = 0): void {
    const { from, via, to, facing, facingAtEnd, departS, paceMS } = this.journey;
    const { firstM, totalM, headings, speedMS, lastsS } = this;
    const walkedS = Math.min(lastsS, Math.max(0, timeS - departS));
    const leftS = lastsS - walkedS;
    if (totalM === 0) {
      // Kto zostaje na miejscu, ten tylko przerywa zajęcie i się obraca.
      const settled = smooth(0, TURN_S, walkedS);
      Object.assign(target, NO_STRIDE, { x: from[0], z: from[1], facing: turnBetween(facing, facingAtEnd, settled), settled });
      return;
    }
    const goneM = Math.min(totalM, Math.max(0, goneAfter(walkedS, leftS, speedMS, totalM) + aheadM));
    const [start, end, share] = goneM < firstM ? [from, via, goneM / firstM] : [via, to, (goneM - firstM) / Math.max(0.001, totalM - firstM)];
    target.x = start[0] + (end[0] - start[0]) * share;
    target.z = start[1] + (end[1] - start[1]) * share;
    const heading = turnBetween(headings[0], headings[1], smooth(firstM - BEND_M, firstM + BEND_M, goneM));
    target.facing = turnBetween(turnBetween(facing, heading, smooth(0, TURN_S, walkedS)), facingAtEnd, 1 - smooth(0, TURN_S, leftS));
    target.goneM = goneM;
    target.pace = (smooth(0, RAMP_S.start, walkedS) * smooth(0, RAMP_S.stop, leftS) * speedMS) / paceMS;
    target.settled = goneM > totalM / 2 ? 1 : 0;
  }
}

/** Droga po `walkedS` sekundach, gdy do końca zostało `leftS`. Szybkość rośnie i maleje łagodnie. */
function goneAfter(walkedS: number, leftS: number, speedMS: number, totalM: number): number {
  const { start, stop } = RAMP_S;
  if (walkedS < start) {
    return speedMS * start * rampShare(walkedS / start);
  }
  return leftS < stop ? totalM - speedMS * stop * rampShare(leftS / stop) : speedMS * (walkedS - start / 2);
}

/** Droga przebyta, gdy szybkość rośnie od zera jak `smooth`: na końcu połowa tej, którą dałaby pełna szybkość. */
function rampShare(share: number): number {
  return share ** 3 - share ** 4 / 2;
}

/** Zwrot postaci w stronę punktu. */
export function towards([x, z]: Point2, [targetX, targetZ]: Point2): number {
  return Math.atan2(targetX - x, targetZ - z);
}

/** Zwrot pośredni między dwoma, liczony krótszą drogą. */
export function turnBetween(from: number, to: number, share: number): number {
  return from + shorterWay(to - from) * share;
}
