import { getScene } from '../../content/scenes.ts';
import { SceneStory, type StoryEvent } from '../sceneStory.ts';
import type { Addressee } from './people/speaker.ts';

/** Polecenia dla gracza. Klucze odpowiadają tekstom w `content/interfejs.json`. */
export type GateTask = 'zapytaj' | 'zapytaj_przy_bramie' | 'podajesz_nazwisko' | 'czekaj' | 'podaj_paczke' | 'pomoc';

/** To, co gracz zrobił w ostatniej klatce. */
export interface PlayerActs {
  asked: Addressee | null;
  hasGivenParcel: boolean;
}

/** Zdarzenia, na które czekają kroki przebiegu w `content/scena2.json`. */
const WORKER_ASKED = 'stoczniowiec';
const PARCEL_GIVEN = 'paczka_podana';
/** Zapas czasu, żeby z pomocą sceny wszystkie kwestie skończyły się przed limitem etapu. */
const HELP_MARGIN_S = 3;

const { kwestie: LINES } = getScene(2);
const durationOf = (line: string) => LINES.find(({ id }) => id === line)!.czas_s;

/**
 * Przebieg sceny 2 bez grafiki i dźwięku: kogo gracz pyta, kto odpowiada, kiedy scena podpowiada i pomaga.
 * Scena podaje to, co zrobił gracz, a w zamian dostaje zdarzenia.
 */
export class GateStory extends SceneStory {
  private pendingAsk: Addressee | null = null;
  private hasAskedResident = false;
  private helping = false;

  constructor(startStage: string | null) {
    super(getScene(2), startStage);
  }

  /** Czy ludzi można teraz wskazywać i pytać. */
  get canAsk(): boolean {
    return this.isRunning && this.script.waitsFor === WORKER_ASKED;
  }

  /** Czy brat może przyjąć paczkę. */
  get isParcelAwaited(): boolean {
    return this.isRunning && this.script.waitsFor === PARCEL_GIVEN;
  }

  /** Czy trzeba wyraźniej pokazać graczowi, co ma zrobić. */
  get needsHint(): boolean {
    return (this.canAsk || this.isParcelAwaited) && this.clock.needsHint;
  }

  /** Scena robi za gracza to, na co nie starczyło mu czasu. */
  get isHelping(): boolean {
    return this.helping;
  }

  /** Bieżące polecenie dla gracza. */
  get task(): GateTask | null {
    if (!this.isRunning) {
      return null;
    }
    if (this.canAsk) {
      return this.hasAskedResident ? 'zapytaj_przy_bramie' : 'zapytaj';
    }
    if (this.isParcelAwaited) {
      return this.helping ? 'pomoc' : 'podaj_paczke';
    }
    if (this.stage.polecenie === undefined) {
      return this.stage.miejsce === 'przed_krata' ? 'czekaj' : null;
    }
    return this.isGivingName ? 'podajesz_nazwisko' : null;
  }

  update(deltaS: number, { asked, hasGivenParcel }: PlayerActs, someoneSpeaks: boolean): StoryEvent[] {
    if (!this.isRunning) {
      return [];
    }
    if (hasGivenParcel) {
      this.script.signal(PARCEL_GIVEN);
    }
    const answer = this.answerTo(asked, someoneSpeaks);
    const events = [...answer, ...this.advance(deltaS, someoneSpeaks || answer.length > 0)];
    this.helping ||= this.script.waitsFor !== null && this.clock.remainingS <= this.script.remainingS(durationOf) + HELP_MARGIN_S;
    if (this.helping) {
      // Stoczniowiec sam zagaduje gracza. Z paczką scena czeka, aż brat po nią sięgnie.
      this.script.signal(WORKER_ASKED);
    }
    return events;
  }

  override nextStage(): void {
    super.nextStage();
    this.pendingAsk = null;
    this.helping = false;
  }

  protected get isGoalReached(): boolean {
    return this.script.isFinished;
  }

  /** Pytanie zadane w trakcie cudzej kwestii czeka na jej koniec. Liczy się ostatnie. */
  private answerTo(asked: Addressee | null, someoneSpeaks: boolean): StoryEvent[] {
    if (!this.canAsk) {
      return [];
    }
    this.pendingAsk = asked ?? this.pendingAsk;
    if (this.pendingAsk === null || someoneSpeaks) {
      return [];
    }
    const addressee = this.pendingAsk;
    this.pendingAsk = null;
    this.clock.progress();
    if (addressee === 'stoczniowiec') {
      this.script.signal(WORKER_ASKED);
      return [];
    }
    this.hasAskedResident = true;
    const answer = this.stage.przebieg.find(({ gdy_zapyta }) => gdy_zapyta === addressee);
    return answer?.kwestia ? [{ kind: 'line', id: answer.kwestia }] : [];
  }

  /** Stoczniowiec zapytał o nazwisko i czeka na odpowiedź gracza. */
  private get isGivingName(): boolean {
    return this.stage.przebieg.some(({ czekaj_na, kwestia }) => czekaj_na === WORKER_ASKED && this.script.hasReached(kwestia!)) && !this.script.isFinished;
  }
}
