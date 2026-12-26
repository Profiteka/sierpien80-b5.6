import type { AudioOutput } from '../../audio/audioOutput.ts';
import { createStrike } from '../../audio/struckObject.ts';
import { SeededRandom } from '../../random.ts';
import { SPACE } from './craneState.ts';
import { around, inPlayerSpace } from './yard/polar.ts';

/** Głośność silnika na pierwszym i drugim biegu. Lektor ma być zawsze wyraźnie głośniejszy. */
const MOTOR_LEVELS = [0.02, 0.028] as const;
const FAST_PITCH = 1.3;
/** Wysokości składowych dźwięku silnika względem tonu podstawowego. */
const MOTOR_TONES = [1, 2.01, 3.02] as const;

/** Sekcja kadłuba stająca na podporach: niski, długi brzęk. */
const LANDING = { lowHz: 95, highHz: 1700, tones: 40, damping: 0.0045, contactMs: 1.5 } as const;
const LANDING_LEVEL = 0.5;

/** Odgłosy żurawia gracza, tworzone w przeglądarce: dwa silniki i stuk stali o podpory. */
export class CraneSounds {
  private readonly audio: AudioOutput;
  private readonly slewMotor: Motor;
  private readonly hoistMotor: Motor;
  private readonly landing: AudioBuffer;
  private readonly landingPlace: PannerNode;

  constructor(audio: AudioOutput) {
    this.audio = audio;
    this.slewMotor = new Motor(audio, 92);
    this.hoistMotor = new Motor(audio, 131);
    this.landing = createStrike(LANDING, new SeededRandom(8));
    const { promien_m, kat_deg, wysokosc_m } = SPACE.podpory;
    this.landingPlace = audio.at(inPlayerSpace(around(promien_m, kat_deg, wysokosc_m)));
  }

  /** Biegi obu dźwigni. Liczy się wielkość, bo kierunku ruchu nie słychać. */
  run(slewGear: number, hoistGear: number): void {
    this.slewMotor.run(Math.abs(slewGear));
    this.hoistMotor.run(Math.abs(hoistGear));
  }

  /** Ładunek stanął na podporach. */
  clang(): void {
    const { context, echo } = this.audio;
    const source = new AudioBufferSourceNode(context, { buffer: this.landing });
    const volume = new GainNode(context, { gain: LANDING_LEVEL });
    source.connect(volume).connect(this.landingPlace);
    volume.connect(echo);
    source.start();
  }

  dispose(): void {
    this.slewMotor.dispose();
    this.hoistMotor.dispose();
    this.landingPlace.disconnect();
  }
}

/** Buczenie silnika elektrycznego. Na drugim biegu jest głośniejsze i wyższe. */
class Motor {
  private readonly context: AudioContext;
  private readonly pitchHz: number;
  private readonly tones: OscillatorNode[];
  private readonly volume: GainNode;
  private gear = 0;

  constructor({ context, effects }: AudioOutput, pitchHz: number) {
    this.context = context;
    this.pitchHz = pitchHz;
    this.volume = new GainNode(context, { gain: 0 });
    const muffle = new BiquadFilterNode(context, { type: 'lowpass', frequency: 620 });
    muffle.connect(this.volume).connect(effects);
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
