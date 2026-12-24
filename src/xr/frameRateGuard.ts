/** Udział klatek, poniżej którego uznajemy, że gogle nie nadążają. */
const MIN_SHARE = 0.94;
const WINDOW_S = 4;
/** Tyle kolejnych okien musi wypaść źle. Pojedyncze zacięcie niczego nie zmienia. */
const BAD_WINDOWS = 2;

/** Pilnuje płynności: mówi, kiedy przejść na niższą częstotliwość odświeżania. */
export class FrameRateGuard {
  private frames = 0;
  private seconds = 0;
  private badWindows = 0;

  /** Dodaje klatkę. Zwraca `true`, gdy trzeba obniżyć częstotliwość. */
  add(deltaS: number, targetHz: number): boolean {
    this.frames++;
    this.seconds += deltaS;
    if (this.seconds < WINDOW_S) {
      return false;
    }
    const isBad = this.frames / this.seconds < targetHz * MIN_SHARE;
    this.badWindows = isBad ? this.badWindows + 1 : 0;
    this.frames = 0;
    this.seconds = 0;
    if (this.badWindows < BAD_WINDOWS) {
      return false;
    }
    this.badWindows = 0;
    return true;
  }
}
