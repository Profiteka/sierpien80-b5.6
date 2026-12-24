import {
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector3,
  type World,
} from '@iwsdk/core';
import { TEXT_DEG } from '../../config.ts';
import { interfaceTexts } from '../../content/interface.ts';
import { displayStyle, PLATE, sizeForAngle, TextPanel, textStyle } from '../../ui/textPanel.ts';
import { type Hand, HANDS, pulse } from '../../xr/haptics.ts';
import { leverSignPlace } from './cab.ts';
import { CAB, type CraneCommand, type Gear } from './craneState.ts';
import { COLORS } from './palette.ts';

const STICK_M = 0.2;
const KNOB_RADIUS_M = 0.038;
const MAX_TILT = 0.5;
/** Tyle trzeba przesunąć dłoń, żeby wychylić dźwignię do końca. */
const FULL_TRAVEL_M = 0.09;
const FOLLOW_SPEED = 18;
/** Wychylenia, od których działa pierwszy i drugi bieg. */
const GEAR_STEPS = [0.25, 0.75] as const;
/** Zapas przy zmianie biegu w dół, żeby drżenie dłoni nie przełączało biegów. */
const GEAR_SLACK = 0.1;

/** Z tej odległości od gałki dłoń chwyta dźwignię bezpośrednio. */
const NEAR_M = 0.15;
/** Dalej wystarczy wycelować w gałkę promieniem kontrolera. */
const RAY_REACH_M = 1.6;
const RAY_MISS_M = 0.09;

const KNOB_COLORS = { idle: 0x33383b, hint: 0xf2a93b, reachable: 0xf6f1e7, held: 0xe8602c } as const;

interface Grip {
  lever: Lever;
  /** Położenie dłoni w chwili chwytu. Liczy się przesunięcie od niego, a nie miejsce chwytu. */
  from: Vector3;
}

/**
 * Dwie dźwignie na pulpitach. Każdą da się chwycić dowolną ręką, spustem albo przyciskiem
 * pod środkowym palcem. Puszczona dźwignia wraca do środka i żuraw staje.
 */
export class LeverDesk {
  readonly object = new Group();

  private readonly world: World;
  private readonly levers = {
    slew: new Lever(CAB.dzwignia_obrotu_m, new Vector3(-1, 0, 0)),
    hoist: new Lever(CAB.dzwignia_haka_m, new Vector3(0, 0, 1)),
  };
  private readonly grips: Partial<Record<Hand, Grip>> = {};
  private clockS = 0;

  constructor(world: World) {
    this.world = world;
    const { obrot, hak } = interfaceTexts.zuraw.dzwignie;
    this.object.add(this.levers.slew.object, this.levers.hoist.object, createSign(obrot, -1), createSign(hak, 1));
  }

  /**
   * Zwraca biegi obu dźwigni.
   * @param hint ruch, który trzeba pokazać graczowi
   * @param help ruch narzucony przez pomoc sceny albo `null`, gdy steruje gracz
   */
  update(deltaS: number, hint: CraneCommand, help: CraneCommand | null): CraneCommand {
    this.clockS += deltaS;
    const { slew, hoist } = this.levers;
    slew.isReachable = false;
    hoist.isReachable = false;
    for (const hand of HANDS) {
      if (help) {
        delete this.grips[hand];
      } else {
        this.updateHand(hand);
      }
    }
    this.moveLever(slew, deltaS, help && help.slew);
    this.moveLever(hoist, deltaS, help && help.hoist);
    slew.paint(hint.slew, this.clockS);
    hoist.paint(hint.hoist, this.clockS);
    return { slew: slew.gear, hoist: hoist.gear };
  }

