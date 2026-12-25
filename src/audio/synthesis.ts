import { SeededRandom } from '../random.ts';

/** Tony uderzonej blachy: wysokość względem najniższego i udział w głośności. Nie są harmoniczne, stąd brzęk. */
const STEEL_TONES = [
  [1, 0.31],
  [1.83, 0.23],
  [2.71, 0.19],
  [4.12, 0.13],
  [5.93, 0.09],
  [8.21, 0.05],
] as const;

export interface Steel {
  /** Najniższy ton. Im cięższa stal, tym niższy. */
  pitchHz: number;
  /** Czas wybrzmiewania najniższego tonu. Wyższe gasną szybciej. */
  ringS: number;
  /** Głośność krótkiego trzasku na początku. */
  crack: number;
}

/** Jedno uderzenie w stal. Szczyt ma głośność bliską 1. */
export function createSteelHit(context: BaseAudioContext, steel: Steel, random: SeededRandom): AudioBuffer {
  const { pitchHz, ringS, crack } = steel;
  const tones = STEEL_TONES.map(([ratio, level]) => ({
    level,
    turnS: 2 * Math.PI * pitchHz * ratio * random.between(0.96, 1.04),
    phase: random.between(0, 2 * Math.PI),
    decayS: ringS / (3 * Math.sqrt(ratio)),
  }));
  return synthesize(context, 1.6 * ringS, (second) => {
    let sample = crack * random.between(-1, 1) * Math.exp(-second / 0.004);
    for (const { level, turnS, phase, decayS } of tones) {
      sample += level * Math.exp(-second / decayS) * Math.sin(turnS * second + phase);
    }
    // Pół milisekundy narastania, żeby początek nie był cyfrowym trzaskiem.
    return sample * Math.min(1, second / 0.0005);
  });
}

/** Spokojny wiatr na wysokości kabiny: przytłumiony szum o zmiennej sile. */
export function createWind(context: BaseAudioContext): AudioBuffer {
  const random = new SeededRandom(3);
  let muffled = 0;
  let rumble = 0;
  return synthesize(context, 14, (second) => {
    muffled += (random.between(-1, 1) - muffled) * 0.045;
    rumble += (muffled - rumble) * 0.004;
    return (muffled - rumble) * (0.6 + 0.25 * Math.sin(second * 0.9) + 0.15 * Math.sin(second * 2.3));
  });
}

/** Odbicia na otwartym terenie: osiem coraz słabszych powtórzeń z każdej strony, bez wysokich tonów. */
export function createEcho(context: BaseAudioContext): AudioBuffer {
  const { sampleRate } = context;
  const random = new SeededRandom(7);
  const echo = new AudioBuffer({ numberOfChannels: 2, length: sampleRate, sampleRate });
  const softness = Math.round(sampleRate * 0.0005);
  for (let channel = 0; channel < 2; channel++) {
    const samples = echo.getChannelData(channel);
    for (let repeat = 0; repeat < 8; repeat++) {
      const start = Math.round((0.07 + repeat * 0.085 + random.between(0, 0.06)) * sampleRate);
      const level = 0.8 * Math.exp(-repeat / 3);
      for (let i = 0; i < softness; i++) {
        samples[start + i] += (level / softness) * (1 - Math.cos((2 * Math.PI * i) / softness));
      }
    }
  }
  return echo;
}

function synthesize(context: BaseAudioContext, durationS: number, sampleAt: (second: number) => number): AudioBuffer {
  const { sampleRate } = context;
  const buffer = new AudioBuffer({ length: Math.ceil(durationS * sampleRate), sampleRate });
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = sampleAt(i / sampleRate);
  }
  return buffer;
}
