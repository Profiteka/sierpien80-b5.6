import type { AudioOutput } from './audioOutput.ts';

/** Głośność silnika na pierwszym i drugim biegu. Lektor ma być zawsze wyraźnie głośniejszy. */
const MOTOR_LEVELS = [0.03, 0.042] as const;
const FAST_PITCH = 1.3;
/** Wysokości składowych dźwięku silnika względem tonu podstawowego. */
const MOTOR_TONES = [1, 2.01, 3.02] as const;

/** Składowe brzęku stali: wysokość w hercach, głośność i czas wybrzmiewania w sekundach. */
const CLANG = [
  [196, 0.1, 0.9],
  [437, 0.07, 0.7],
  [698, 0.05, 0.5],
  [1130, 0.03, 0.3],
  [1810, 0.015, 0.2],
] as const;

/** Odgłosy żurawia gracza, tworzone w przeglądarce: dwa silniki i stuk stali o podpory. */
export class CraneSounds {
  private readonly context: AudioContext | null;
  private readonly slewMotor: Motor | null;
  private readonly hoistMotor: Motor | null;

  constructor({ context }: AudioOutput) {
    this.context = context;
    this.slewMotor = context && new Motor(context, 92);
    this.hoistMotor = context && new Motor(context, 131);
  }

  /** Biegi obu dźwigni. Liczy się wielkość, bo kierunku ruchu nie słychać. */
  run(slewGear: number, hoistGear: number): void {
    this.slewMotor?.run(Math.abs(slewGear));
    this.hoistMotor?.run(Math.abs(hoistGear));
  }

  /** Ładunek stanął na podporach. */
  clang(): void {
    const { context } = this;
    if (!context) {
      return;
    }
    const now = context.currentTime;
    for (const [pitchHz, level, decayS] of CLANG) {
      const tone = new OscillatorNode(context, { type: 'triangle', frequency: pitchHz });
      const gain = new GainNode(context, { gain: 0 });
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.008);
      gain.gain.setTargetAtTime(0, now + 0.008, decayS / 4);
      tone.connect(gain).connect(context.destination);
      tone.start(now);
      tone.stop(now + 2 * decayS);
    }
  }

  dispose(): void {
    this.slewMotor?.dispose();
    this.hoistMotor?.dispose();
  }
}

/** Buczenie silnika elektrycznego. Na drugim biegu jest głośniejsze i wyższe. */
class Motor {
  private readonly context: AudioContext;
  private readonly pitchHz: number;
  private readonly tones: OscillatorNode[];
  private readonly volume: GainNode;
  private gear = 0;

  constructor(context: AudioContext, pitchHz: number) {
    this.context = context;
    this.pitchHz = pitchHz;
    this.volume = new GainNode(context, { gain: 0 });
    const muffle = new BiquadFilterNode(context, { type: 'lowpass', frequency: 620 });
    muffle.connect(this.volume).connect(context.destination);
    this.tones = MOTOR_TONES.map((ratio) => {
      const tone = new OscillatorNode(context, { type: 'sawtooth', frequency: pitchHz * ratio });
      tone.connect(muffle);
      tone.start();
      return tone;
    });
  }

  run(gear: number): void {
    if (gear === this.gear) {
      return;
    }
    this.gear = gear;
    const now = this.context.currentTime;
    this.volume.gain.setTargetAtTime(gear === 0 ? 0 : MOTOR_LEVELS[gear - 1], now, 0.07);
    if (gear > 0) {
      const pitchHz = this.pitchHz * (gear === 2 ? FAST_PITCH : 1);
      this.tones.forEach((tone, i) => tone.frequency.setTargetAtTime(pitchHz * MOTOR_TONES[i], now, 0.09));
    }
  }

  dispose(): void {
    this.tones.forEach((tone) => tone.stop());
    this.volume.disconnect();
  }
}