  private updateHand(hand: Hand): void {
    const pad = this.world.input.xr.gamepads[hand];
    const isPressed = pad?.getButtonPressed('xr-standard-trigger') || pad?.getButtonPressed('xr-standard-squeeze');
    if (this.grips[hand]) {
      if (!isPressed) {
        delete this.grips[hand];
      }
      return;
    }
    const lever = pad && Object.values(this.levers).find((candidate) => this.canReach(hand, candidate));
    if (!lever || lever.isHeld(this.grips)) {
      return;
    }
    lever.isReachable = true;
    if (!lever.wasReachable) {
      pulse(this.world, hand, 'hover');
    }
    // Początkujący często ściskają spust, zanim dosięgną dźwigni. To też jest chwyt.
    const isTouching = this.distanceTo(hand, lever) < NEAR_M;
    const isFreshPress = pad.getButtonDown('xr-standard-trigger') || pad.getButtonDown('xr-standard-squeeze');
    if (isFreshPress || (isPressed && isTouching)) {
      this.grips[hand] = { lever, from: this.handPosition(hand).clone() };
      pulse(this.world, hand, 'press');
    }
  }

  private moveLever(lever: Lever, deltaS: number, forced: Gear | null): void {
    lever.wasReachable = lever.isReachable;
    const hand = lever.isHeld(this.grips);
    if (forced !== null) {
      lever.follow(forced / 2, deltaS);
      lever.gear = forced;
    } else if (hand) {
      lever.follow(lever.travel(this.handPosition(hand).sub(this.grips[hand]!.from)), deltaS);
      if (lever.shiftGear()) {
        pulse(this.world, hand, 'gear');
      }
    } else {
      lever.follow(0, deltaS);
      lever.gear = 0;
    }
    lever.isTaken = hand !== undefined;
  }

  private canReach(hand: Hand, lever: Lever): boolean {
    if (this.distanceTo(hand, lever) < NEAR_M) {
      return true;
    }
    const ray = this.world.player.raySpaces[hand];
    const toKnob = lever.knobPosition(scratch.knob).sub(ray.getWorldPosition(scratch.origin));
    const forward = scratch.forward.set(0, 0, -1).applyQuaternion(ray.getWorldQuaternion(scratch.turn));
    const along = toKnob.dot(forward);
    return along > 0 && along < RAY_REACH_M && toKnob.addScaledVector(forward, -along).length() < RAY_MISS_M;
  }

  private distanceTo(hand: Hand, lever: Lever): number {
    return this.handPosition(hand).distanceTo(lever.knobPosition(scratch.knob));
  }

  private handPosition(hand: Hand): Vector3 {
    return this.world.player.gripSpaces[hand].getWorldPosition(scratch.hand);
  }
}

const scratch = {
  hand: new Vector3(),
  knob: new Vector3(),
  origin: new Vector3(),
  forward: new Vector3(),
  turn: new Quaternion(),
};

/** Drążek z gałką i strzałka podpowiedzi. */
class Lever {
  readonly object = new Group();
  gear: Gear = 0;
  isTaken = false;
  isReachable = false;
  wasReachable = false;

  private readonly pivot = new Group();
  private readonly knob = new Mesh(new SphereGeometry(KNOB_RADIUS_M, 20, 14), new MeshLambertMaterial());
  private readonly arrow = createArrow();
  /** Kierunek dodatniego wychylenia w układzie kabiny. */
  private readonly positive: Vector3;
  private readonly tiltAxis: Vector3;
  private tilt = 0;

  constructor([x, y, z]: number[], positive: Vector3) {
    this.positive = positive;
    this.tiltAxis = new Vector3(0, 1, 0).cross(positive);
    const stick = new Mesh(
      new CylinderGeometry(0.011, 0.016, STICK_M, 10),
      new MeshLambertMaterial({ color: COLORS.steel }),
    );
    stick.position.y = STICK_M / 2;
    this.knob.position.y = STICK_M;
    this.pivot.add(stick, this.knob);
    this.object.position.set(x, y, z);
    this.object.add(this.pivot, this.arrow);
  }

  /** Dłoń, która trzyma tę dźwignię. */
  isHeld(grips: Partial<Record<Hand, Grip>>): Hand | undefined {
    return HANDS.find((hand) => grips[hand]?.lever === this);
  }

