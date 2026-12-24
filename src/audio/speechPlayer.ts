import type { VoiceLine } from '../content/scenes.ts';
import { buildCues, estimateDuration, type SubtitleCue } from './subtitles.ts';

const DECODE_SAMPLE_RATE = 48_000;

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
  private context: AudioContext | null = null;
  private playback: Playback | null = null;
  private readonly recordings = new Map<string, AudioBuffer>();

  async preload(line: VoiceLine): Promise<void> {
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

  /** Wywołuj w obsłudze kliknięcia: tylko wtedy przeglądarka pozwala włączyć dźwięk. */
  unlock(): void {
    this.context ??= new AudioContext();
    void this.context.resume();
  }

  play(line: VoiceLine): void {
    const { context } = this;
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
    this.playback = { cues: buildCues(line.tekst, durationS), startedAt: context.currentTime, durationS, source };
  }

  stop(): void {
    this.playback?.source?.stop();
    this.playback = null;
  }

  setPaused(paused: boolean): void {
    if (paused) {
      void this.context?.suspend();
    } else {
      void this.context?.resume();
    }
  }

  /** Napis na tę chwilę albo `null`, gdy nikt nie mówi. */
  currentSubtitle(): string | null {
    if (!this.context || !this.playback) {
      return null;
    }
    const elapsed = this.context.currentTime - this.playback.startedAt;
    if (elapsed >= this.playback.durationS) {
      this.playback = null;
      return null;
    }
    return this.playback.cues.find((cue) => elapsed < cue.toS)?.text ?? null;
  }
}
