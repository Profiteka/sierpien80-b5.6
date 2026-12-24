import type { WebGLRenderer } from '@iwsdk/core';
import type { FrameRateInfo } from '../xr/frameRate.ts';
import type { ErrorLog } from './errorLog.ts';
import { FrameStats, type FrameSummary } from './frameStats.ts';

/** Zbiera pomiary jednej sceny i podaje je jako wiersze tekstu dla obu nakładek diagnostycznych. */
export class Monitor {
  frameRate: FrameRateInfo | null = null;

  private readonly renderer: WebGLRenderer;
  private readonly errors: ErrorLog;
  private readonly frames = new FrameStats();
  private lastFrameAt: number | null = null;
  private stageName = '–';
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

  lines(): string[] {
    const [error] = this.errors.latest;
    return [
      `Etap: ${this.stageName}`,
      `Kl./s teraz: ${formatFrames(this.frames.recentSummary())}`,
      `Kl./s cała scena: ${formatFrames(this.frames.totalSummary())}`,
      `Rysowanie: ${format(this.drawCalls.now)} (maks. ${format(this.drawCalls.max)})`,
      `Trójkąty: ${format(this.triangles.now)} (maks. ${format(this.triangles.max)})`,
      `Odświeżanie: ${this.frameRate?.current ?? '–'} Hz (gogle: ${this.frameRate?.supported.join(', ') || '–'})`,
      `Błędy: ${error ? `${error.text} (×${error.count})` : 'brak'}`,
    ];
  }
}

function formatFrames({ frames, averageFps, worstFps }: FrameSummary): string {
  return frames === 0 ? '–' : `${format(averageFps, 1)} śr., ${format(worstFps, 1)} najgorszy 1%`;
}

function format(value: number, digits = 0): string {
  return value.toLocaleString('pl-PL', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
