import { Mesh, MeshBasicMaterial, TorusGeometry } from '@iwsdk/core';
import { HINT_COLOR } from '../../config.ts';
import { SPACE } from './gateSpace.ts';
import { HANDOVER } from './people/brother.ts';

/** Pierścień jest tuż przed prętami, w miejscu, w które brat wyciąga dłoń. */
const RADIUS_M = 0.17;
const BEFORE_BARS_M = 0.06;
const PULSE = { calm: 0.05, urgent: 0.16 } as const;

/** Żółty pierścień na kracie: tędy gracz podaje paczkę. */
export class HandoverMark {
  readonly object = new Mesh(
    new TorusGeometry(RADIUS_M, 0.009, 8, 44),
    new MeshBasicMaterial({ color: HINT_COLOR, fog: false, toneMapped: false }),
  );
  private clockS = 0;

  constructor() {
    const [x, y] = HANDOVER;
    this.object.position.set(x, y, SPACE.brama.z_m + BEFORE_BARS_M);
    this.object.visible = false;
  }

  update(deltaS: number, isVisible: boolean, isUrgent: boolean): void {
    this.clockS += deltaS;
    this.object.visible = isVisible;
    this.object.scale.setScalar(1 + (isUrgent ? PULSE.urgent : PULSE.calm) * Math.sin(this.clockS * Math.PI * 2));
  }
}
