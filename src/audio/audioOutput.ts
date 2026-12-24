/**
 * Wspólne wyjście dźwięku. Wstrzymanie zatrzymuje naraz głos, odgłosy i zegar napisów,
 * więc po powrocie z menu gogli wszystko rusza od tego samego miejsca.
 */
export class AudioOutput {
  private active: AudioContext | null = null;

  /** Kontekst dźwięku. Przed pierwszym kliknięciem `null`, bo przeglądarka nie pozwala jeszcze grać. */
  get context(): AudioContext | null {
    return this.active;
  }

  /** Wywołuj w obsłudze kliknięcia: tylko wtedy przeglądarka pozwala włączyć dźwięk. */
  unlock(): void {
    this.active ??= new AudioContext();
    void this.active.resume();
  }

  setPaused(paused: boolean): void {
    if (paused) {
      void this.active?.suspend();
    } else {
      void this.active?.resume();
    }
  }
}
