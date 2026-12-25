/** Rytm młotów: okres zamachu w sekundach i chwila uderzenia jako część okresu. */
const PERIOD_S = 1.3;
const STRIKE = 0.62;
/** Po sześciu uderzeniach następują trzy zamachy przerwy. */
const SERIES = { strikes: 6, length: 9 } as const;

/**
 * Podniesienie młota od 0 do 1: wolno w górę, szybko w dół, chwila odpoczynku. Każdy kuje trochę innym
 * tempem, które wynika z jego fazy. Ta sama rachuba jest w `hasStruck`, więc uderzenie widać i słychać razem.
 */
export const HAMMER_LIFT = /* glsl */ `
float hammerLift(float clock, float phase) {
  float swing = clock / (${PERIOD_S.toFixed(2)} * (0.9 + 0.3 * fract(phase * 7.0))) + phase;
  float beat = fract(swing);
  float isStriking = step(mod(floor(swing), ${SERIES.length.toFixed(1)}), ${(SERIES.strikes - 0.5).toFixed(1)});
  return isStriking * smoothstep(0.0, 0.45, beat) * (1.0 - smoothstep(0.5, ${STRIKE.toFixed(2)}, beat));
}
`;

/** Czy młot o podanej fazie uderzył w ciągu ostatnich `deltaS` sekund. */
export function hasStruck(clockS: number, deltaS: number, phase: number): boolean {
  const strikeAt = (second: number) => Math.floor(second / (PERIOD_S * (0.9 + 0.3 * ((phase * 7) % 1))) + phase - STRIKE);
  const strike = strikeAt(clockS);
  return strike > strikeAt(clockS - deltaS) && strike % SERIES.length < SERIES.strikes;
}
