import { AdditiveBlending, BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry } from '@iwsdk/core';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createGlowTexture } from '../../../ui/glow.ts';
import { smooth } from '../../people/moves.ts';
import { WELDING_TIP_M } from '../../people/shipyardMoves.ts';
import { facePlayer } from '../yard/sun.ts';
import type { Worker } from './choreography.ts';

const SIZE_M = 2.8;
const FADE_S = 0.6;

/**
 * Światła spawania przy elektrodach. Jasność faluje wolniej niż dwa razy na sekundę, bo szybkie błyski
 * są w VR zakazane.
 */
export class WeldingLights {
  readonly object: Mesh;

  private readonly welders: readonly Worker[];
  private readonly colors: BufferAttribute;
  private clockS = 0;

  constructor(welders: readonly Worker[]) {
    this.welders = welders;
    const quads = welders.map(({ journey: { from, facing }, floorM }) => {
      const [x, z] = [from[0] + Math.sin(facing) * WELDING_TIP_M.ahead, from[1] + Math.cos(facing) * WELDING_TIP_M.ahead];
      return facePlayer(new PlaneGeometry(SIZE_M, SIZE_M), [x, floorM + WELDING_TIP_M.height, z]);
    });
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

  /** Światło gaśnie, gdy spawacz przerywa pracę. */
  update(deltaS: number, walkS: number): void {
    this.clockS += deltaS;
    this.welders.forEach(({ journey }, index) => {
      const time = this.clockS + index * 3.7;
      // Kilka sekund spawania, chwila przerwy, a w trakcie łagodne falowanie.
      const burst = smooth(0, 1, Math.sin(time * 0.62) * 2.2 + 0.9);
      const flicker = 0.72 + 0.18 * Math.sin(time * 8.3) + 0.1 * Math.sin(time * 5.1 + index);
      const light = burst * flicker * (1 - smooth(journey.departS, journey.departS + FADE_S, walkS));
      for (let corner = 0; corner < 4; corner++) {
        this.colors.setXYZ(index * 4 + corner, light, light, light);
      }
    });
    this.colors.needsUpdate = true;
  }
}
