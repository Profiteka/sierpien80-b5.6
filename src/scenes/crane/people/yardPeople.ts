import { Group } from '@iwsdk/core';
import type { CraneCommand } from '../craneState.ts';
import { fillSquare, formProcession, gatherInGroups } from './choreography.ts';
import { Crowd, type Person } from './crowd.ts';
import { hasStruck } from './hammerRhythm.ts';
import { Signalman } from './signalman.ts';
import { WeldingLights } from './weldingLights.ts';

/** Etapy, w których rusza zegar marszu, i chwila, od której wtedy liczy. */
const GATHERING_STAGE = 'S1-3';
const PROCESSION_STAGES: Record<string, number> = { 'S1-4': 0, 'S1-5': 42 };

/** Wszyscy ludzie na dole: przy pracy, w grupach, w pochodzie i na placu przy bramie. */
export class YardPeople {
  readonly object = new Group();
  /** Ludzie, których młoty słychać. */
  readonly hammers: readonly Person[];

  private clockS = 0;
  private readonly workers: Crowd;
  private readonly procession = Crowd.near(formProcession(), 4);
  private readonly square = Crowd.distant(fillSquare(), 5);
  private readonly signalman = new Signalman();
  private readonly welding = new WeldingLights();
  private walking: Crowd[] = [];

  constructor() {
    const workers = gatherInGroups();
    this.hammers = workers.filter(({ heardPhase }) => heardPhase !== undefined);
    this.workers = Crowd.near(workers, 3);
    this.object.add(
      this.workers.object,
      this.procession.object,
      this.square.object,
      this.signalman.object,
      this.welding.object,
    );
    this.showProcession(false);
  }

  beginStage(stage: string): void {
    const startS = PROCESSION_STAGES[stage];
    if (stage === GATHERING_STAGE) {
      this.walking = [this.workers];
      this.workers.time.walk.value = 0;
      this.welding.stop();
    } else if (startS !== undefined) {
      this.walking = [this.procession, this.square];
      this.welding.object.visible = false;
      for (const { time } of this.walking) {
        time.walk.value = Math.max(time.walk.value, startS);
      }
      this.showProcession(true);
    }
  }

  /** Zwraca tych, których młoty uderzyły w tej klatce. */
  update(deltaS: number, signal: CraneCommand): Person[] {
    this.clockS += deltaS;
    for (const { time } of [this.workers, this.procession, this.square]) {
      time.clock.value = this.clockS;
    }
    for (const { time } of this.walking) {
      time.walk.value += deltaS;
    }
    if (!this.workers.object.visible) {
      return [];
    }
    this.signalman.update(deltaS, signal);
    this.welding.update(deltaS);
    const walkS = this.workers.time.walk.value;
    return this.hammers.filter(
      ({ departS, heardPhase }) => walkS < departS && hasStruck(this.clockS, deltaS, heardPhase!),
    );
  }

  private showProcession(isVisible: boolean): void {
    this.procession.object.visible = isVisible;
    this.square.object.visible = isVisible;
    this.workers.object.visible = !isVisible;
    this.signalman.object.visible = !isVisible;
  }
}
