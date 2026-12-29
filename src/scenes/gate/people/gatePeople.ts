import type { Group } from 'three';
import scena2 from '../../../../content/scena2.json' with { type: 'json' };
import { SeededRandom } from '../../../random.ts';
import { Actor } from '../../people/actor.ts';
import { Crowd, type Figure } from '../../people/crowd.ts';
import { MoveLibrary, MOVES } from '../../people/moveLibrary.ts';
import { phaseAt } from '../../people/moves.ts';
import { dressTownsman, dressTownswoman, dressWorker, seenFromFar } from '../../people/wardrobe.ts';
import type { Point3 } from '../../solidBuilder.ts';
import { createDuskLight } from '../dusk.ts';
import { SPACE } from '../gateSpace.ts';
import { Brother, BROTHER_MOVES } from './brother.ts';
import { BROTHER, CAST } from './cast.ts';
import { arrangeCrowd, type Bystander, distance, PASSERS } from './layout.ts';
import { LEAFLET_MOVES, LeafletChain } from './leafletChain.ts';
import { Speaker, SPEAKER_MOVES } from './speaker.ts';

const { rozmowcy: SPEAKERS, kartki: LEAFLETS } = scena2.ludzie;
/** Postacie w tłumie są ponumerowane w tej kolejności, a po nich idą wszyscy, którzy tylko stoją. */
const BROTHER_AT = SPEAKERS.length;
const PASSERS_AT = BROTHER_AT + 1;
const STACK_AT = PASSERS_AT + PASSERS.length;
const BYSTANDERS_AT = STACK_AT + 1;
/** Do tych odległości od gracza postacie są szczegółowe i średnio szczegółowe. Dalej mają około stu trójkątów. */
const DETAIL_M = { near: 3.6, middle: 8.5 } as const;
const SHADE = { kind: 'contact', color: '#1c1438', strength: 0.55 } as const;

/** Wszyscy ludzie pod bramą. Rozmówcy, brat i podający kartki reagują, a reszta tłumu czeka, rozmawia i patrzy na bramę. */
export class GatePeople {
  readonly speakers: readonly Speaker[];
  readonly brother: Brother;

  private readonly crowd: Crowd;
  private readonly moves: MoveLibrary;
  private readonly bystanders: readonly { person: number; look: Bystander; offset: number }[];
  private readonly passers: readonly Actor[];
  private readonly leaflets: LeafletChain;
  private clockS = 0;

  constructor() {
    const random = new SeededRandom(16);
    const bystanders = arrangeCrowd();
    const figures: Figure[] = [
      ...SPEAKERS.map(({ id }) => CAST[id]),
      BROTHER,
      ...PASSERS.map(({ id }) => CAST[id]),
      { pieces: ['kartki'], detail: 'near' },
      ...bystanders.map((look) => dress(random, look)),
    ];
    this.moves = new MoveLibrary([
      ...SPEAKER_MOVES,
      ...BROTHER_MOVES,
      ...LEAFLET_MOVES,
      ...[...PASSERS, ...bystanders].map(({ move }) => move),
    ]);
    // Aktorami są wszyscy sprzed tłumu, który tylko stoi: rozmówcy, brat, ludzie z kartkami i sam plik kartek.
    const actors = Array.from({ length: BYSTANDERS_AT }, (_, person) => person);
    this.crowd = new Crowd(figures, this.moves, { light: createDuskLight(), isPatterned: true, shadow: SHADE, actors });
    this.speakers = SPEAKERS.map((speaker, person) => new Speaker(this.crowd, this.moves, person, speaker));
    this.brother = new Brother(this.crowd, this.moves, BROTHER_AT);
    this.passers = this.createPassers();
    this.leaflets = this.createLeaflets();
    this.bystanders = bystanders.map((look, index) => {
      const person = BYSTANDERS_AT + index;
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

  /** Stawia na miejscach ludzi z kartkami. Wywołaj, gdy obraz jest ciemny. */
  bringLeaflets(): void {
    this.passers.forEach((passer) => {
      passer.isVisible = true;
    });
  }

  /** Kartki zaczynają iść z rąk do rąk. */
  passLeaflets(): void {
    this.leaflets.start();
  }

  /**
   * Zwraca miejsce, w którym kartki właśnie zmieniły właściciela.
   * @param playersEyes oczy gracza: patrzą na nie ci, którzy z nim rozmawiają
   * @param parcel środek paczki w dłoni gracza
   */
  update(deltaS: number, playersEyes: Point3, parcel: Point3): Point3 | null {
    const { crowd, moves, leaflets } = this;
    this.clockS += deltaS;
    for (const { person, look: { move }, offset } of this.bystanders) {
      crowd.move(person, moves.at(move, phaseAt(MOVES[move], this.clockS, offset)));
    }
    const passedAt = leaflets.direct(deltaS);
    // Ludzie, którzy podają sobie kartki, patrzą na siebie, a nie na gracza.
    this.speakers.forEach((speaker) => speaker.update(deltaS, leaflets.isPassing ? null : playersEyes));
    this.brother.update(deltaS, playersEyes, parcel);
    this.passers.forEach((passer) => passer.update(deltaS));
    leaflets.update();
    crowd.commit();
    return passedAt;
  }

  dispose(): void {
    this.crowd.dispose();
    this.moves.texture.dispose();
  }

  private createPassers(): Actor[] {
    return PASSERS.map(({ place: [x, z], move }, index) => {
      const facing = z < SPACE.brama.z_m ? 0 : Math.PI;
      const passer = new Actor(this.crowd, this.moves, PASSERS_AT + index, { x, z, facing }, move, index * 0.3);
      passer.isVisible = false;
      return passer;
    });
  }

  private createLeaflets(): LeafletChain {
    const actors = new Map([
      ...SPEAKERS.map(({ id }, index) => [id, this.speakers[index].actor] as const),
      ...PASSERS.map(({ id }, index) => [id, this.passers[index]] as const),
    ]);
    return new LeafletChain(this.crowd, LEAFLETS.lancuch.map(({ id }) => actors.get(id)!), STACK_AT);
  }
}

function dress(random: SeededRandom, { side, x, z }: Bystander): Figure {
  const away = Math.min(...Object.values(SPACE.miejsca_gracza).map(({ x_m, z_m }) => distance([x, z], [x_m, z_m])));
  const detail = away < DETAIL_M.near ? 'near' : 'middle';
  const person =
    side === 'stocznia' ? dressWorker(random, detail) : random.between(0, 1) < 0.5 ? dressTownsman(random, detail) : dressTownswoman(random, detail);
  return away < DETAIL_M.middle ? person : seenFromFar(person);
}
