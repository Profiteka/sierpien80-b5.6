import type { SeededRandom } from '../random.ts';

/** Przedmiot, w który uderza młot. Decyduje o barwie i długości dźwięku. */
export interface StruckObject {
  /** Najniższy i najwyższy ton drgań. Im większy i grubszy przedmiot, tym niżej. */
  lowHz: number;
  highHz: number;
  /** Liczba drgań własnych. Gęsto ułożone dają brzęk, a pojedyncze czysty ton. */
  tones: number;
  /** Tłumienie: duże daje głuchy stuk, małe długie wybrzmiewanie. */
  damping: number;
  /** Czas zetknięcia młota z przedmiotem. Im dłuższy, tym łagodniejszy początek i mniej wysokich tonów. */
  contactMs: number;
}

/** Dźwięki powstają z tą częstotliwością próbkowania. Wyższych tonów z daleka i tak nie słychać. */
export const STRIKE_SAMPLE_RATE = 24_000;

/** Jedno uderzenie gotowe do odtworzenia. */
export function createStrike(object: StruckObject, random: SeededRandom): AudioBuffer {
  const samples = synthesizeStrike(object, random);
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: STRIKE_SAMPLE_RATE });
  buffer.getChannelData(0).set(samples);
  return buffer;
}

const LONGEST_S = 1.6;
/** Wyrównana głośność pierwszych chwil uderzenia. */
const LOUDNESS = { windowS: 0.08, rms: 0.2 } as const;

/**
 * Jedno uderzenie młota. Przedmiot drga wieloma tonami naraz, a każde uderzenie trafia w inne miejsce,
 * więc pobudza je w innych proporcjach. Dlatego nie ma dwóch takich samych.
 */
export function synthesizeStrike(object: StruckObject, random: SeededRandom): Float32Array {
  const { lowHz, highHz, tones, damping, contactMs } = object;
  const longest = Math.min(LONGEST_S, 5 / decayPerS(damping, lowHz));
  const samples = new Float32Array(Math.ceil(longest * STRIKE_SAMPLE_RATE));
  for (let i = 0; i < tones; i++) {
    // Tony układają się coraz gęściej w górę, tak jak drgania płyty.
    const share = (i + random.between(-0.4, 0.4)) / (tones - 1);
    const pitchHz = Math.max(lowHz * 0.9, lowHz + (highHz - lowHz) * Math.max(0, share) ** 1.5);
    // Miękkie zetknięcie nie pobudza tonów szybszych od niego samego.
    const softness = 1 / (1 + (pitchHz * contactMs * 0.001) ** 3);
    addTone(samples, pitchHz, softness * random.between(0.1, 1), decayPerS(damping, pitchHz) * random.between(0.7, 1.4));
  }
  softenStart(samples, contactMs * 0.0012);
  return normalize(samples);
}

/** Wysokie tony gasną szybciej niż niskie. */
function decayPerS(damping: number, pitchHz: number): number {
  return 3 + damping * pitchHz;
}

/** Dodaje gasnący ton. Kolejną próbkę wyznaczają dwie poprzednie, więc nie trzeba liczyć sinusów. */
function addTone(samples: Float32Array, pitchHz: number, level: number, decay: number): void {
  const fade = Math.exp(-decay / STRIKE_SAMPLE_RATE);
  const turn = (2 * Math.PI * pitchHz) / STRIKE_SAMPLE_RATE;
  const last = 2 * fade * Math.cos(turn);
  const beforeLast = -fade * fade;
  let older = 0;
  let newer = level * fade * Math.sin(turn);
  for (let i = 1; i < samples.length; i++) {
    samples[i] += newer;
    [older, newer] = [newer, last * newer + beforeLast * older];
  }
}

function softenStart(samples: Float32Array, riseS: number): void {
  const rise = Math.round(riseS * STRIKE_SAMPLE_RATE);
  for (let i = 0; i < rise; i++) {
    samples[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / rise);
  }
}

function normalize(samples: Float32Array): Float32Array {
  const window = samples.subarray(0, Math.round(LOUDNESS.windowS * STRIKE_SAMPLE_RATE));
  const rms = Math.sqrt(window.reduce((sum, sample) => sum + sample * sample, 0) / window.length);
  const peak = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
  const gain = Math.min(LOUDNESS.rms / rms, 1 / peak);
  return samples.map((sample) => sample * gain);
}
