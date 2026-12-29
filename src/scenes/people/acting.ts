import { mix, smooth } from '../../curves.ts';
import type { Point3 } from '../solidBuilder.ts';
import { type Gait, STROLL, walk } from './gait.ts';
import type { Stride } from './journey.ts';
import { type MoveName, MOVES } from './moveLibrary.ts';
import { phaseAt } from './moves.ts';
import type { Stance } from './skeleton.ts';
import { mixStances, type Shares, withRightArm } from './stanceMix.ts';

/** Im dalej mają dłonie, tym dłużej trwa u żywego człowieka zmiana pozy. */
const CHANGE_S = { least: 0.4, perMeter: 0.6 } as const;
/** Zmianę zaczyna wzrok, potem rusza tułów, a dłonie kończą ostatnie. Od której do której części przejścia rusza się co. */
const WINDOWS = { head: [0, 0.7], torso: [0.03, 0.9], hands: [0.08, 1], feet: [0, 0.6] } as const satisfies Record<keyof Shares, readonly [number, number]>;
/** Tyle trwa podniesienie ręki do gestu i opuszczenie jej. */
const GESTURE_S = 0.6;
/** Przy zwalnianiu krok skraca się do tej części pełnego. */
const SHORTEST_STEP = 0.5;

/** Skąd bierze się poza: z ruchu, z chodu albo z chwili, w której przerwano inne przejście. */
interface Source {
  move: MoveName | null;
  stance(): Stance;
}

/** Osobny ruch prawej ręki. */
interface Gesture {
  source: Source;
  /** Od 0 do 1: jak bardzo ręką rządzi już gest. */
  share: number;
  isEnding: boolean;
  /** Poza ręki z chwili, w której ten gest przerwał poprzedni, i ile czasu od niej minęło. */
  before: Stance | null;
  passedS: number;
}

/** Co robi aktor: obecny ruch, przejście do niego z poprzedniego i osobny gest prawej ręki. */
export class Acting {
  private readonly offsetS: number;
  private readonly gazing: (stance: Stance) => Stance;
  private clockS = 0;
  private startS = 0;
  private now: Source;
  private before: Source | null = null;
  private change = { passedS: 0, lastsS: 1 };
  private gesture: Gesture | null = null;
  private steps = { phase: 0, goneM: 0, gait: STROLL };
  private readonly walking: Source = { move: null, stance: () => this.gazing(walk(this.steps.phase, this.steps.gait)) };

  /**
   * @param offset od 0 do 1, żeby osoby o tym samym ruchu nie poruszały się równo
   * @param gazing dodaje do pozy spojrzenie. Robi to przed łączeniem póz, bo dłonie oparte o kratę zostają
   *   na miejscu, gdy tułów obraca się za wzrokiem, a pozostałe idą za nim
   */
  constructor(move: MoveName, offset: number, gazing: (stance: Stance) => Stance) {
    this.gazing = gazing;
    this.offsetS = offset * MOVES[move].loop;
    this.startS = -this.offsetS;
    this.now = this.playing(move, this.startS);
  }

  /** Ruch, do którego zmierza. `null` oznacza chód. */
  get move(): MoveName | null {
    return this.now.move;
  }

  /** Część pętli obecnego ruchu. */
  get phase(): number {
    return this.now.move ? phaseAt(MOVES[this.now.move], this.clockS - this.startS, 0) : 0;
  }

  /** Czy cały jest już w swoim ruchu. */
  get isSteady(): boolean {
    return this.now.move !== null && this.before === null && this.gesture === null;
  }

  get stance(): Stance {
    let { now: { stance } } = this;
    let result = stance();
    if (this.before) {
      const { passedS, lastsS } = this.change;
      const share = (part: keyof Shares) => smooth(WINDOWS[part][0], WINDOWS[part][1], passedS / lastsS);
      result = mixStances(this.before.stance(), result, { head: share('head'), torso: share('torso'), hands: share('hands'), feet: share('feet') });
    }
    const { gesture } = this;
    if (!gesture) {
      return result;
    }
    const arm = gesture.source.stance();
    const shown = gesture.before ? withRightArm(gesture.before, arm, smooth(0, GESTURE_S, gesture.passedS)) : arm;
    return withRightArm(result, shown, smooth(0, 1, gesture.share));
  }

  /** Przechodzi do ruchu i zaczyna go od początku. */
  perform(move: MoveName): void {
    if (move === this.now.move) {
      return;
    }
    const from = this.stance;
    this.before = this.before ? { move: null, stance: () => from } : this.now;
    this.startS = this.clockS;
    this.now = this.playing(move, this.startS);
    this.change = { passedS: 0, lastsS: timeBetween(from, this.now.stance()) };
  }

  /** Prawa ręka wykonuje osobny ruch, na przykład macha w trakcie chodu. `null` kończy gest. */
  gestureWith(move: MoveName | null): void {
    if (move) {
      const before = this.gesture ? this.stance : null;
      this.gesture = { source: this.playing(move, this.clockS), share: before ? 1 : 0, isEnding: false, before, passedS: 0 };
    } else if (this.gesture) {
      this.gesture.isEnding = true;
    }
  }

  /** Idzie. Gdy zwalnia i staje, kroki są krótsze, więc stopy się nie ślizgają. Aktor pojawia się w scenie już w marszu. */
  stepAlong({ goneM, pace }: Stride, gait: Gait): void {
    const strideM = gait.strideM * mix(SHORTEST_STEP, 1, pace);
    const phase = (this.steps.phase + (goneM - this.steps.goneM) / strideM) % 1;
    this.steps = { phase, goneM, gait: { strideM, arms: gait.arms * pace, leanDeg: gait.leanDeg * pace, sway: gait.sway * mix(0.6, 1, pace) } };
    this.now = this.walking;
    this.before = null;
  }

  update(deltaS: number): void {
    this.clockS += deltaS;
    this.change.passedS += deltaS;
    if (this.change.passedS >= this.change.lastsS) {
      this.before = null;
    }
    const { gesture } = this;
    if (gesture) {
      gesture.passedS += deltaS;
      gesture.share = Math.min(1, gesture.share + ((gesture.isEnding ? -1 : 1) * deltaS) / GESTURE_S);
      this.gesture = gesture.share > 0 ? gesture : null;
    }
  }

  private playing(move: MoveName, startS: number): Source {
    return { move, stance: () => this.gazing(MOVES[move].pose(phaseAt(MOVES[move], this.clockS - startS, 0))) };
  }
}

function timeBetween(from: Stance, to: Stance): number {
  const apart = (a: Point3, b: Point3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  return CHANGE_S.least + CHANGE_S.perMeter * Math.max(apart(from.handL, to.handL), apart(from.handR, to.handR));
}
