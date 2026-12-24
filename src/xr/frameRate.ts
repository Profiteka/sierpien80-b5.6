/** Wybiera pierwszą częstotliwość z listy życzeń, którą obsługują gogle. */
export function chooseFrameRate(preferred: readonly number[], supported: readonly number[]): number | null {
  return preferred.find((rate) => supported.includes(rate)) ?? null;
}

/**
 * Ustawia częstotliwość odświeżania sesji jawnie, zamiast polegać na domyślnej.
 * Zwraca częstotliwość w hercach albo `null`, gdy przeglądarka jej nie podaje.
 */
export async function applyFrameRate(session: XRSession, preferred: readonly number[]): Promise<number | null> {
  const rate = chooseFrameRate(preferred, [...(session.supportedFrameRates ?? [])]);
  if (rate !== null) {
    try {
      await session.updateTargetFrameRate(rate);
    } catch (error) {
      console.warn('Gogle odrzuciły zmianę częstotliwości odświeżania.', error);
    }
  }
  return session.frameRate ?? rate;
}
