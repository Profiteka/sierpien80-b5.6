import { radians, shorterWay } from '../angles.ts';

/** Tabliczka rusza po takim odchyleniu wzroku i staje, gdy go prawie dogoni. */
const START = radians(28);
const STOP = radians(2);
const CATCH_UP_PER_S = 4.5;

/**
 * Kierunek tabliczki, która podąża za wzrokiem. Stoi w miejscu, gdy gracz tylko się rozgląda, a rusza
 * dopiero wtedy, gdy wzrok odejdzie daleko. Dzięki temu nie jest przyklejona do głowy.
 */
export class GazeFollower {
  private currentYaw = 0;
  private isMoving = false;

  get yaw(): number {
    return this.currentYaw;
  }

  jumpTo(yaw: number): void {
    this.currentYaw = yaw;
    this.isMoving = false;
  }

  update(deltaS: number, wantedYaw: number): void {
    const missing = shorterWay(wantedYaw - this.currentYaw);
    this.isMoving = Math.abs(missing) > (this.isMoving ? STOP : START);
    if (this.isMoving) {
      this.currentYaw += missing * Math.min(1, deltaS * CATCH_UP_PER_S);
    }
  }
}
