import { type Object3D, Quaternion, Vector3 } from '@iwsdk/core';
import { createEcho } from './synthesis.ts';

/** Głośność odgłosów, gdy ktoś mówi, i czas przejścia w obie strony. */
const DUCKED_LEVEL = 0.4;
const DUCK_S = { down: 0.12, up: 0.5 } as const;
const ECHO_LEVEL = 0.3;

const FORWARD = new Vector3(0, 0, -1);
const UP = new Vector3(0, 1, 0);

/**
 * Wyjście dźwięku. Mowa i odgłosy mają osobne tory: gdy ktoś mówi, odgłosy cichną. Ogranicznik pilnuje,
 * żeby suma nie była za głośna. Twórz w obsłudze kliknięcia, bo tylko wtedy przeglądarka pozwala grać.
 */
export class AudioOutput {
  readonly context = new AudioContext();
  readonly speech = new GainNode(this.context);
  readonly effects = new GainNode(this.context);
  /** Odbicie od hal i kadłuba. Podłączaj tu źródła, które mają brzmieć z otwartej przestrzeni. */
  readonly echo = new ConvolverNode(this.context, { disableNormalization: true, buffer: createEcho(this.context) });

  private isDucked = false;

  constructor() {
    const { context } = this;
    const limiter = new DynamicsCompressorNode(context, {
      threshold: -2,
      knee: 0,
      ratio: 20,
      attack: 0.002,
      release: 0.2,
    });
    limiter.connect(context.destination);
    this.speech.connect(limiter);
    this.effects.connect(limiter);
    this.echo.connect(new GainNode(context, { gain: ECHO_LEVEL })).connect(this.effects);
  }

  /** Wstrzymanie zatrzymuje naraz mowę, odgłosy i zegar napisów. Potem wszystko rusza od tego samego miejsca. */
  setPaused(paused: boolean): void {
    void (paused ? this.context.suspend() : this.context.resume());
  }

  /**
   * Miejsce w scenie, z którego dobiega dźwięk, gdziekolwiek obróci się głowa. Odległość niczego nie
   * ścisza: głośność każdego dźwięku jest w danych sceny.
   * @param track tor, do którego trafia dźwięk: odgłosy albo mowa
   */
  at([positionX, positionY, positionZ]: readonly [number, number, number], track: AudioNode = this.effects): PannerNode {
    const place = new PannerNode(this.context, {
      panningModel: 'HRTF',
      rolloffFactor: 0,
      channelCount: 1,
      channelCountMode: 'explicit',
      positionX,
      positionY,
      positionZ,
    });
    place.connect(track);
    return place;
  }

  /** Wywołuj co klatkę: słuchacz ma położenie i zwrot głowy gracza. */
  update(head: Object3D, someoneSpeaks: boolean): void {
    this.placeListener(head);
    if (someoneSpeaks !== this.isDucked) {
      this.isDucked = someoneSpeaks;
      const [level, timeS] = someoneSpeaks ? [DUCKED_LEVEL, DUCK_S.down] : [1, DUCK_S.up];
      this.effects.gain.setTargetAtTime(level, this.context.currentTime, timeS);
    }
  }

  private placeListener(head: Object3D): void {
    const { listener } = this.context;
    const position = head.getWorldPosition(new Vector3());
    const rotation = head.getWorldQuaternion(new Quaternion());
    const forward = FORWARD.clone().applyQuaternion(rotation);
    const up = UP.clone().applyQuaternion(rotation);
    listener.positionX.value = position.x;
    listener.positionY.value = position.y;
    listener.positionZ.value = position.z;
    listener.forwardX.value = forward.x;
    listener.forwardY.value = forward.y;
    listener.forwardZ.value = forward.z;
    listener.upX.value = up.x;
    listener.upY.value = up.y;
    listener.upZ.value = up.z;
  }
}
