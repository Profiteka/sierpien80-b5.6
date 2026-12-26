import type { Group } from '@iwsdk/core';
import { SeededRandom } from '../../../random.ts';
import { Crowd, type Figure } from '../../people/crowd.ts';
import { NO_STRIDE, type Stride, Walk } from '../../people/journey.ts';
import { type MoveLibrary, MOVES } from '../../people/moveLibrary.ts';
import { smooth } from '../../people/moves.ts';
import { dressWorker } from '../../people/wardrobe.ts';
import { fillSquare, formProcession } from './choreography.ts';
import { yardLighting } from './lighting.ts';

/** Kto rusza dalej od żurawia niż tyle, ten ma prostszą bryłę. Pochód się oddala, więc z bliska nikt jej nie zobaczy. */
const PLAIN_BEYOND_M = 42;

/** Pochód: kilkaset osób idących drogą do bramy. */
export class Procession {
  private readonly crowd: Crowd;
  private readonly moves: MoveLibrary;
  private readonly walks = formProcession().map((journey) => new Walk(journey));
  private readonly offsets: readonly number[];
  private readonly stride: Stride = { ...NO_STRIDE };

  constructor(moves: MoveLibrary) {
    this.moves = moves;
    const random = new SeededRandom(4);
    this.offsets = this.walks.map(() => random.between(0, 1));
    const figures = this.walks.map(({ journey: { from } }): Figure => {
      const figure = dressWorker(random, 'distant');
      return Math.hypot(...from) > PLAIN_BEYOND_M ? { ...figure, pieces: ['z_daleka'] } : figure;
    });
    this.crowd = new Crowd(figures, moves, yardLighting());
  }

  get object(): Group {
    return this.crowd.object;
  }

  update(clockS: number, walkS: number): void {
    const { crowd, moves, stride, offsets } = this;
    this.walks.forEach((walk, person) => {
      walk.at(walkS, stride);
      crowd.place(person, stride.x, 0, stride.z, stride.facing);
      crowd.move(
        person,
        moves.at('stoi', (clockS / MOVES.stoi.loop + offsets[person]) % 1),
        moves.at('idzie', (stride.goneM / MOVES.idzie.loop + offsets[person]) % 1),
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
