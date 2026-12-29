import scena1 from '../../../content/scena1.json' with { type: 'json' };
import { getScene } from '../../content/scenes.ts';
import { SceneStory, type StoryEvent } from '../sceneStory.ts';
import { type CraneCommand, CraneState, HALFWAY, STANDSTILL } from './craneState.ts';

/** Polecenia dla gracza. Klucze odpowiadają tekstom w `content/interfejs.json`. */
export type CraneTask = 'nauka_obrotu' | 'nauka_haka' | 'obroc_w_prawo' | 'obroc_w_lewo' | 'opusc' | 'pomoc';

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
/** Część zadania, którą liczymy jako postęp. */
const PROGRESS_STEP = 0.015;
/** Zapas czasu, żeby pomoc sceny skończyła przed limitem etapu. */
const HELP_MARGIN_S = 2;

/**
 * Najmniejsza droga ładunku na początku etapu. Gdy graczowi skończył się czas, scena w ciemności
 * przesuwa ładunek do tego miejsca. Tak samo zaczyna się etap wybrany w adresie przez `?skip=`.
 */
const TRAVELLED_AT_START: Record<string, number> = { 'S1-3': HALFWAY, 'S1-4': 1, 'S1-5': 1 };

/**
 * Przebieg sceny 1 bez grafiki i dźwięku: etapy, kwestie, polecenia, podpowiedzi i pomoc sceny.
 * Scena podaje położenia dźwigni i czas, a w zamian dostaje zdarzenia.
 */
export class CraneStory extends SceneStory {
  readonly crane = new CraneState();

  private readonly leverUseS = { slew: 0, hoist: 0 };
  private bestProgress = 0;
  private helping = false;

  constructor(startStage: string | null) {
    super(getScene(1), startStage);
    this.beginStage();
  }

  /** Czy gracz ma teraz zadanie z ładunkiem. */
  get isTransporting(): boolean {
    return this.stage.polecenie !== undefined && !this.crane.isPlaced;
  }

  /** Bieżące polecenie dla gracza. */
  get task(): CraneTask | null {
    if (!this.isRunning) {
      return null;
    }
    if (this.isLearning) {
      return this.hasLearned('slew') ? (this.hasLearned('hoist') ? null : 'nauka_haka') : 'nauka_obrotu';
    }
    if (!this.isTransporting) {
      return null;
    }
    if (this.helping) {
      return 'pomoc';
    }
    if (this.crane.isAligned) {
      // Opuszczać można dopiero wtedy, gdy powie o tym lektor.
      return this.crane.isLandingAllowed ? 'opusc' : null;
    }
    return this.crane.travelled < 1 ? 'obroc_w_prawo' : 'obroc_w_lewo';
  }

  /** Ruch dźwigni, który trzeba pokazać graczowi strzałką. Przy nauce strzałka jest od razu. */
  get hint(): CraneCommand {
    const { task } = this;
    return task !== null && (this.isLearning || this.clock.needsHint) ? MOVES[task] : STANDSTILL;
  }

  /** Ruch, który sygnalista pokazuje rękami. */
  get signal(): CraneCommand {
    const { task, help } = this;
    return help ?? (task === null || this.isLearning ? STANDSTILL : MOVES[task]);
  }

  /** Ruch wykonywany za gracza albo `null`, gdy żurawiem steruje gracz. */
  get help(): CraneCommand | null {
    return this.helping && !this.crane.isPlaced ? this.crane.nextMove() : null;
  }

  update(deltaS: number, levers: CraneCommand, someoneSpeaks: boolean): StoryEvent[] {
    const { crane, help, stage, clock, script } = this;
    crane.update(deltaS, help ?? levers, help !== null);
    this.leverUseS.slew += levers.slew === 0 ? 0 : deltaS;
    this.leverUseS.hoist += levers.hoist === 0 ? 0 : deltaS;
    if (!this.isRunning) {
      return [];
    }

    const events = this.advance(deltaS, someoneSpeaks);
    crane.isLandingAllowed = this.isLandingStage && script.hasReached(stage.polecenie!);
    if (this.progress > this.bestProgress + PROGRESS_STEP) {
      this.bestProgress = this.progress;
      clock.progress();
    }
    if (this.isLandingStage) {
      // Pomoc rusza najpóźniej, jak się da: gracz ma jak najwięcej czasu dla siebie.
      this.helping ||= clock.remainingS <= crane.secondsToPlace + HELP_MARGIN_S;
    }
    return events;
  }

  override nextStage(): void {
    super.nextStage();
    this.beginStage();
  }

  protected get isHelping(): boolean {
    return this.helping;
  }

  protected get isGoalReached(): boolean {
    switch (this.stage.dalej_gdy) {
      case 'uzyte_obie_dzwignie':
        return this.hasLearned('slew') && this.hasLearned('hoist');
      case 'ladunek_w_polowie_drogi':
        return this.crane.travelled >= HALFWAY;
      case 'ladunek_na_podporach':
        return this.crane.isPlaced;
      case 'koniec_przebiegu':
        return true;
      default:
        throw new Error(`Nieznany warunek przejścia: ${this.stage.dalej_gdy}`);
    }
  }

  private beginStage(): void {
    const { crane, stage } = this;
    this.helping = false;
    const start = TRAVELLED_AT_START[stage.id] ?? 0;
    if (crane.travelled < start || (start === 1 && !crane.isPlaced)) {
      crane.jumpTo(start);
    }
    crane.slewRangeDeg = this.isLearning ? scena1.zuraw.zakres_nauki_deg : scena1.zuraw.zakres_obrotu_deg;
    this.bestProgress = this.progress;
  }

  private get isLearning(): boolean {
    return this.stage.dalej_gdy === 'uzyte_obie_dzwignie';
  }

  private get isLandingStage(): boolean {
    return this.stage.dalej_gdy === 'ladunek_na_podporach';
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
