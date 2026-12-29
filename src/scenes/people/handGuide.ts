import { mix, mixPoint, smooth } from '../../curves.ts';
import type { Point3 } from '../solidBuilder.ts';

/** Jak szybko dłoń dogania cel, który się przesunął. */
const FOLLOWS_PER_S = 7;

/** Prowadzi jedną dłoń aktora do miejsca w scenie, na przykład do kartek w cudzej ręce, a potem oddaje ją ruchowi. */
export class HandGuide {
  private goal: Point3 | null = null;
  private point: Point3 = [0, 0, 0];
  private path = { from: 0, to: 0, lastsS: 1, passedS: 0 };

  /** Czy dłonią rządzi tylko ruch. */
  get isFree(): boolean {
    return this.goal === null;
  }

  /** Miejsce w scenie, do którego dłoń teraz zmierza. */
  get target(): Point3 {
    return this.point;
  }

  /** Od 0 do 1: jak bardzo dłoń jest już u celu. */
  get strength(): number {
    const { from, to, lastsS, passedS } = this.path;
    return mix(from, to, smooth(0, lastsS, passedS));
  }

  /** Dłoń dochodzi do celu w podanym czasie. Cel może się ruszać: wtedy wystarczy podawać go w każdej klatce. */
  reach(goal: Point3, seconds: number): void {
    if (this.goal === null) {
      this.point = goal;
    }
    this.goal = goal;
    if (this.path.to === 0) {
      this.path = { from: this.strength, to: 1, lastsS: seconds, passedS: 0 };
    }
  }

  release(seconds: number): void {
    if (this.path.to === 1) {
      this.path = { from: this.strength, to: 0, lastsS: seconds, passedS: 0 };
    }
  }

  update(deltaS: number): void {
    const { goal, path } = this;
    path.passedS += deltaS;
    if (goal) {
      this.point = mixPoint(this.point, goal, 1 - Math.exp(-FOLLOWS_PER_S * deltaS));
      this.goal = path.to === 0 && path.passedS >= path.lastsS ? null : goal;
    }
  }
}