  knobPosition(target: Vector3): Vector3 {
    return this.knob.getWorldPosition(target);
  }

  /** Zamienia przesunięcie dłoni na wychylenie od −1 do 1. */
  travel(movement: Vector3): number {
    return Math.min(1, Math.max(-1, movement.dot(this.positive) / FULL_TRAVEL_M));
  }

  follow(target: number, deltaS: number): void {
    this.tilt += (target - this.tilt) * Math.min(1, deltaS * FOLLOW_SPEED);
    this.pivot.quaternion.setFromAxisAngle(this.tiltAxis, this.tilt * MAX_TILT);
  }

  /** Dobiera bieg do wychylenia. Zwraca `true`, gdy bieg się zmienił. */
  shiftGear(): boolean {
    const previous = this.gear;
    const isSameSide = Math.sign(this.tilt) === Math.sign(previous);
    const reached = GEAR_STEPS.filter((step, index) => {
      const isEngaged = isSameSide && Math.abs(previous) > index;
      return Math.abs(this.tilt) >= step - (isEngaged ? GEAR_SLACK : 0);
    }).length;
    this.gear = (Math.sign(this.tilt) * reached || 0) as Gear;
    return this.gear !== previous;
  }

  /** Kolor gałki i strzałka mówią, co się dzieje: podpowiedź, dłoń w zasięgu albo chwyt. */
  paint(hint: Gear, clockS: number): void {
    const { material } = this.knob;
    const state = this.isTaken ? 'held' : this.isReachable ? 'reachable' : hint !== 0 ? 'hint' : 'idle';
    material.color.setHex(KNOB_COLORS[state]);
    material.emissive.setHex(state === 'idle' ? 0x000000 : KNOB_COLORS[state]).multiplyScalar(0.45);
    this.knob.scale.setScalar(this.isTaken || this.isReachable ? 1.15 : 1);

    this.arrow.visible = hint !== 0;
    if (hint !== 0) {
      const { x, z } = this.positive;
      const side = Math.sign(hint);
      const shift = side * (0.06 + 0.02 * Math.sin(clockS * Math.PI * 2));
      this.arrow.position.set(x * shift, STICK_M + 0.09, z * shift);
      this.arrow.rotation.set(-Math.PI / 2, 0, Math.atan2(-x * side, -z * side), 'YXZ');
    }
  }
}

/** Tabliczka na wsporniku za dźwignią: nazwa i kierunki ruchu, zwrócona do gracza. */
function createSign({ nazwa, opis }: { nazwa: string; opis: string[] }, side: number): Mesh {
  const [x, y, z] = leverSignPlace(side);
  const distanceM = Math.hypot(x, z);
  const { mesh } = new TextPanel(
    { widthM: 0.25, paddingM: 0.012, background: PLATE, align: 'center', density: 2000, cornerRadiusM: 0.01 },
    [
      { text: nazwa, style: displayStyle(sizeForAngle(TEXT_DEG.heading, distanceM)), spaceAfterM: 0.004 },
      ...opis.map((text) => ({ text, style: textStyle(sizeForAngle(TEXT_DEG.sign, distanceM)) })),
    ],
  );
  mesh.position.set(x, y, z);
  mesh.rotation.set(-0.35, Math.atan2(-x, -z), 0, 'YXZ');
  return mesh;
}

/** Płaska strzałka. Leżąca na płask wskazuje kierunek −Z. */
function createArrow(): Mesh {
  const shape = new Shape()
    .moveTo(-0.018, -0.055)
    .lineTo(0.018, -0.055)
    .lineTo(0.018, 0.01)
    .lineTo(0.046, 0.01)
    .lineTo(0, 0.065)
    .lineTo(-0.046, 0.01)
    .lineTo(-0.018, 0.01) as Shape;
  const material = new MeshBasicMaterial({ color: KNOB_COLORS.hint, side: DoubleSide, toneMapped: false, fog: false });
  return new Mesh(new ShapeGeometry(shape), material);
}
