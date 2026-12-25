import type { ScriptStep } from '../content/scenes.ts';

/**
 * Przebieg etapu w czasie, wspólny dla obu scen: kwestie i zdarzenia po kolei. Każdy krok czeka,
 * aż skończy się poprzednia kwestia, a potem jeszcze tyle, ile podaje `po_s`.
 */
export class StageScript {
  private readonly steps: readonly ScriptStep[];
  private index = 0;
  private waitedS = 0;

  constructor(steps: readonly ScriptStep[]) {
    this.steps = steps;
  }

  /** Wszystkie kroki już się zaczęły. Ostatnia kwestia może jeszcze trwać. */
  get isFinished(): boolean {
    return this.index === this.steps.length;
  }

  /** Czy dana kwestia już padła albo właśnie pada. */
  hasReached(line: string): boolean {
    return this.steps.slice(0, this.index).some(({ kwestia }) => kwestia === line);
  }

  /** Dodaje czas. Zwraca krok, na który przyszła pora, albo `null`. */
  update(deltaS: number, someoneSpeaks: boolean): ScriptStep | null {
    if (this.isFinished || someoneSpeaks) {
      return null;
    }
    this.waitedS += deltaS;
    const step = this.steps[this.index];
    if (this.waitedS < (step.po_s ?? 0)) {
      return null;
    }
    this.waitedS = 0;
    this.index++;
    return step;
  }
}
