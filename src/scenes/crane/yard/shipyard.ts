import { type BufferGeometry, Mesh, MeshLambertMaterial } from 'three';
import { SolidBuilder } from '../../solidBuilder.ts';
import { StillGroup } from '../../stillGroup.ts';
import { keepFacing } from '../../triangles.ts';
import { CAB } from '../craneState.ts';
import { addBuildings } from './buildings.ts';
import { addCranes } from './cranes.ts';
import { createDawn } from './dawn.ts';
import { addRails, createOuterGround } from './ground.ts';
import { paintGround } from './groundPaint.ts';
import { addSlipway } from './slipway.ts';
import { addStacks } from './stacks.ts';
import { EYES_ABOVE_GROUND_M } from './sun.ts';
import { createGlitter, createWater } from './water.ts';
import { addWorkpieces } from './workpieces.ts';

/** Przy ziemi ściany są ciemniejsze, bo dociera tam mniej światła z nieba. */
const GRIME = { heightM: 7, darkest: 0.7 } as const;
/** Oczy gracza z zapasem na ruch głowy. Tylnych ścian budynków nigdy nie widać, więc ich nie rysujemy. */
const EYES = {
  x: [-1, 1],
  y: [EYES_ABOVE_GROUND_M - 1, EYES_ABOVE_GROUND_M + 1],
  z: [-CAB.przed_osia_zurawia_m - 1, -CAB.przed_osia_zurawia_m + 1],
} as const;

/** Wszystko, co stoi w stoczni i rzuca cień. */
export const YARD_PARTS = {
  hale: addBuildings,
  pochylnia: addSlipway,
  materialy: addStacks,
  stanowiska: addWorkpieces,
  zurawie: addCranes,
  tory: addRails,
} as const satisfies Record<string, (solid: SolidBuilder) => void>;

/**
 * Otoczenie żurawia z prostych brył. Punkt zero to oś żurawia na ziemi, −Z prowadzi do bramy.
 * Układ jest poglądowy, pozycje są w `content/scena1.json`.
 */
export function createShipyard(): StillGroup {
  const standing = new SolidBuilder();
  Object.values(YARD_PARTS).forEach((add) => add(standing));
  const ground = paintGround(standing);
  const shape = keepFacing(standing.buildGeometry(), EYES);
  darkenNearGround(shape);
  const buildings = new Mesh(shape, new MeshLambertMaterial({ vertexColors: true }));

  const yard = new StillGroup();
  yard.add(...ground, createOuterGround(), createWater(), createGlitter(), buildings, ...createDawn());
  return yard;
}

function darkenNearGround(geometry: BufferGeometry): void {
  const position = geometry.getAttribute('position');
  const color = geometry.getAttribute('color');
  for (let i = 0; i < position.count; i++) {
    const height = Math.min(1, Math.max(0, position.getY(i) / GRIME.heightM));
    const light = GRIME.darkest + (1 - GRIME.darkest) * height;
    color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
  }
}
