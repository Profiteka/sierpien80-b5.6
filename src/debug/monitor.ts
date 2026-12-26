import type { WebGLRenderer } from '@iwsdk/core';
import type { ErrorLog } from './errorLog.ts';
import { FrameStats, type FrameSummary } from './frameStats.ts';

const NO_STAGE = '–';

/** Zbiera pomiary jednej sceny i podaje je jako wiersze tekstu dla obu nakładek diagnostycznych. */
export class Monitor {
  /** Częstotliwość odświeżania sesji w hercach. */
  frameRateHz: number | null = null;

  private readonly renderer: WebGLRenderer;
  private readonly errors: ErrorLog;
  private readonly frames = new FrameStats();
  private lastFrameAt: number | null = null;
  private stageName = NO_STAGE;
  private drawCalls = { now: 0, max: 0 };
  private triangles = { now: 0, max: 0 };

  constructor(renderer: WebGLRenderer, errors: ErrorLog) {
    this.renderer = renderer;
    this.errors = errors;
  }

  /** Zaczyna pomiar nowej sceny. */
  reset(): void {
    this.frames.reset();
    this.lastFrameAt = null;
    this.stageName = NO_STAGE;
    this.drawCalls = { now: 0, max: 0 };
    this.triangles = { now: 0, max: 0 };
  }

  /** Dodaje klatkę. Liczniki rysowania dotyczą klatki poprzedniej, bo bieżąca jeszcze nie powstała. */
  sample(nowMs: number, stageName: string): void {
    this.stageName = stageName;
    if (this.lastFrameAt !== null) {
      this.frames.add(nowMs - this.lastFrameAt);
    }
    this.lastFrameAt = nowMs;
    const { calls, triangles } = this.renderer.info.render;
    this.drawCalls = { now: calls, max: Math.max(this.drawCalls.max, calls) };
    this.triangles = { now: triangles, max: Math.max(this.triangles.max, triangles) };
  }

  /** Przerwa w pomiarze: czas do następnej klatki się nie liczy. */
  skip(): void {
    this.lastFrameAt = null;
  }

  /** Wynik całej sceny na planszę końcową. Pusty, gdy scena zaczęła się od planszy. */
  summary(): string[] {
    const { frames, averageFps, worstFps } = this.frames.totalSummary();
    if (frames === 0) {
      return [];
    }
    const errors = this.errors.latest.reduce((sum, { count }) => sum + count, 0);
    return [
      `Średnio ${format(averageFps, 1)} klatek na sekundę przy odświeżaniu ${this.frameRateHz ?? '–'} Hz.`,
      `Najgorszy 1%: ${format(worstFps, 1)}. Rysowanie: najwyżej ${format(this.drawCalls.max)}. Błędy: ${errors || 'brak'}.`,
    ];
  }

  lines(): string[] {
    const [error] = this.errors.latest;
    return [
      `Etap: ${this.stageName}`,
      `Klatki teraz: ${formatFrames(this.frames.recentSummary())}`,
      `Cała scena: ${formatFrames(this.frames.totalSummary())}`,
      `Rysowanie: ${format(this.drawCalls.now)} (maks. ${format(this.drawCalls.max)})`,
      `Trójkąty: ${format(this.triangles.now)} (maks. ${format(this.triangles.max)})`,
      `Odświeżanie: ${this.frameRateHz ?? '–'} Hz`,
      `Błędy: ${error ? `${error.text} (×${error.count})` : 'brak'}`,
    ];
  }
}

function formatFrames({ frames, averageFps, worstFps }: FrameSummary): string {
  return frames === 0 ? '–' : `${format(averageFps, 1)}, najgorszy 1%: ${format(worstFps, 1)}`;
}

function format(value: number, digits = 0): string {
  return value.toLocaleString('pl-PL', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
