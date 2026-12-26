import { DoubleSide, Mesh, MeshBasicMaterial, RingGeometry } from '@iwsdk/core';
import { HINT_COLOR } from '../../../config.ts';
import type { CraneCommand } from '../craneState.ts';

/** Żółty okrąg na ziemi wokół sygnalisty. Pulsuje, gdy sygnalista coś pokazuje, żeby gracz znalazł go z góry. */
export class SignalRing {
  readonly object = new Mesh(
    new RingGeometry(1.75, 2.15, 40).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: HINT_COLOR, side: DoubleSide, toneMapped: false }),
  );
  private clockS = 0;

  constructor(x: number, z: number) {
    this.object.position.set(x, 0.12, z);
  }

  update(deltaS: number, { slew, hoist }: CraneCommand): void {
    this.clockS += deltaS;
    this.object.visible = slew !== 0 || hoist !== 0;
    this.object.scale.setScalar(1 + 0.08 * Math.sin(this.clockS * Math.PI));
  }
}
