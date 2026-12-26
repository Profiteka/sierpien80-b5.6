import type { Group } from '@iwsdk/core';
import scena2 from '../../../../content/scena2.json' with { type: 'json' };
import { SeededRandom } from '../../../random.ts';
import { Crowd, type Figure } from '../../people/crowd.ts';
import { MoveLibrary, MOVES } from '../../people/moveLibrary.ts';
import { phaseAt } from '../../people/moves.ts';
import { dressTownsman, dressTownswoman, dressWorker, seenFromFar } from '../../people/wardrobe.ts';
import { createDuskLight } from '../dusk.ts';
import { SPACE } from '../gateSpace.ts';
import { Brother, BROTHER_MOVES } from './brother.ts';
import { BROTHER, CAST } from './cast.ts';
import { arrangeCrowd, type Bystander, distance } from './layout.ts';
import { Speaker, SPEAKER_MOVES } from './speaker.ts';

const { rozmowcy: SPEAKERS } = scena2.ludzie;
/** Do tych odległości od gracza postacie są szczegółowe i średnio szczegółowe. Dalej mają około stu trójkątów. */
const DETAIL_M = { near: 3.6, middle: 8.5 } as const;
const SHADE = { kind: 'contact', color: '#1c1438', strength: 0.55 } as const;

/** Wszyscy ludzie pod bramą. Rozmówcy i brat reagują, a reszta tłumu czeka, rozmawia i patrzy na bramę. */
export class GatePeople {
  readonly speakers: readonly Speaker[];
  readonly brother: Brother;

  private readonly crowd: Crowd;
  private readonly moves: MoveLibrary;
  private readonly bystanders: readonly { person: number; look: Bystander; offset: number }[];
  private clockS = 0;

  constructor() {
    const random = new SeededRandom(16);
    const crowd = arrangeCrowd();
    const brother = SPEAKERS.length;
    const figures: Figure[] = [...SPEAKERS.map(({ id }) => CAST[id]), BROTHER, ...crowd.map((look) => dress(random, look))];
    this.moves = new MoveLibrary([...SPEAKER_MOVES, ...BROTHER_MOVES, ...crowd.map(({ move }) => move)]);
    this.crowd = new Crowd(figures, this.moves, { light: createDuskLight(), isPatterned: true, shadow: SHADE });
    this.speakers = SPEAKERS.map((speaker, person) => new Speaker(this.crowd, this.moves, person, speaker));
    this.brother = new Brother(this.crowd, this.moves, brother);
    this.bystanders = crowd.map((look, index) => {
      const person = brother + 1 + index;
      this.crowd.place(person, look.x, 0, look.z, look.facing, random.between(0.94, 1.05));
      return { person, look, offset: random.between(0, 1) };
    });
  }

  get object(): Group {
    return this.crowd.object;
  }

  /** Stoczniowiec za kratą, który stoi najbliżej środka bramy. */
  get middleWorker(): Speaker {
    const workers = this.speakers.filter(({ kind }) => kind === 'stoczniowiec');
    return workers.reduce((middle, worker) => (Math.abs(worker.place[0]) < Math.abs(middle.place[0]) ? worker : middle));
  }

  update(deltaS: number): void {
    const { crowd, moves } = this;
    this.clockS += deltaS;
    for (const { person, look: { move }, offset } of this.bystanders) {
      crowd.move(person, moves.at(move, phaseAt(MOVES[move], this.clockS, offset)));
    }
    this.speakers.forEach((speaker) => speaker.update(deltaS));
    this.brother.update(deltaS);
    crowd.commit();
  }

  dispose(): void {
    this.crowd.dispose();
    this.moves.texture.dispose();
  }
}

function dress(random: SeededRandom, { side, x, z }: Bystander): Figure {
  const away = Math.min(...Object.values(SPACE.miejsca_gracza).map(({ x_m, z_m }) => distance([x, z], [x_m, z_m])));
  const detail = away < DETAIL_M.near ? 'near' : 'middle';
  const person =
    side === 'stocznia' ? dressWorker(random, detail) : random.between(0, 1) < 0.5 ? dressTownsman(random, detail) : dressTownswoman(random, detail);
  return away < DETAIL_M.middle ? person : seenFromFar(person);
}
