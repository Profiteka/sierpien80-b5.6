import { Group } from 'three';
import { MoveLibrary, MOVES } from '../../people/moveLibrary.ts';
import { hasStruck } from '../../people/moves.ts';
import type { CraneCommand } from '../craneState.ts';
import { gatherInGroups, type Worker } from './choreography.ts';
import { Procession, SquareCrowd } from './marchers.ts';
import { PROCESSION_MOVES } from './procession.ts';
import { WeldingLights } from './weldingLights.ts';
import { WORKER_CROWD_MOVES, WorkerCrowd } from './workerCrowd.ts';

/** Etapy, w których rusza zegar marszu, i chwila, od której wtedy liczy. */
const GATHERING_STAGE = 'S1-3';
const PROCESSION_STAGES: Record<string, number> = { 'S1-4': 0, 'S1-5': 42 };

/** Wszyscy ludzie na dole: przy pracy, w grupach, w pochodzie i na placu przy bramie. */
export class YardPeople {
  readonly object = new Group();
  /** Ludzie, których młoty słychać. */
  readonly hammers: readonly Worker[];

  private readonly moves: MoveLibrary;
  private readonly workers: WorkerCrowd;
  private readonly procession: Procession;
  private readonly square: SquareCrowd;
  private readonly welding: WeldingLights;
  private clockS = 0;
  /** Zegar marszu: ujemny, dopóki ludzie nie ruszą. */
  private walkS = -1;
  private isProcession = false;

  constructor() {
    const workers = gatherInGroups();
    this.hammers = workers.filter(({ struck }) => struck !== undefined);
    this.moves = new MoveLibrary([...WORKER_CROWD_MOVES, ...PROCESSION_MOVES, ...workers.flatMap(({ job, rest }) => [job, rest])]);
    this.workers = new WorkerCrowd(workers, this.moves);
    this.procession = new Procession(this.moves);
    this.square = new SquareCrowd(this.moves);
    this.welding = new WeldingLights(workers.filter(({ job }) => job === 'spawanie'));
    this.object.add(this.workers.object, this.procession.object, this.square.object, this.welding.object);
    this.showProcession(false);
  }

  beginStage(stage: string): void {
    const startS = PROCESSION_STAGES[stage];
    if (stage === GATHERING_STAGE) {
      this.walkS = 0;
    } else if (startS !== undefined) {
      this.walkS = this.isProcession ? Math.max(this.walkS, startS) : startS;
      this.showProcession(true);
    }
  }

  /** Zwraca tych, których młoty uderzyły w tej klatce. */
  update(deltaS: number, signal: CraneCommand): Worker[] {
    this.clockS += deltaS;
    this.walkS += this.walkS >= 0 ? deltaS : 0;
    if (this.isProcession) {
      this.procession.update(this.clockS, this.walkS);
      this.square.update(this.walkS);
      return [];
    }
    this.workers.update(deltaS, this.clockS, this.walkS, signal);
    this.welding.update(deltaS, this.walkS);
    return this.hammers.filter(
      ({ job, journey, offset }) => this.walkS < journey.departS && hasStruck(MOVES[job], this.clockS, deltaS, offset),
    );
  }

  /** Zwalnia to, co nie należy do żadnego materiału. */
  dispose(): void {
    this.moves.texture.dispose();
    [this.workers, this.procession, this.square].forEach((crowd) => crowd.dispose());
  }

  private showProcession(isVisible: boolean): void {
    this.isProcession = isVisible;
    this.procession.object.visible = isVisible;
    this.square.object.visible = isVisible;
    this.workers.object.visible = !isVisible;
    this.welding.object.visible = !isVisible;
  }
}
