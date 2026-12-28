/** Średnia z liczb dodawanych po jednej. */
class Mean {
  private sum = 0;
  private count = 0;

  add(value: number): void {
    this.sum += value;
    this.count++;
  }

  get value(): number | null {
    return this.count === 0 ? null : this.sum / this.count;
  }
}

/**
 * Zgubiona klatka to odświeżenie, na które aplikacja nie zdążyła, więc gogle pokazały jeszcze raz poprzedni obraz.
 * Licznik podaje, w których etapach się to zdarza i czy winna jest praca procesora, czy karta graficzna.
 */
export class LostFrames {
  /** Liczba zgubionych klatek w każdym etapie, w kolejności ich grania. */
  readonly perStage = new Map<string, number>();

  private readonly work = { inTime: new Mean(), late: new Mean() };

  /**
   * @param frameMs czas od poprzedniej klatki
   * @param workMs ile z tego zajęła praca procesora
   * @param periodMs czas jednego odświeżenia ekranu
   */
  add(frameMs: number, workMs: number, periodMs: number, stage: string): void {
    const lost = Math.max(0, Math.round(frameMs / periodMs) - 1);
    this.perStage.set(stage, (this.perStage.get(stage) ?? 0) + lost);
    (lost > 0 ? this.work.late : this.work.inTime).add(workMs);
  }

  get total(): number {
    return [...this.perStage.values()].reduce((sum, lost) => sum + lost, 0);
  }

  /** Średni czas pracy procesora w klatkach na czas i w spóźnionych. */
  get workMs(): { inTime: number | null; late: number | null } {
    return { inTime: this.work.inTime.value, late: this.work.late.value };
  }
}
