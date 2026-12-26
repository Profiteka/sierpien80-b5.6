import type { Stride } from '../../people/journey.ts';
import type { Point2 } from '../../solidBuilder.ts';
import type { Route } from './choreography.ts';

/** Połowa odstępu między pasem „tam” i „z powrotem”, czyli promień zawracania. */
const TURN_RADIUS_M = 1.3;

/**
 * Droga tam i z powrotem: dwa równoległe pasy połączone łukami. Człowiek z długą belką zawraca po łuku,
 * zamiast obracać się w miejscu.
 */
export class Patrol {
  private readonly from: Point2;
  private readonly heading: number;
  private readonly laneM: number;
  private readonly loopM: number;
  private readonly paceMS: number;
  private readonly startM: number;

  /** @param offset od 0 do 1: miejsce na trasie, w którym człowiek zaczyna */
  constructor({ from, to }: Route, paceMS: number, offset: number) {
    this.from = from;
    this.heading = Math.atan2(to[0] - from[0], to[1] - from[1]);
    this.laneM = Math.hypot(to[0] - from[0], to[1] - from[1]);
    this.loopM = 2 * this.laneM + 2 * Math.PI * TURN_RADIUS_M;
    this.paceMS = paceMS;
    this.startM = offset * this.loopM;
  }

  at(clockS: number, target: Stride): void {
    const { laneM, loopM, heading, from } = this;
    const gone = (this.startM + clockS * this.paceMS) % loopM;
    const isReturning = gone >= loopM / 2;
    const half = gone % (loopM / 2);
    // Najpierw prosty pas, potem pół okręgu. Droga powrotna jest taka sama, tylko obrócona.
    const turned = Math.max(0, half - laneM) / TURN_RADIUS_M;
    const ahead = Math.min(half, laneM) + TURN_RADIUS_M * Math.sin(turned) - laneM / 2;
    const aside = -TURN_RADIUS_M * Math.cos(turned);
    const side = isReturning ? -1 : 1;
    const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
    target.x = from[0] + (laneM / 2 + side * ahead) * sin + side * aside * cos;
    target.z = from[1] + (laneM / 2 + side * ahead) * cos - side * aside * sin;
    target.facing = heading + turned + (isReturning ? Math.PI : 0);
    target.goneM = gone;
    target.pace = 1;
    target.settled = 0;
  }
}
