import { type BufferGeometry, Group, Mesh, MeshBasicMaterial } from '@iwsdk/core';
import { HINT_COLOR } from '../../config.ts';
import { SolidBuilder } from '../solidBuilder.ts';
import { SPACE } from './craneState.ts';
import { around } from './yard/polar.ts';

const { ladunek: LOAD, plac: YARD, podpory: SUPPORTS } = SPACE;

const COLOR_ALIGNED = '#74f29a';
const FRAME_GAP_M = 0.9;
/** Strzałki na ziemi: co ile stopni i jak daleko od końców drogi. */
const PATH_STEP_DEG = 5.5;
const PATH_MARGIN_DEG = 15;

/** Oznaczenie celu: ramka wokół podpór i strzałki na ziemi, które prowadzą tam z placu. */
export class TargetMark {
  readonly object = new Group();

  private readonly frame = new Mesh(createFrame(), new MeshBasicMaterial({ fog: false, toneMapped: false }));
  private clockS = 0;

  constructor() {
    this.frame.position.set(...around(SUPPORTS.promien_m, SUPPORTS.kat_deg, SUPPORTS.wysokosc_m));
    this.frame.rotation.y = (SUPPORTS.kat_deg * Math.PI) / 180;
    const path = new Mesh(createPath(), new MeshBasicMaterial({ color: HINT_COLOR, toneMapped: false }));
    this.object.add(this.frame, path);
  }

  /** Ramka łagodnie pulsuje. Zielenieje, gdy ładunek jest dokładnie nad podporami. */
  update(deltaS: number, isVisible: boolean, isAligned: boolean): void {
    this.clockS += deltaS;
    this.object.visible = isVisible;
    const glow = 0.85 + 0.15 * Math.sin(this.clockS * Math.PI);
    this.frame.material.color.set(isAligned ? COLOR_ALIGNED : HINT_COLOR).multiplyScalar(glow);
  }
}

function createFrame(): BufferGeometry {
  const x = LOAD.dlugosc_m / 2 + FRAME_GAP_M;
  const z = LOAD.szerokosc_m / 2 + FRAME_GAP_M;
  const solid = new SolidBuilder();
  for (const side of [-1, 1]) {
    solid
      .box([2 * x + 0.4, 0.4, 0.4], [0, 0, side * z], '#ffffff')
      .box([0.4, 0.4, 2 * z], [side * x, 0, 0], '#ffffff');
  }
  return solid.buildGeometry();
}

function createPath(): BufferGeometry {
  const solid = new SolidBuilder();
  const radius = (YARD.promien_m + SUPPORTS.promien_m) / 2;
  for (let angle = YARD.kat_deg - PATH_MARGIN_DEG; angle > SUPPORTS.kat_deg + PATH_MARGIN_DEG; angle -= PATH_STEP_DEG) {
    solid.group(around(radius, angle, 0.3), angle, () => {
      solid
        .beam([-0.7, 0, -1.1], [0.5, 0, 0], 0.42, '#ffffff')
        .beam([-0.7, 0, 1.1], [0.5, 0, 0], 0.42, '#ffffff');
    });
  }
  return solid.buildGeometry();
}
