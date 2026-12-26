import { Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, RingGeometry } from '@iwsdk/core';
import { HINT_COLOR } from '../config.ts';
import { smooth } from './people/moves.ts';
import type { Point3 } from './solidBuilder.ts';

export interface SoundSignOptions {
  place: Point3;
  /** Kierunek, w który zwrócone są pierścienie: 0 to strona +Z. */
  yaw: number;
  /** Pierścień rośnie od najmniejszego do największego promienia. */
  radiusM: { from: number; to: number };
  lastsS: number;
}

const RINGS = 3;
/** Czas wzrostu jednego pierścienia. Następny rusza po jednej trzeciej tego czasu. */
const GROWTH_S = 2.7;
const FADE_S = 1;
/** Żółty pierścień ma ciemne brzegi, bo sam ginąłby na tle jasnego nieba. Kolory od środka na zewnątrz. */
const EDGE = '#1d2836';
const BANDS = [EDGE, HINT_COLOR, HINT_COLOR, HINT_COLOR, EDGE] as const;
const SIDES = 48;

/** Żółte pierścienie rozchodzące się od źródła dźwięku. Pokazują, skąd dobiega, także temu, kto go nie słyszy. */
export class SoundSign {
  readonly object = new Group();

  private readonly options: SoundSignOptions;
  private readonly rings: readonly Mesh<RingGeometry, MeshBasicMaterial>[];
  private shownS = Infinity;

  constructor(options: SoundSignOptions) {
    this.options = options;
    const shape = createRing();
    this.rings = Array.from(
      { length: RINGS },
      () => new Mesh(shape, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, depthWrite: false, fog: false, toneMapped: false })),
    );
    this.object.add(...this.rings);
    this.object.position.set(...options.place);
    this.object.rotation.y = options.yaw;
    this.object.visible = false;
  }

  show(): void {
    this.shownS = 0;
  }

  update(deltaS: number): void {
    this.shownS += deltaS;
    const { radiusM, lastsS } = this.options;
    this.object.visible = this.shownS < lastsS;
    if (!this.object.visible) {
      return;
    }
    const strength = smooth(0, FADE_S, this.shownS) * (1 - smooth(lastsS - FADE_S, lastsS, this.shownS));
    this.rings.forEach((ring, index) => {
      const growth = (this.shownS / GROWTH_S + index / RINGS) % 1;
      ring.scale.setScalar(radiusM.from + (radiusM.to - radiusM.from) * growth);
      ring.material.opacity = strength * smooth(0, 0.15, growth) * (1 - growth ** 3);
    });
  }
}

function createRing(): RingGeometry {
  const ring = new RingGeometry(0.84, 1, SIDES, BANDS.length - 1);
  const colors = BANDS.flatMap((band) => Array.from({ length: SIDES + 1 }, () => new Color(band).toArray()).flat());
  ring.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return ring;
}
