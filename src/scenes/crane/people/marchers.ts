import type { Group } from 'three';
import { smooth } from '../../../curves.ts';
import { SeededRandom } from '../../../random.ts';
import { Crowd, type Figure } from '../../people/crowd.ts';
import { NO_STRIDE, type Stride } from '../../people/journey.ts';
import { type MoveLibrary, MOVES } from '../../people/moveLibrary.ts';
import { dressWorker, seenFromFar } from '../../people/wardrobe.ts';
import { fillSquare } from './choreography.ts';
import { yardLighting } from './lighting.ts';
import { formProcession, Marcher } from './procession.ts';

/** Kto rusza dalej od żurawia niż tyle, ten ma prostszą bryłę. Pochód się oddala, więc z bliska nikt jej nie zobaczy. */
const PLAIN_BEYOND_M = 42;

/** Pochód: kilkaset osób idących drogą do bramy. */
export class Procession {
  private readonly crowd: Crowd;
  private readonly moves: MoveLibrary;
  private readonly marchers = formProcession().map((plan) => new Marcher(plan));
  private readonly stride: Stride = { ...NO_STRIDE };

  constructor(moves: MoveLibrary) {
    this.moves = moves;
    const random = new SeededRandom(4);
    const figures = this.marchers.map(({ plan: { journey: { from } } }): Figure => {
      const figure = dressWorker(random, 'distant');
      return Math.hypot(...from) > PLAIN_BEYOND_M ? seenFromFar(figure) : figure;
    });
    this.crowd = new Crowd(figures, moves, yardLighting());
  }

  get object(): Group {
    return this.crowd.object;
  }

  update(clockS: number, walkS: number): void {
    const { crowd, moves, stride } = this;
    this.marchers.forEach((marcher, person) => {
      const { rest, step, scale, offset } = marcher.plan;
      marcher.at(walkS, stride);
      crowd.place(person, stride.x, 0, stride.z, stride.facing, scale);
      crowd.move(
        person,
        moves.at(rest, (clockS / MOVES[rest].loop + offset) % 1),
        moves.at(step, (stride.goneM / (MOVES[step].loop * scale) + offset) % 1),
        stride.pace,
      );
    });
    crowd.commit();
  }

  dispose(): void {
    this.crowd.dispose();
  }
}

/** Człowiek na placu wyrasta przez tyle sekund. Z prawie dwustu metrów widać tylko, że tłum gęstnieje. */
const APPEAR_S = 2;

/** Tłum na placu przy bramie. Stoi w miejscu i robi się coraz większy. */
export class SquareCrowd {
  private readonly crowd: Crowd;
  private readonly people = fillSquare();
  private readonly heights: readonly number[];
  private readonly isStanding: boolean[] = [];

  constructor(moves: MoveLibrary) {
    const random = new SeededRandom(5);
    this.heights = this.people.map(() => random.between(0.94, 1.07));
    const figures = this.people.map((): Figure => ({ ...dressWorker(random, 'distant'), pieces: ['z_bardzo_daleka'] }));
    // Cieni z tej odległości nie widać.
    const { shadow: _, ...lighting } = yardLighting();
    this.crowd = new Crowd(figures, moves, lighting);
    this.people.forEach((_person, index) => this.crowd.move(index, moves.at('stoi', random.between(0, 1))));
  }

  get object(): Group {
    return this.crowd.object;
  }

  update(walkS: number): void {
    this.people.forEach(({ place: [x, z], appearsS }, person) => {
      if (!this.isStanding[person] && walkS > appearsS) {
        const grown = smooth(appearsS, appearsS + APPEAR_S, walkS);
        this.crowd.place(person, x, 0, z, Math.PI, this.heights[person] * grown);
        this.isStanding[person] = grown === 1;
      }
    });
    this.crowd.commit();
  }

  dispose(): void {
    this.crowd.dispose();
  }
}
