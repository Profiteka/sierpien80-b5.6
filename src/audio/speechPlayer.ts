import type { VoiceLine } from '../content/scenes.ts';
import type { AudioOutput } from './audioOutput.ts';
import { buildCues, estimateDuration, type SubtitleCue } from './subtitles.ts';

const DECODE_SAMPLE_RATE = 48_000;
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
  private readonly recordings = new Map<string, AudioBuffer>();
  private playback: Playback | null = null;

  constructor(output: AudioOutput) {
    this.output = output;
  }

  /** Czy ktoś właśnie mówi. Ostatni napis może zostać na tabliczce dłużej. */
  get isSpeaking(): boolean {
    return this.playback !== null && this.elapsedS < this.playback.durationS;
  }

  async preload(line: VoiceLine): Promise<void> {
    if (this.recordings.has(line.id)) {
      return;
    }
    try {
      const response = await fetch(line.plik);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      // Kontekst offline dekoduje dźwięk bez zgody użytkownika na odtwarzanie.
      const decoder = new OfflineAudioContext(1, 1, DECODE_SAMPLE_RATE);
      this.recordings.set(line.id, await decoder.decodeAudioData(await response.arrayBuffer()));
    } catch (error) {
      console.warn(`Brak nagrania ${line.id}. Kwestia będzie tylko w napisach.`, error);
    }
  }

  play(line: VoiceLine): void {
    const { context } = this.output;
    if (!context) {
      return;
    }
    this.stop();
    const recording = this.recordings.get(line.id);
    let source: AudioBufferSourceNode | null = null;
    if (recording) {
      source = context.createBufferSource();
      source.buffer = recording;
      source.connect(context.destination);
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
    const { currentTime, outputLatency } = this.output.context!;
    return currentTime - (outputLatency || 0) - this.playback!.startedAt;
  }
}
