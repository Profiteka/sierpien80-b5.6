import type { ScriptStep } from '../content/scenes.ts';

/**
 * Przebieg etapu w czasie, wspólny dla obu scen: kwestie i zdarzenia po kolei. Każdy krok czeka,
 * aż skończy się poprzednia kwestia, a potem jeszcze tyle, ile podaje `po_s`. Krok z `czekaj_na` czeka
 * też na zdarzenie w scenie. Odpowiedzi rozmówców (`gdy_zapyta`) nie mają kolejności, więc tu ich nie ma.
 */
export class StageScript {
  private readonly steps: readonly ScriptStep[];
  private readonly happened = new Set<string>();
  private index = 0;
  private waitedS = 0;

  constructor(steps: readonly ScriptStep[]) {
    this.steps = steps.filter(({ gdy_zapyta }) => gdy_zapyta === undefined);
  }

  /** Wszystkie kroki już się zaczęły. Ostatnia kwestia może jeszcze trwać. */
  get isFinished(): boolean {
    return this.index === this.steps.length;
  }

  /** Zdarzenie, bez którego następny krok nie ruszy, albo `null`. */
  get waitsFor(): string | null {
    const event = this.steps[this.index]?.czekaj_na;
    return event !== undefined && !this.happened.has(event) ? event : null;
  }

  /** W scenie stało się to, na co mógł czekać krok. */
  signal(event: string): void {
    this.happened.add(event);
  }

  /** Czy dana kwestia już padła albo właśnie pada. */
  hasReached(line: string): boolean {
    return this.steps.slice(0, this.index).some(({ kwestia }) => kwestia === line);
  }

  /** Najkrótszy czas do końca pozostałych kroków. */
  remainingS(durationOf: (line: string) => number): number {
    return this.steps
      .slice(this.index)
      .reduce((sum, { po_s = 0, kwestia }) => sum + po_s + (kwestia ? durationOf(kwestia) : 0), 0);
  }

  /** Dodaje czas. Zwraca krok, na który przyszła pora, albo `null`. */
  update(deltaS: number, someoneSpeaks: boolean): ScriptStep | null {
    if (this.isFinished || someoneSpeaks || this.waitsFor !== null) {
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
