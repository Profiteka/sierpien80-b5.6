import type { World } from '@iwsdk/core';
import {
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Ray,
  SphereGeometry,
  Vector3,
} from 'three';
import { HINT_COLOR } from '../../config.ts';
import { INK } from '../../ui/textPanel.ts';
import { type Hand, HANDS, pulse } from '../../xr/haptics.ts';
import type { Point2 } from '../solidBuilder.ts';
import { type Aim, aimAt } from './aim.ts';

/** Długość promienia, który w nikogo nie celuje. */
const IDLE_REACH_M = 3;
/** Promień rozszerza się z odległością, więc z daleka wygląda na równie gruby. */
const BEAM_RADIUS_M = { near: 0.0015, far: 0.006 } as const;
const BEAM_ALPHA = { near: 0.95, far: 0.35 } as const;

/** Promienie obu kontrolerów, którymi gracz wskazuje ludzi i wybiera ich spustem. */
export class Pointer {
  readonly object = new Group();

  private readonly world: World;
  private readonly places: readonly Point2[];
  private readonly rays: Record<Hand, Ray> = { left: new Ray(), right: new Ray() };
  private readonly turn = new Quaternion();
  private readonly beams: Record<Hand, Beam> = { left: new Beam(), right: new Beam() };
  private readonly targets: Record<Hand, number | null> = { left: null, right: null };

  constructor(world: World, places: readonly Point2[]) {
    this.world = world;
    this.places = places;
    HANDS.forEach((hand) => this.object.add(this.beams[hand].object));
  }

  /** Czy ta dłoń celuje teraz w kogoś. Jej spust należy wtedy do rozmowy. */
  isAiming(hand: Hand): boolean {
    return this.targets[hand] !== null;
  }

  isAimedAt(person: number): boolean {
    return HANDS.some((hand) => this.targets[hand] === person);
  }

  /**
   * Zwraca numer osoby wybranej spustem albo `null`.
   * @param isOpen czy w tej chwili można pytać ludzi
   * @param busyHand dłoń z paczką: jej promień widać tylko wtedy, gdy w kogoś celuje
   */
  update(isOpen: boolean, busyHand: Hand): number | null {
    let chosen: number | null = null;
    for (const hand of HANDS) {
      const pad = isOpen ? this.world.input.xr.gamepads[hand] : undefined;
      const ray = this.rayOf(hand);
      const aim = pad ? aimAt(ray, this.places) : null;
      if (aim && aim.target !== this.targets[hand]) {
        pulse(this.world, hand, 'hover');
      }
      this.targets[hand] = aim?.target ?? null;
      if (aim && pad?.getButtonDown('xr-standard-trigger')) {
        chosen = aim.target;
        pulse(this.world, hand, 'press');
      }
      this.beams[hand].object.visible = pad !== undefined && (aim !== null || hand !== busyHand);
      this.beams[hand].reach(ray, aim);
    }
    return chosen;
  }

  private rayOf(hand: Hand): Ray {
    const ray = this.rays[hand];
    const space = this.world.player.raySpaces[hand];
    space.getWorldPosition(ray.origin);
    ray.direction.set(0, 0, -1).applyQuaternion(space.getWorldQuaternion(this.turn));
    return ray;
  }
}

class Beam {
  readonly object = new Group();

  private readonly line = new Mesh(
    createBeamShape(),
    new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false }),
  );
  private readonly tip = new Mesh(
    new SphereGeometry(0.02, 12, 8),
    new MeshBasicMaterial({ color: HINT_COLOR, fog: false, toneMapped: false }),
  );
  private readonly end = new Vector3();

  constructor() {
    this.object.add(this.line, this.tip);
  }

  /** Promień przeskakuje na osobę, w którą celuje, nawet gdy dłoń trochę chybia. */
  reach(ray: Ray, aim: Aim | null): void {
    const end = aim ? this.end.copy(aim.point) : ray.at(IDLE_REACH_M, this.end);
    const lengthM = end.distanceTo(ray.origin);
    this.object.position.copy(ray.origin);
    this.object.quaternion.setFromUnitVectors(ALONG, end.sub(ray.origin).normalize());
    this.line.scale.y = lengthM;
    this.line.material.color.set(aim ? HINT_COLOR : INK);
    this.tip.position.y = lengthM;
    this.tip.visible = aim !== null;
  }
}

/** Kierunek walca w jego własnym układzie. */
const ALONG = new Vector3(0, 1, 0);

/** Walec o długości 1 m od dłoni w górę osi Y. Im dalej, tym jest szerszy i bardziej przezroczysty. */
function createBeamShape(): CylinderGeometry {
  const { near, far } = BEAM_RADIUS_M;
  const shape = new CylinderGeometry(far, near, 1, 6, 1, true).translate(0, 0.5, 0) as CylinderGeometry;
  const position = shape.getAttribute('position');
  const colors = Array.from({ length: position.count }, (_, i) => [1, 1, 1, position.getY(i) > 0.5 ? BEAM_ALPHA.far : BEAM_ALPHA.near]);
  shape.setAttribute('color', new Float32BufferAttribute(colors.flat(), 4));
  return shape;
}
