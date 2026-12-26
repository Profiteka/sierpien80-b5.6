import { Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, RingGeometry } from '@iwsdk/core';
import { smooth } from '../people/moves.ts';
import { SPACE } from './craneState.ts';
import { COLORS } from './palette.ts';
import { around } from './yard/polar.ts';

const { zuraw_z_syrena: SIREN } = SPACE;

const RINGS = 3;
/** Pierścień rośnie od najmniejszego do największego promienia. Następny rusza po jednej trzeciej tego czasu. */
const RADIUS_M = { from: 2, to: 15 } as const;
const GROWTH_S = 2.7;
const FADE_S = 1;
/** Żółty pierścień ma ciemne brzegi, bo sam ginąłby na tle jasnego nieba. Kolory od środka na zewnątrz. */
const EDGE = '#1d2836';
const BANDS = [EDGE, COLORS.hint, COLORS.hint, COLORS.hint, EDGE] as const;
const SIDES = 48;

/** Żółte pierścienie rozchodzące się od żurawia z syreną. Pokazują, skąd dobiega dźwięk, także temu, kto go nie słyszy. */
export class SirenSign {
  readonly object = new Group();

  private readonly rings: readonly Mesh<RingGeometry, MeshBasicMaterial>[];
  private shownS = Infinity;

  constructor() {
    const shape = createRing();
    this.rings = Array.from(
      { length: RINGS },
      () => new Mesh(shape, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, depthWrite: false, fog: false, toneMapped: false })),
    );
    this.object.add(...this.rings);
    this.object.position.set(...around(SIREN.promien_m, SIREN.kat_deg, SIREN.wysokosc_syreny_m));
    this.object.rotation.y = (SIREN.kat_deg * Math.PI) / 180;
    this.object.visible = false;
  }

  show(): void {
    this.shownS = 0;
  }

  update(deltaS: number): void {
    this.shownS += deltaS;
    const { znak_przez_s: lengthS } = SIREN;
    this.object.visible = this.shownS < lengthS;
    if (!this.object.visible) {
      return;
    }
    const strength = smooth(0, FADE_S, this.shownS) * (1 - smooth(lengthS - FADE_S, lengthS, this.shownS));
    this.rings.forEach((ring, index) => {
      const growth = (this.shownS / GROWTH_S + index / RINGS) % 1;
      ring.scale.setScalar(RADIUS_M.from + (RADIUS_M.to - RADIUS_M.from) * growth);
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
