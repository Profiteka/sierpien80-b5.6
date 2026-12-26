import type { AudioOutput } from './audioOutput.ts';
import { type Fragment, makeSeamless } from './splicing.ts';

/** Tyle końca pętli przenika się z jej początkiem. */
const OVERLAP_S = 1.5;

/** Zapętlone tło. Zaczyna od ciszy, a potem narasta i cichnie tak wolno, jak każe scena. */
export class AmbientLoop {
  private readonly audio: AudioOutput;
  private readonly volume: GainNode;
  private readonly fullLevel: number;
  private source: AudioBufferSourceNode | null = null;
  private isDisposed = false;

  constructor(audio: AudioOutput, fullLevel: number, destination: AudioNode) {
    this.audio = audio;
    this.fullLevel = fullLevel;
    this.volume = new GainNode(audio.context, { gain: 0 });
    this.volume.connect(destination);
  }

  /** Nagranie może dojść później niż pierwsze `fadeTo`, na przykład przy wolnym łączu. */
  start(recording: AudioBuffer | undefined, fragment?: Fragment): void {
    if (!recording || this.isDisposed) {
      return;
    }
    this.source = new AudioBufferSourceNode(this.audio.context, {
      buffer: makeSeamless(recording, OVERLAP_S, fragment),
      loop: true,
    });
    this.source.connect(this.volume);
    this.source.start();
  }

  /** Zmienia głośność do podanej części pełnej. Po `seconds` zmiana jest praktycznie skończona. */
  fadeTo(share: number, seconds: number): void {
    this.volume.gain.setTargetAtTime(share * this.fullLevel, this.audio.context.currentTime, seconds / 4);
  }

  dispose(): void {
    this.isDisposed = true;
    this.source?.stop();
    this.volume.disconnect();
  }
}
