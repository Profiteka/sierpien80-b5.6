import { getScene, type Stage } from '../../content/scenes.ts';
import { StageClock } from '../stageClock.ts';
import { type CraneCommand, CraneState, STANDSTILL } from './craneState.ts';

/** Polecenia dla gracza. Klucze odpowiadają tekstom w `content/interfejs.json`. */
export type CraneTask = 'nauka_obrotu' | 'nauka_haka' | 'obroc_w_prawo' | 'obroc_w_lewo' | 'opusc' | 'pomoc';

export type StoryEvent = 'powtorz_polecenie' | 'koniec_etapu';

/** Ruch dźwigni, o który prosi polecenie. */
const MOVES: Record<CraneTask, CraneCommand> = {
  nauka_obrotu: { slew: -1, hoist: 0 },
  nauka_haka: { slew: 0, hoist: -1 },
  obroc_w_prawo: { slew: -1, hoist: 0 },
  obroc_w_lewo: { slew: 1, hoist: 0 },
  opusc: { slew: 0, hoist: -1 },
  pomoc: STANDSTILL,
};

/** Tyle trzeba poruszać dźwignią, żeby zobaczyć, co robi. */
const LEARNING_S = 1;
/** Droga ładunku, od której zaczyna się etap „Stocznia staje”. */
const HALFWAY = 0.5;
/** Część zadania, którą liczymy jako postęp. */
const PROGRESS_STEP = 0.03;
/** Zapas czasu, żeby pomoc sceny skończyła przed limitem etapu. */
const HELP_MARGIN_S = 2;

/** Droga ładunku, od której zaczyna się etap wybrany w adresie przez `?skip=`. */
const TRAVELLED_AT_START: Record<string, number> = { 'S1-3': HALFWAY, 'S1-4': 1, 'S1-5': 1 };

/**
 * Przebieg sceny 1 bez grafiki i dźwięku: etapy, polecenia, podpowiedzi i pomoc sceny.
 * Scena podaje położenia dźwigni i czas, a w zamian dostaje zdarzenia.
 */
export class CraneStory {
  readonly crane = new CraneState();

  private readonly clock: StageClock;
  private readonly leverUseS = { slew: 0, hoist: 0 };
  private bestProgress: number;
  private stageEnded = false;
  private helping = false;

  constructor(startStage: string | null) {
    this.clock = new StageClock(getScene(1), startStage);
    this.crane.jumpTo(TRAVELLED_AT_START[this.stage.id] ?? 0);
    this.bestProgress = this.progress;
  }

  get stage(): Stage {
    return this.clock.stage;
  }

  /** Etap bez warunku przejścia kończy scenę. */
  get isOver(): boolean {
    return this.stage.dalej_gdy === undefined;
  }

  /** Kwestia, którą lektor zaczyna etap. */
  get openingLine(): string | undefined {
    return this.stage.polecenie ?? this.stage.kwestie[0];
  }

  /** Bieżące polecenie dla gracza. */
  get task(): CraneTask | null {
    if (this.isOver || this.stageEnded) {
      return null;
    }
    if (this.isLearning) {
      return this.hasLearned('slew') ? (this.hasLearned('hoist') ? null : 'nauka_haka') : 'nauka_obrotu';
    }
    if (this.crane.isPlaced) {
      return null;
    }
    if (this.helping) {
      return 'pomoc';
    }
    if (this.crane.isAligned) {
      return 'opusc';
    }
    return this.crane.travelled < 1 ? 'obroc_w_prawo' : 'obroc_w_lewo';
  }

  /** Ruch dźwigni, który trzeba pokazać graczowi strzałką. Przy nauce strzałka jest od razu. */
  get hint(): CraneCommand {
    const { task } = this;
    return task !== null && (this.isLearning || this.clock.needsHint) ? MOVES[task] : STANDSTILL;
  }

  /** Ruch wykonywany za gracza albo `null`, gdy żurawiem steruje gracz. */
  get help(): CraneCommand | null {
    return this.helping && !this.crane.isPlaced ? this.crane.nextMove() : null;
  }

  update(deltaS: number, levers: CraneCommand, someoneSpeaks: boolean): StoryEvent[] {
    this.crane.update(deltaS, this.help ?? levers);
    this.leverUseS.slew += levers.slew === 0 ? 0 : deltaS;
    this.leverUseS.hoist += levers.hoist === 0 ? 0 : deltaS;
    if (this.isOver || this.stageEnded) {
      return [];
    }

    const events: StoryEvent[] = [];
    if (this.clock.update(deltaS, someoneSpeaks) && this.stage.polecenie) {
      events.push('powtorz_polecenie');
    }
    if (this.progress > this.bestProgress + PROGRESS_STEP) {
      this.bestProgress = this.progress;
      this.clock.progress();
    }
    if (this.stage.dalej_gdy === 'ladunek_na_podporach') {
      // Pomoc rusza najpóźniej, jak się da: gracz ma jak najwięcej czasu dla siebie.
      this.helping ||= this.clock.remainingS <= this.crane.secondsToPlace + HELP_MARGIN_S;
    }
    // Lektor kończy zdanie, zanim zgaśnie obraz. Limit etapu nie czeka.
    if (this.isGoalReached ? !someoneSpeaks : this.clock.remainingS <= 0) {
      this.stageEnded = true;
      events.push('koniec_etapu');
    }
    return events;
  }

  /** Wywołaj po zdarzeniu „koniec_etapu”, gdy obraz jest wygaszony. */
  nextStage(): void {
    this.stageEnded = false;
    this.helping = false;
    this.clock.next();
  }

  private get isLearning(): boolean {
    return this.stage.dalej_gdy === 'uzyte_obie_dzwignie';
  }

  private get isGoalReached(): boolean {
    switch (this.stage.dalej_gdy) {
      case 'uzyte_obie_dzwignie':
        return this.hasLearned('slew') && this.hasLearned('hoist');
      case 'ladunek_w_polowie_drogi':
        return this.crane.travelled >= HALFWAY;
      case 'ladunek_na_podporach':
        return this.crane.isPlaced;
      default:
        throw new Error(`Nieznany warunek przejścia: ${this.stage.dalej_gdy}`);
    }
  }

  private hasLearned(lever: keyof CraneCommand): boolean {
    return this.leverUseS[lever] >= LEARNING_S;
  }

  /** Postęp zadania od 0 do 2: najpierw droga nad podpory, potem opuszczanie. */
  private get progress(): number {
    const { travelled, isAligned, loweredShare } = this.crane;
    return 1 - Math.abs(1 - travelled) + (isAligned ? loweredShare : 0);
  }
}
