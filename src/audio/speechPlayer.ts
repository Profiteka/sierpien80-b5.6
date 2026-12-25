import type { VoiceLine } from '../content/scenes.ts';
import type { AudioOutput } from './audioOutput.ts';
import type { Recordings } from './recordings.ts';
import { buildCues, estimateDuration, type SubtitleCue } from './subtitles.ts';

/** Ostatni napis zostaje chwilę po głosie, żeby dało się go doczytać. */
const LINGER_S = 1.2;

interface Playback {
  cues: SubtitleCue[];
  startedAt: number;
  durationS: number;
  source: AudioBufferSourceNode | null;
}

/**
 * Odtwarza kwestie i podaje napis pasujący do chwili nagrania. Zegarem jest kontekst dźwięku,
 * więc wstrzymanie dźwięku zatrzymuje też napisy. Gdy pliku brakuje, zostają same napisy.
 */
export class SpeechPlayer {
  private readonly output: AudioOutput;
  private readonly recordings: Recordings;
  private playback: Playback | null = null;

  constructor(output: AudioOutput, recordings: Recordings) {
    this.output = output;
    this.recordings = recordings;
  }

  /** Czy ktoś właśnie mówi. Ostatni napis może zostać na tabliczce dłużej. */
  get isSpeaking(): boolean {
    return this.playback !== null && this.elapsedS < this.playback.durationS;
  }

  play(line: VoiceLine): void {
    const { context, speech } = this.output;
    this.stop();
    const recording = this.recordings.get(line.plik);
    let source: AudioBufferSourceNode | null = null;
    if (recording) {
      source = new AudioBufferSourceNode(context, { buffer: recording });
      source.connect(speech);
      source.start();
    }
    const durationS = recording?.duration ?? estimateDuration(line.tekst);
    const cues = buildCues(line.tekst, durationS, recording && line.napisy_od_s);
    this.playback = { cues, startedAt: context.currentTime, durationS, source };
  }

  stop(): void {
    this.playback?.source?.stop();
    this.playback = null;
  }

  /** Napis na tę chwilę albo `null`, gdy nie ma czego pokazać. */
  currentSubtitle(): string | null {
    if (!this.playback) {
      return null;
    }
    const { cues, durationS } = this.playback;
    const { elapsedS } = this;
    if (elapsedS >= durationS + LINGER_S) {
      this.playback = null;
      return null;
    }
    return (cues.find((cue) => elapsedS < cue.toS) ?? cues.at(-1)!).text;
  }

  /** Czas od początku kwestii, który gracz właśnie słyszy. Głośniki gogli grają z opóźnieniem. */
  private get elapsedS(): number {
    const { currentTime, outputLatency } = this.output.context;
    return currentTime - (outputLatency || 0) - this.playback!.startedAt;
  }
}
