import { degrees, shorterWay } from '../../angles.ts';
import { mix } from '../../curves.ts';
import type { Point3 } from '../solidBuilder.ts';
import type { Placement } from './placement.ts';
import type { Stance } from './skeleton.ts';

const EYES_M = 1.62;
/** Dalej głowa już się nie obróci. Resztę musi zrobić tułów albo nogi. */
const LIMIT_DEG = { yaw: 70, up: -32, down: 30 } as const;
/** Niżej człowiek patrzy głównie oczami: powyżej `fromDeg` głowa pochyla się już tylko o tę część. */
const LOWERS = { fromDeg: 14, share: 0.45 } as const;
/** Tę część obrotu bierze tułów, bo sama głowa obracałaby się jak u lalki. */
const CHEST_SHARE = 0.22;
/** Szybkość spojrzenia. Głowa rusza i zatrzymuje się łagodnie, a cały zwrot trwa ok. pół sekundy. */
const QUICKNESS = 8.5;

/** Wartość, która dogania cel jak na sprężynie: bez szarpnięć i bez przelatywania poza niego. */
class Spring {
  value = 0;
  private speed = 0;

  update(target: number, deltaS: number): void {
    const pull = QUICKNESS * QUICKNESS * (target - this.value) - 2 * QUICKNESS * this.speed;
    this.speed += pull * deltaS;
    this.value += this.speed * deltaS;
  }
}

/** Spojrzenie aktora na wybrane miejsce w scenie, na przykład na gracza albo na czyjeś dłonie. */
export class Gaze {
  /** Punkt, na który patrzy. Bez niego głowa robi to, co opisuje ruch. */
  target: Point3 | null = null;

  private readonly yaw = new Spring();
  private readonly pitch = new Spring();
  private readonly strength = new Spring();

  /** Czy głowa jest już tylko w rękach ruchu. */
  get isResting(): boolean {
    return this.target === null && this.strength.value < 0.01;
  }

  update(deltaS: number, { x, z, facing, scale }: Placement): void {
    if (this.isResting) {
      return;
    }
    this.strength.update(this.target ? 1 : 0, deltaS);
    if (this.target) {
      const [toX, toY, toZ] = this.target;
      const [dx, dz] = [toX - x, toZ - z];
      const yaw = degrees(shorterWay(Math.atan2(dx, dz) - facing));
      const pitch = -degrees(Math.atan2(toY - EYES_M * scale, Math.hypot(dx, dz)));
      this.yaw.update(clamp(yaw, -LIMIT_DEG.yaw, LIMIT_DEG.yaw), deltaS);
      const lowered = Math.min(pitch, LOWERS.fromDeg) + LOWERS.share * Math.max(0, pitch - LOWERS.fromDeg);
      this.pitch.update(clamp(lowered, LIMIT_DEG.up, LIMIT_DEG.down), deltaS);
    }
  }

  /** Ta sama poza z głową i trochę też tułowiem obróconym w stronę celu. */
  appliedTo(stance: Stance): Stance {
    if (this.isResting) {
      return stance;
    }
    const strength = this.strength.value;
    const { chestTurn, headTurn, hipsTurn } = stance;
    const twist = this.yaw.value * CHEST_SHARE * strength;
    const leaning = (chestTurn.pitch ?? 0) + (hipsTurn.pitch ?? 0);
    const turned = (chestTurn.yaw ?? 0) + (hipsTurn.yaw ?? 0) + twist;
    return {
      ...stance,
      chestTurn: { ...chestTurn, yaw: (chestTurn.yaw ?? 0) + twist },
      headTurn: {
        roll: mix(headTurn.roll ?? 0, 0.04 * this.yaw.value, strength),
        yaw: mix(headTurn.yaw ?? 0, this.yaw.value - turned, strength),
        pitch: mix(headTurn.pitch ?? 0, this.pitch.value - leaning, strength),
      },
    };
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
