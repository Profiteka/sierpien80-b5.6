export interface FrameSummary {
  frames: number;
  /** Średnia liczba klatek na sekundę. */
  averageFps: number;
  /** Klatki na sekundę liczone z 1% najdłuższych klatek. */
  worstFps: number;
}

const BIN_MS = 0.1;
const BIN_COUNT = 2500;
const WORST_SHARE = 0.01;

/** Rozkład czasów klatek. Stały rozmiar w pamięci bez względu na długość sceny. */
class FrameHistogram {
  private readonly bins = new Uint32Array(BIN_COUNT);
  private frames = 0;
  private totalMs = 0;

  add(frameMs: number): void {
    this.bins[toBin(frameMs)]++;
    this.frames++;
    this.totalMs += frameMs;
  }

  remove(frameMs: number): void {
    this.bins[toBin(frameMs)]--;
    this.frames--;
    this.totalMs -= frameMs;
  }

  clear(): void {
    this.bins.fill(0);
    this.frames = 0;
    this.totalMs = 0;
  }

  summarize(): FrameSummary {
    if (this.frames === 0) {
      return { frames: 0, averageFps: 0, worstFps: 0 };
    }
    let remaining = Math.max(1, Math.round(this.frames * WORST_SHARE));
    const worstCount = remaining;
    let worstMs = 0;
    for (let bin = BIN_COUNT - 1; bin >= 0 && remaining > 0; bin--) {
      const taken = Math.min(this.bins[bin], remaining);
      worstMs += taken * (bin + 0.5) * BIN_MS;
      remaining -= taken;
    }
    return {
      frames: this.frames,
      averageFps: (1000 * this.frames) / this.totalMs,
      worstFps: (1000 * worstCount) / worstMs,
    };
  }
}

function toBin(frameMs: number): number {
  return Math.min(BIN_COUNT - 1, Math.max(0, Math.floor(frameMs / BIN_MS)));
}

/** Mierzy płynność: w ruchomym oknie ostatnich klatek i dla całej sceny. */
export class FrameStats {
  private readonly recent: Float64Array;
  private readonly recentHistogram = new FrameHistogram();
  private readonly totalHistogram = new FrameHistogram();
  private next = 0;
  private filled = 0;

  constructor(windowFrames = 900) {
    this.recent = new Float64Array(windowFrames);
  }

  add(frameMs: number): void {
    if (this.filled === this.recent.length) {
      this.recentHistogram.remove(this.recent[this.next]);
    } else {
      this.filled++;
    }
    this.recent[this.next] = frameMs;
    this.next = (this.next + 1) % this.recent.length;
    this.recentHistogram.add(frameMs);
    this.totalHistogram.add(frameMs);
  }

  reset(): void {
    this.next = 0;
    this.filled = 0;
    this.recentHistogram.clear();
    this.totalHistogram.clear();
  }

  recentSummary(): FrameSummary {
    return this.recentHistogram.summarize();
  }

  totalSummary(): FrameSummary {
    return this.totalHistogram.summarize();
  }
}
