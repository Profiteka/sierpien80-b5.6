/** Losowość, która przy każdym uruchomieniu daje to samo: scena wygląda zawsze tak samo. */
export class SeededRandom {
  private state: number;

  constructor(seed: number) {
    this.state = seed;
  }

  /** Liczba od `min` do `max`. */
  between(min: number, max: number): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return min + (((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296) * (max - min);
  }

  pick<T>(options: readonly T[]): T {
    return options[Math.floor(this.between(0, options.length))];
  }
}
