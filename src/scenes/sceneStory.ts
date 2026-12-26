import type { SceneContent, Stage } from '../content/scenes.ts';
import { StageClock } from './stageClock.ts';
import { StageScript } from './stageScript.ts';

/** Zdarzenia, które scena ma odegrać. */
export type StoryEvent =
  | { kind: 'line'; id: string }
  | { kind: 'cue'; name: string }
  /** Obraz ma zgasnąć. W ciemności wywołaj `nextStage()`. */
  | { kind: 'stageEnd' };

/**
 * Wspólna część przebiegu obu scen, bez grafiki i dźwięku: etapy, kwestie po kolei, powtórka polecenia
 * i limit czasu. Automat danej sceny decyduje, co jest zadaniem, postępem i celem etapu.
 */
export abstract class SceneStory {
  protected readonly clock: StageClock;
  protected script: StageScript;

  private stageEnded = false;

  constructor(content: SceneContent, startStage: string | null) {
    this.clock = new StageClock(content, startStage);
    this.script = new StageScript(this.stage.przebieg);
  }

  get stage(): Stage {
    return this.clock.stage;
  }

  /** Etap bez warunku przejścia kończy scenę. */
  get isOver(): boolean {
    return this.stage.dalej_gdy === undefined;
  }

  /** Wywołaj po zdarzeniu „stageEnd”, gdy obraz jest wygaszony. */
  nextStage(): void {
    this.clock.next();
    this.script = new StageScript(this.stage.przebieg);
    this.stageEnded = false;
  }

  /** Czy etap trwa: obraz jeszcze nie gaśnie, a scena się nie skończyła. */
  protected get isRunning(): boolean {
    return !this.isOver && !this.stageEnded;
  }

  /** Czy gracz wie już, co ma zrobić. Dopiero od tej chwili liczy się czas bez postępu. */
  protected get knowsTask(): boolean {
    const { polecenie } = this.stage;
    return polecenie === undefined ? this.script.isFinished : this.script.hasReached(polecenie);
  }

  /** Czy scena wykonuje już zadanie za gracza, więc nie ma po co powtarzać polecenia. */
  protected abstract get isHelping(): boolean;

  /** Czy gracz albo scena zrobili to, na czym polega etap. */
  protected abstract get isGoalReached(): boolean;

  /** Dodaje czas trwającemu etapowi i zwraca to, na co przyszła pora. */
  protected advance(deltaS: number, someoneSpeaks: boolean): StoryEvent[] {
    const { stage, clock, script } = this;
    const events: StoryEvent[] = [];
    const step = script.update(deltaS, someoneSpeaks);
    if (step?.kwestia) {
      events.push({ kind: 'line', id: step.kwestia });
    }
    if (step?.zdarzenie) {
      events.push({ kind: 'cue', name: step.zdarzenie });
    }
    if (clock.update(deltaS, someoneSpeaks || !this.knowsTask) && stage.polecenie && !this.isHelping) {
      events.push({ kind: 'line', id: stage.polecenie });
    }
    // Lektor kończy zdanie, zanim zgaśnie obraz. Limit etapu nie czeka.
    const isSaid = script.isFinished && !someoneSpeaks && step === null;
    if ((this.isGoalReached && isSaid) || clock.remainingS <= 0) {
      this.stageEnded = true;
      events.push({ kind: 'stageEnd' });
    }
    return events;
  }
}
