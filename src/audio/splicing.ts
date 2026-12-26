/** Fragment nagrania, który gra jeszcze kilka razy, zanim nagranie pójdzie dalej. */
export interface Repeat {
  od_s: number;
  do_s: number;
  razy: number;
}

/** Wybrana część nagrania w sekundach. Bez granic to całe nagranie. */
export interface Fragment {
  od_s?: number;
  do_s?: number;
}

/**
 * Skleja koniec fragmentu z początkiem, żeby w pętli nie było słychać przerwy. Pliki MP3 mają na obu
 * końcach kilkadziesiąt milisekund ciszy.
 */
export function makeSeamless(recording: AudioBuffer, overlapS: number, { od_s = 0, do_s = recording.duration }: Fragment = {}): AudioBuffer {
  const [from, to, overlap] = [od_s, do_s, overlapS].map((second) => Math.round(second * recording.sampleRate));
  const length = to - from - overlap;
  return splice(recording, length, (channel, target) => {
    const source = channel.subarray(from, to);
    target.set(source.subarray(0, length));
    for (let i = 0; i < overlap; i++) {
      // Szumy z dwóch miejsc nagrania są niezależne, więc sumujemy ich moce, a nie wychylenia.
      const share = ((i / overlap) * Math.PI) / 2;
      target[i] = source[i] * Math.sin(share) + source[length + i] * Math.cos(share);
    }
  });
}

/** Przedłuża nagranie przez powtórzenie fragmentu. Końce fragmentu mają brzmieć podobnie. */
export function prolong(recording: AudioBuffer, { od_s, do_s, razy }: Repeat, overlapS: number): AudioBuffer {
  const [from, to, overlap] = [od_s, do_s, overlapS].map((second) => Math.round(second * recording.sampleRate));
  const step = to - from;
  return splice(recording, recording.length + razy * step, (source, target) => {
    target.set(source);
    for (let start = to; start < to + razy * step; start += step) {
      for (let i = 0; i < overlap; i++) {
        const share = i / overlap;
        target[start + i] = target[start + i] * (1 - share) + source[from + i] * share;
      }
      target.set(source.subarray(from + overlap), start + overlap);
    }
  });
}

/** Nowe nagranie o podanej długości, wypełniane osobno dla każdego kanału. */
function splice(
  recording: AudioBuffer,
  length: number,
  fill: (source: Float32Array, target: Float32Array) => void,
): AudioBuffer {
  const { numberOfChannels, sampleRate } = recording;
  const result = new AudioBuffer({ numberOfChannels, length, sampleRate });
  for (let channel = 0; channel < numberOfChannels; channel++) {
    fill(recording.getChannelData(channel), result.getChannelData(channel));
  }
  return result;
}
