import type { VoiceLine } from '../content/scenes.ts';
import type { Subtitle } from '../ui/subtitlePlate.ts';
import type { AudioOutput } from './audioOutput.ts';
import type { Recordings } from './recordings.ts';
import { buildCues, estimateDuration, type SubtitleCue } from './subtitles.ts';

/** Ostatni napis zostaje chwilę po głosie, żeby dało się go doczytać. */
const LINGER_S = 1.2;

interface Playback {
  /** Podpis pod napisami. Lektor go nie ma, bo nikogo nie gra. */
  speaker: string | undefined;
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

  /** @param outlet miejsce, z którego dobiega głos. Bez niego słychać go tak samo z każdej strony, jak lektora. */
  play(line: VoiceLine, outlet: AudioNode = this.output.speech): void {
    const { context } = this.output;
    this.stop();
    const recording = this.recordings.get(line.plik);
    let source: AudioBufferSourceNode | null = null;
    if (recording) {
      source = new AudioBufferSourceNode(context, { buffer: recording });
      source.connect(outlet);
      source.start();
    }
    const durationS = recording?.duration ?? estimateDuration(line.tekst);
    const cues = buildCues(line.tekst, durationS, recording && line.napisy_od_s);
    this.playback = { speaker: signatureOf(line), cues, startedAt: context.currentTime, durationS, source };
  }

  stop(): void {
    this.playback?.source?.stop();
    this.playback = null;
  }

  /** Napis na tę chwilę albo `null`, gdy nie ma czego pokazać. */
  currentSubtitle(): Subtitle | null {
    if (!this.playback) {
      return null;
    }
    const { cues, durationS, speaker } = this.playback;
    const { elapsedS } = this;
    if (elapsedS >= durationS + LINGER_S) {
      this.playback = null;
      return null;
    }
    const { text } = cues.find((cue) => elapsedS < cue.toS) ?? cues.at(-1)!;
    return { text, ...(speaker && { speaker }) };
  }

  /** Czas od początku kwestii, który gracz właśnie słyszy. Głośniki gogli grają z opóźnieniem. */
  private get elapsedS(): number {
    const { currentTime, outputLatency } = this.output.context;
    return currentTime - (outputLatency || 0) - this.playback!.startedAt;
  }
}

function signatureOf({ rola }: VoiceLine): string | undefined {
  return rola === 'lektor' ? undefined : rola.charAt(0).toLocaleUpperCase('pl') + rola.slice(1);
}
