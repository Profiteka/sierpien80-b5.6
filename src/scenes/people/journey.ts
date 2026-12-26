import type { Point2 } from '../solidBuilder.ts';
import { smooth } from './moves.ts';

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
  /** Jak bardzo idzie: 0 to postój, 1 pełny krok. */
  pace: number;
  /** Co robi, gdy nie idzie: 0 to samo co przed drogą, 1 to samo co na jej końcu. */
  settled: number;
}

export const NO_STRIDE: Readonly<Stride> = { x: 0, z: 0, facing: 0, goneM: 0, pace: 0, settled: 0 };

/** Tyle drogi trwa ruszenie z miejsca i zatrzymanie. */
const EASE_M = 0.6;
/** W tej odległości od zakrętu człowiek zaczyna i kończy skręcać. */
const BEND_M = 0.8;
/** Kto zostaje na miejscu, ten tylko przerywa zajęcie i się obraca. Trwa to tyle. */
const SETTLE_S = 0.8;

export class Walk {
  readonly journey: Journey;

  private readonly firstM: number;
  private readonly totalM: number;
  private readonly headings: readonly [number, number];

  constructor(journey: Journey) {
    this.journey = journey;
    const { from, via, to } = journey;
    this.firstM = Math.hypot(via[0] - from[0], via[1] - from[1]);
    const secondM = Math.hypot(to[0] - via[0], to[1] - via[1]);
    this.totalM = this.firstM + secondM;
    const first = this.firstM > 0.01 ? towards(from, via) : towards(via, to);
    this.headings = [first, secondM > 0.01 ? towards(via, to) : first];
  }

  /** Wpisuje do `target` położenie w chwili `timeS`. Nic nie tworzy, bo jest wołane setki razy na klatkę. */
  at(timeS: number, target: Stride): void {
    const { from, via, to, facing, facingAtEnd, departS, paceMS } = this.journey;
    const { firstM, totalM, headings } = this;
    if (totalM === 0) {
      const settled = smooth(0, SETTLE_S, timeS - departS);
      Object.assign(target, NO_STRIDE, { x: from[0], z: from[1], facing: turnBetween(facing, facingAtEnd, settled), settled });
      return;
    }
    const gone = Math.min(totalM, Math.max(0, (timeS - departS) * paceMS));
    const [start, end, share] = gone < firstM ? [from, via, gone / firstM] : [via, to, (gone - firstM) / Math.max(0.001, totalM - firstM)];
    target.x = start[0] + (end[0] - start[0]) * share;
    target.z = start[1] + (end[1] - start[1]) * share;
    const started = smooth(0, EASE_M, gone);
    const finished = smooth(totalM - EASE_M, totalM, gone);
    const heading = turnBetween(headings[0], headings[1], smooth(firstM - BEND_M, firstM + BEND_M, gone));
    target.facing = turnBetween(turnBetween(facing, heading, started), facingAtEnd, finished);
    target.goneM = gone;
    target.pace = started * (1 - finished);
    target.settled = gone > totalM / 2 ? 1 : 0;
  }
}

/** Zwrot postaci w stronę punktu. */
export function towards([x, z]: Point2, [targetX, targetZ]: Point2): number {
  return Math.atan2(targetX - x, targetZ - z);
}

/** Zwrot pośredni między dwoma, liczony krótszą drogą. */
export function turnBetween(from: number, to: number, share: number): number {
  const turn = ((((to - from + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return from + turn * share;
}
