import { AdditiveBlending, BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry } from '@iwsdk/core';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import scena1 from '../../../../content/scena1.json' with { type: 'json' };
import { createGlowTexture } from '../../../ui/glow.ts';
import { facePlayer } from '../yard/sun.ts';

const SPOTS = scena1.ludzie.stanowiska.filter(({ praca }) => praca === 'spawanie');
const SIZE_M = 3.4;
const FADE_S = 1.2;

/**
 * Światła spawania na stanowiskach. Jasność faluje wolniej niż dwa razy na sekundę, bo szybkie błyski
 * są w VR zakazane.
 */
export class WeldingLights {
  readonly object: Mesh;

  private readonly colors: BufferAttribute;
  private clockS = 0;
  private stoppedS = 0;
  private isWorking = true;

  constructor() {
    const quads = SPOTS.map(({ x_m, z_m, podloga_m = 0 }) =>
      facePlayer(new PlaneGeometry(SIZE_M, SIZE_M), [x_m, podloga_m + 0.7, z_m]),
    );
    const geometry = mergeGeometries(quads);
    this.colors = new BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 3), 3);
    geometry.setAttribute('color', this.colors);
    const material = new MeshBasicMaterial({
      map: createGlowTexture('214, 230, 255', [1, 0.32, 0.12, 0.03, 0]),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
      toneMapped: false,
    });
    this.object = new Mesh(geometry, material);
    this.object.renderOrder = 4;
  }

  /** Spawacze przerywają pracę jeden po drugim. */
  stop(): void {
    this.isWorking = false;
  }

  update(deltaS: number): void {
    this.clockS += deltaS;
    this.stoppedS += this.isWorking ? 0 : deltaS;
    SPOTS.forEach((_, spot) => {
      const time = this.clockS + spot * 3.7;
      // Kilka sekund spawania, chwila przerwy, a w trakcie łagodne falowanie.
      const burst = smooth(Math.sin(time * 0.62) * 2.2 + 0.9);
      const flicker = 0.72 + 0.18 * Math.sin(time * 8.3) + 0.1 * Math.sin(time * 5.1 + spot);
      const ending = 1 - smooth((this.stoppedS - spot * 1.1) / FADE_S);
      const light = burst * flicker * ending;
      for (let corner = 0; corner < 4; corner++) {
        this.colors.setXYZ(spot * 4 + corner, light, light, light);
      }
    });
    this.colors.needsUpdate = true;
    this.object.visible = this.stoppedS < SPOTS.length * 1.1 + FADE_S;
  }
}

function smooth(value: number): number {
  const share = Math.min(1, Math.max(0, value));
  return share * share * (3 - 2 * share);
}
