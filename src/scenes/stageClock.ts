import type { SceneContent, Stage } from '../content/scenes.ts';

/**
 * Zegar automatu etapów, wspólny dla obu scen. Pilnuje, żeby gracz nie utknął: liczy czas bez postępu
 * do podpowiedzi i powtórki polecenia oraz czas do limitu etapu. O przejściu dalej decyduje scena.
 */
export class StageClock {
  private readonly content: SceneContent;
  private index: number;
  private elapsedS = 0;
  private idleS = 0;
  private repeated = false;

  /** Zaczyna od podanego etapu albo od pierwszego. */
  constructor(content: SceneContent, startId: string | null) {
    this.content = content;
    this.index = Math.max(0, content.etapy.findIndex((stage) => stage.id === startId));
  }

  get stage(): Stage {
    return this.content.etapy[this.index];
  }

  /** Gracz od dłuższej chwili nie robi postępu i trzeba mu pokazać, co ma zrobić. */
  get needsHint(): boolean {
    return this.idleS >= this.content.podpowiedz_po_s;
  }

  /** Czas do limitu etapu. Etap bez limitu trwa, aż gracz go zakończy. */
  get remainingS(): number {
    return (this.stage.limit_s ?? Infinity) - this.elapsedS;
  }

  /**
   * Dodaje czas. Czas bez postępu nie płynie, gdy ktoś mówi albo dopiero powie, co robić.
   * Zwraca `true` w chwili, w której trzeba powtórzyć polecenie.
   */
  update(deltaS: number, isPlayerListening: boolean): boolean {
    this.elapsedS += deltaS;
    if (!isPlayerListening) {
      this.idleS += deltaS;
    }
    const isRepeatDue = !this.repeated && this.idleS >= this.content.powtorka_po_s;
    this.repeated ||= isRepeatDue;
    return isRepeatDue;
  }

  /** Gracz zrobił postęp: czas do podpowiedzi liczy się od nowa. */
  progress(): void {
    this.idleS = 0;
    this.repeated = false;
  }

  next(): void {
    this.index = Math.min(this.index + 1, this.content.etapy.length - 1);
    this.elapsedS = 0;
    this.progress();
  }
}
