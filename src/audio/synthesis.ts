import { SeededRandom } from '../random.ts';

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

/** Szelest papieru: seria krótkich, cichnących trzasków szumu. */
export function createRustle(context: BaseAudioContext): AudioBuffer {
  const random = new SeededRandom(12);
  const crackles = Array.from({ length: 26 }, () => ({
    startS: random.between(0, 1) ** 1.4 * 0.55,
    level: random.between(0.25, 1),
    fadePerS: random.between(60, 220),
  }));
  let previous = 0;
  return synthesize(context, 0.7, (second) => {
    const noise = random.between(-1, 1);
    // Różnica sąsiednich próbek zostawia same wysokie tony, jakie wydaje sztywny papier.
    const crisp = noise - previous;
    previous = noise;
    const force = crackles.reduce(
      (sum, { startS, level, fadePerS }) => sum + (second < startS ? 0 : level * Math.exp((startS - second) * fadePerS)),
      0,
    );
    return 0.3 * crisp * force;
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
