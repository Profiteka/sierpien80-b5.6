import type { WebGLRenderer } from 'three';
import type { SceneNumber } from '../content/scenes.ts';
import type { ErrorLog } from './errorLog.ts';
import { FrameStats, type FrameSummary } from './frameStats.ts';
import { LostFrames } from './lostFrames.ts';

const NO_STAGE = '–';

/** Zbiera pomiary scen i podaje je jako wiersze tekstu dla obu nakładek diagnostycznych. */
export class Monitor {
  /** Częstotliwość odświeżania sesji w hercach. */
  frameRateHz: number | null = null;

  private readonly renderer: WebGLRenderer;
  private readonly errors: ErrorLog;
  private readonly frames = new FrameStats();
  /** Wyniki scen zagranych przed bieżącą. */
  private readonly finished = new Map<SceneNumber, FrameSummary>();
  private scene: SceneNumber = 1;
  private lost = new LostFrames();
  private lastFrameAt: number | null = null;
  /** Czas pracy procesora w ostatniej klatce. */
  private workMs = 0;
  private stageName = NO_STAGE;
  private drawCalls = { now: 0, max: 0 };
  private triangles = { now: 0, max: 0 };

  constructor(renderer: WebGLRenderer, errors: ErrorLog) {
    this.renderer = renderer;
    this.errors = errors;
  }

  /** Zaczyna pomiar sceny. Wynik poprzedniej zostaje zapamiętany. */
  begin(scene: SceneNumber): void {
    this.keepResult();
    this.scene = scene;
    this.frames.reset();
    this.lost = new LostFrames();
    this.lastFrameAt = null;
    this.stageName = NO_STAGE;
    this.drawCalls = { now: 0, max: 0 };
    this.triangles = { now: 0, max: 0 };
  }

  /**
   * Dodaje klatkę. Czas i liczniki rysowania dotyczą klatki poprzedniej, bo bieżąca jeszcze nie powstała. Dlatego
   * pierwsze wywołanie tylko zaczyna pomiar: przed nim scena była rysowana w całości za zasłoniętym obrazem.
   */
  sample(nowMs: number, stageName: string): void {
    this.stageName = stageName;
    if (this.lastFrameAt !== null) {
      this.addFrame(nowMs - this.lastFrameAt);
    }
    this.lastFrameAt = nowMs;
  }

  private addFrame(frameMs: number): void {
    this.frames.add(frameMs);
    if (this.frameRateHz !== null) {
      this.lost.add(frameMs, this.workMs, 1000 / this.frameRateHz, this.stageName);
    }
    const { calls, triangles } = this.renderer.info.render;
    this.drawCalls = { now: calls, max: Math.max(this.drawCalls.max, calls) };
    this.triangles = { now: triangles, max: Math.max(this.triangles.max, triangles) };
  }

  /** Wywołaj, gdy klatka jest już narysowana. Praca procesora trwa od `sample` do tej chwili. */
  finish(nowMs: number): void {
    this.workMs = this.lastFrameAt === null ? 0 : nowMs - this.lastFrameAt;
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

  /** Płynność każdej zagranej sceny. Gdy scena była grana kilka razy, liczy się ostatni raz. */
  results(): string[] {
    this.keepResult();
    return [...this.finished].map(([scene, result]) => `Scena ${scene}: średnio ${formatFrames(result)}`);
  }

  private keepResult(): void {
    const result = this.frames.totalSummary();
    if (result.frames > 0) {
      this.finished.set(this.scene, result);
    }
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

  /** Szczegóły dla ekranu startowego. Pomagają znaleźć przyczynę spadków płynności. */
  details(): string[] {
    const { perStage, total, workMs } = this.lost;
    const stages = [...perStage].map(([stage, lost]) => `${stage}: ${lost}`).join(', ');
    const [inTime, late] = [workMs.inTime, workMs.late].map((ms) => (ms === null ? '–' : `${format(ms, 1)} ms`));
    return [`Zgubione klatki: ${total}${stages && ` (${stages})`}`, `Praca procesora: ${inTime}, przed zgubioną klatką: ${late}`];
  }
}

function formatFrames({ frames, averageFps, worstFps }: FrameSummary): string {
  return frames === 0 ? '–' : `${format(averageFps, 1)}, najgorszy 1%: ${format(worstFps, 1)}`;
}

function format(value: number, digits = 0): string {
  return value.toLocaleString('pl-PL', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
