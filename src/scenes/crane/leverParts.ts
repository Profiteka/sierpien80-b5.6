import {
  CylinderGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
} from 'three';
import { COLORS } from './palette.ts';

export const STICK_M = 0.2;
const KNOB_RADIUS_M = 0.038;
export const KNOB_COLORS = { idle: 0x33383b, hint: 0xf2a93b, reachable: 0xf6f1e7, held: 0xe8602c } as const;

/** Drążek dźwigni. Zero leży na osi wychylenia, na pulpicie. */
export function createStick(): Mesh {
  const stick = new Mesh(new CylinderGeometry(0.011, 0.016, STICK_M, 10), new MeshLambertMaterial({ color: COLORS.steel }));
  stick.position.y = STICK_M / 2;
  return stick;
}

/** Gałka na końcu drążka. */
export function createKnob(): Mesh<SphereGeometry, MeshLambertMaterial> {
  const knob = new Mesh(new SphereGeometry(KNOB_RADIUS_M, 20, 14), new MeshLambertMaterial({ color: KNOB_COLORS.idle }));
  knob.position.y = STICK_M;
  return knob;
}

/** Płaska strzałka podpowiedzi. Leżąca na płask wskazuje kierunek −Z. */
export function createArrow(): Mesh {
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
