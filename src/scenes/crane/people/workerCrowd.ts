import { Group } from 'three';
import scena1 from '../../../../content/scena1.json' with { type: 'json' };
import { SeededRandom } from '../../../random.ts';
import { Actor } from '../../people/actor.ts';
import { Crowd, type Figure } from '../../people/crowd.ts';
import { NO_STRIDE, type Stride, Walk } from '../../people/journey.ts';
import { type MoveLibrary, type MoveName, MOVES } from '../../people/moveLibrary.ts';
import { phaseAt } from '../../people/moves.ts';
import { PROPS } from '../../people/props.ts';
import { EVERYDAY_STEPS } from '../../people/walks.ts';
import { dressWorker } from '../../people/wardrobe.ts';
import type { Point2 } from '../../solidBuilder.ts';
import { CAB, type CraneCommand } from '../craneState.ts';
import { bendAround } from '../yard/obstacles.ts';
import type { Worker } from './choreography.ts';
import { yardLighting } from './lighting.ts';
import { Patrol } from './patrol.ts';
import { SignalRing } from './signalRing.ts';

const { x_m: SIGNAL_X, z_m: SIGNAL_Z, wzrost_wzgledem_innych: SIGNAL_SCALE } = scena1.ludzie.sygnalista;

/** Sygnalista ma białe rękawice i biały kask, żeby z góry było widać, co pokazuje. */
export const SIGNALMAN: Figure = {
  pieces: ['bluza_robocza', 'kask', 'rekawice'],
  detail: 'middle',
  outfit: { skin: '#d9a889', hair: '#4a3425', hat: '#fbf7ec', top: '#f6f2e8', outer: '#4f6186', bottom: '#3d4b69', shoes: '#23282a' },
};

const PUT_DOWN_S = 0.5;
/** Jak zostaje na ziemi to, czego nie da się po prostu położyć. */
const PUT_AWAY: Partial<Record<MoveName, MoveName>> = { skrzynka: 'postawione', wozek: 'wozek' };

/** Ruchy, których potrzebuje ta grupa oprócz zajęć pracowników. */
export const WORKER_CROWD_MOVES: readonly MoveName[] = [
  'stoi', ...EVERYDAY_STEPS, 'odlozone', 'postawione', 'sygnal_w_lewo', 'sygnal_w_prawo', 'sygnal_w_dol',
];

interface Member {
  worker: Worker;
  walk: Walk;
  patrol: Patrol | null;
  tool: number | null;
}

/** Pracownicy, ich narzędzia i sygnalista. */
export class WorkerCrowd {
  readonly object = new Group();

  private readonly crowd: Crowd;
  private readonly moves: MoveLibrary;
  private readonly members: readonly Member[];
  private readonly signalman: Actor;
  private readonly ring = new SignalRing(SIGNAL_X, SIGNAL_Z);
  private readonly stride: Stride = { ...NO_STRIDE };
  private readonly random = new SeededRandom(3);

  constructor(workers: readonly Worker[], moves: MoveLibrary) {
    this.moves = moves;
    const { random } = this;
    const figures: Figure[] = workers.map(({ job }) => dressWorker(random, 'middle', job === 'spawanie' ? 'fartuch' : undefined));
    const signalman = figures.push(SIGNALMAN) - 1;
    this.members = workers.map((worker) => {
      const { job, route, journey, offset } = worker;
      return {
        worker,
        walk: new Walk(journey),
        patrol: route ? new Patrol(route, journey.paceMS, offset) : null,
        // Narzędzie jest osobną postacią, bo zostaje na ziemi, gdy człowiek odchodzi.
        tool: isTool(job) ? figures.push({ pieces: [job], detail: 'middle' }) - 1 : null,
      };
    });
    // Kto stoi na rusztowaniu, nie rzuca cienia na ziemię pod sobą.
    const lighting = yardLighting((person) => (workers[person]?.floorM ?? 0) === 0);
    this.crowd = new Crowd(figures, moves, { ...lighting, actors: [signalman] });
    // Stoi twarzą do kabiny.
    const facing = Math.atan2(-SIGNAL_X, -CAB.przed_osia_zurawia_m - SIGNAL_Z);
    const place = { x: SIGNAL_X, z: SIGNAL_Z, facing, scale: SIGNAL_SCALE };
    this.signalman = new Actor(this.crowd, moves, signalman, place, 'stoi');
    this.object.add(this.crowd.object, this.ring.object);
  }

  /** @param walkS zegar marszu: ujemny, dopóki ludzie pracują */
  update(deltaS: number, clockS: number, walkS: number, signal: CraneCommand): void {
    this.members.forEach((member, person) => {
      const sinceS = walkS - member.worker.journey.departS;
      this.moveWorker(member, person, clockS, walkS);
      if (member.tool !== null) {
        this.moveTool(member.tool, member.worker.job, person, sinceS);
      }
    });
    this.signalman.perform(signalMove(signal));
    this.signalman.update(deltaS);
    this.ring.update(deltaS, signal);
    this.crowd.commit();
  }

  dispose(): void {
    this.crowd.dispose();
  }

  private moveWorker(member: Member, person: number, clockS: number, walkS: number): void {
    const { crowd, moves, stride } = this;
    const { job, step, rest, floorM, offset, journey } = member.worker;
    if (member.patrol) {
      member.patrol.at(clockS, stride);
      crowd.place(person, stride.x, floorM, stride.z, stride.facing);
      crowd.move(person, moves.at(job, (stride.goneM / MOVES[job].loop) % 1));
      if (walkS >= journey.departS) {
        // Przerywa tam, gdzie akurat jest, i stamtąd idzie do grupy.
        const from: Point2 = [stride.x, stride.z];
        member.walk = new Walk({ ...journey, from, via: bendAround(from, journey.to, this.random), facing: stride.facing });
        member.patrol = null;
      }
      return;
    }
    member.walk.at(walkS, stride);
    const { goneM, pace, settled } = stride;
    const standing = (move: MoveName) => moves.at(move, phaseAt(MOVES[move], clockS, offset));
    crowd.place(person, stride.x, floorM, stride.z, stride.facing);
    if (pace > 0) {
      const walking = moves.at(step, (goneM / MOVES[step].loop + offset) % 1);
      crowd.move(person, standing(settled < 1 ? job : rest), walking, pace);
    } else {
      crowd.move(person, standing(job), standing(rest), settled);
    }
  }

  /** Dopóki trwa praca, narzędzie jest w rękach właściciela. Potem zostaje tam, gdzie je odłożył. */
  private moveTool(tool: number, job: MoveName, owner: number, sinceS: number): void {
    if (sinceS < 0) {
      this.crowd.copy(owner, tool);
    } else {
      this.crowd.blendTo(tool, this.moves.at(PUT_AWAY[job] ?? 'odlozone', 0), Math.min(1, sinceS / PUT_DOWN_S));
    }
  }
}

function isTool(job: MoveName): job is MoveName & keyof typeof PROPS {
  return job in PROPS;
}

function signalMove({ slew, hoist }: CraneCommand): MoveName {
  if (hoist < 0) {
    return 'sygnal_w_dol';
  }
  // Dodatni obrót to lewa strona gracza.
  return slew > 0 ? 'sygnal_w_lewo' : slew < 0 ? 'sygnal_w_prawo' : 'stoi';
}
