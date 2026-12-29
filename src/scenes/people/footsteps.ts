import { degrees, radians, shorterWay } from '../../angles.ts';
import { mix, smooth } from '../../curves.ts';
import { type Placement, toLocal, toWorld } from './placement.ts';
import { ANKLE_M, type Stance } from './skeleton.ts';

/** Stopa robi krok, gdy stoi o tyle za daleko od swojego miejsca albo jest o tyle źle obrócona. */
const TOO_FAR = { m: 0.13, rad: 0.42 } as const;
const STEP_S = 0.36;
const LIFT_M = { least: 0.035, perMeter: 0.12 } as const;
/** Podczas kroku ciężar ciała przechodzi na drugą nogę. */
const SHIFT_M = 0.024;

/** Położenie stopy w scenie, a wysokość kostki taka jak w pozie. */
interface Foot {
  side: 1 | -1;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Krok w toku: skąd, dokąd i jaka jego część już minęła. */
  step: { x: number; y: number; z: number; yaw: number; toX: number; toZ: number; toYaw: number; share: number } | null;
}

/** Stopy aktora. Stoją na ziemi tam, gdzie je postawił, i przestępują dopiero wtedy, gdy ciało się od nich oddali. */
export class Footsteps {
  private readonly feet: readonly [Foot, Foot] = [newFoot(1), newFoot(-1)];

  get areStill(): boolean {
    return this.feet.every(({ step }) => step === null);
  }

  /** Zapamiętuje, gdzie stoją stopy tej pozy. Wywołuj, dopóki człowiekiem porusza zwykły chód albo pętla ruchu. */
  follow(stance: Stance, placement: Placement): void {
    for (const foot of this.feet) {
      Object.assign(foot, whereWanted(foot, stance, placement), { step: null });
    }
  }

  /** @param turnRadS szybkość obrotu ciała. Stopa staje tam, gdzie ciało będzie po kroku. */
  update(deltaS: number, stance: Stance, placement: Placement, turnRadS: number): void {
    this.feet.forEach((foot, index) => {
      if (foot.step) {
        advance(foot, foot.step, deltaS);
      }
      const other = this.feet[1 - index];
      if (!foot.step && !other.step && need(foot, stance, placement) >= Math.max(1, need(other, stance, placement))) {
        const { x: toX, z: toZ, yaw: toYaw } = whereWanted(foot, stance, { ...placement, facing: placement.facing + turnRadS * STEP_S * 0.8 });
        foot.step = { x: foot.x, y: foot.y, z: foot.z, yaw: foot.yaw, toX, toZ, toYaw, share: 0 };
      }
    });
    this.place(stance, placement);
  }

  /** Wpisuje do pozy stopy stojące na ziemi i przechył ciała nad tą, która podpiera. */
  private place(stance: Stance, placement: Placement): void {
    for (const foot of this.feet) {
      const [ankleX, , ankleZ] = toLocal(placement, [foot.x, 0, foot.z]);
      const ankle = [ankleX, foot.y, ankleZ] as const;
      const share = foot.step?.share ?? 0;
      const turn = {
        yaw: degrees(shorterWay(foot.yaw - placement.facing)),
        pitch: foot.step ? 15 * Math.sin(Math.PI * Math.sqrt(share)) - 5 * share : 0,
      };
      if (foot.side > 0) {
        Object.assign(stance, { footL: ankle, footTurnL: turn });
      } else {
        Object.assign(stance, { footR: ankle, footTurnR: turn });
      }
      if (foot.step) {
        const [hipsX, hipsY, hipsZ] = stance.hips;
        const lifted = Math.sin(Math.PI * share);
        stance.hips = [hipsX - foot.side * SHIFT_M * lifted, hipsY - 0.012 * lifted, hipsZ];
      }
    }
  }
}

function newFoot(side: 1 | -1): Foot {
  return { side, x: 0, y: ANKLE_M, z: 0, yaw: 0, step: null };
}

/** Miejsce stopy na ziemi, które opisuje poza. */
function whereWanted({ side }: Foot, stance: Stance, placement: Placement) {
  const [ankle, turn] = side > 0 ? [stance.footL, stance.footTurnL] : [stance.footR, stance.footTurnR];
  const [x, , z] = toWorld(placement, ankle);
  return { x, y: ankle[1], z, yaw: placement.facing + radians(turn.yaw ?? 0) };
}

/** Jak bardzo stopa potrzebuje kroku. Od jedynki w górę robi go od razu. */
function need(foot: Foot, stance: Stance, placement: Placement): number {
  const wanted = whereWanted(foot, stance, placement);
  const isInAir = foot.y > ANKLE_M + 0.012;
  return (isInAir ? 1 : 0) + Math.hypot(wanted.x - foot.x, wanted.z - foot.z) / TOO_FAR.m + Math.abs(shorterWay(wanted.yaw - foot.yaw)) / TOO_FAR.rad;
}

function advance(foot: Foot, step: NonNullable<Foot['step']>, deltaS: number): void {
  step.share = Math.min(1, step.share + deltaS / STEP_S);
  const moved = smooth(0.06, 0.94, step.share);
  const lengthM = Math.hypot(step.toX - step.x, step.toZ - step.z);
  foot.x = mix(step.x, step.toX, moved);
  foot.z = mix(step.z, step.toZ, moved);
  foot.yaw = step.yaw + shorterWay(step.toYaw - step.yaw) * moved;
  foot.y = mix(step.y, ANKLE_M, moved) + (LIFT_M.least + LIFT_M.perMeter * lengthM) * Math.sin(Math.PI * step.share);
  if (step.share === 1) {
    foot.y = ANKLE_M;
    foot.step = null;
  }
}
