/** Wybiera pierwszą częstotliwość z listy życzeń, którą obsługują gogle. */
export function chooseFrameRate(preferred: readonly number[], supported: readonly number[]): number | null {
  return preferred.find((rate) => supported.includes(rate)) ?? null;
}

export interface FrameRateInfo {
  /** Częstotliwość sesji w hercach; `null`, gdy przeglądarka jej nie podaje. */
  current: number | null;
  supported: number[];
}

/** Ustawia częstotliwość odświeżania sesji jawnie, zamiast polegać na domyślnej. */
export async function applyFrameRate(session: XRSession, preferred: readonly number[]): Promise<FrameRateInfo> {
  const supported = [...(session.supportedFrameRates ?? [])];
  const rate = chooseFrameRate(preferred, supported);
  if (rate !== null) {
    try {
      await session.updateTargetFrameRate(rate);
    } catch (error) {
      console.warn('Gogle odrzuciły zmianę częstotliwości odświeżania.', error);
    }
  }
  return { current: session.frameRate ?? rate, supported };
}
