import type { BufferGeometry } from '@iwsdk/core';
import { SolidBuilder } from '../../solidBuilder.ts';
import { StillGroup } from '../../stillGroup.ts';
import { addBuildings } from './buildings.ts';
import { addCranes } from './cranes.ts';
import { createDawn } from './dawn.ts';
import { addRails, createOuterGround } from './ground.ts';
import { paintGround } from './groundPaint.ts';
import { addSlipway } from './slipway.ts';
import { addStacks } from './stacks.ts';
import { createGlitter, createWater } from './water.ts';
import { addWorkpieces } from './workpieces.ts';

/** Przy ziemi ściany są ciemniejsze, bo dociera tam mniej światła z nieba. */
const GRIME = { heightM: 7, darkest: 0.7 } as const;

/**
 * Otoczenie żurawia z prostych brył. Punkt zero to oś żurawia na ziemi, −Z prowadzi do bramy.
 * Układ jest poglądowy, pozycje są w `content/scena1.json`.
 */
export function createShipyard(): StillGroup {
  const standing = new SolidBuilder();
  addBuildings(standing);
  addSlipway(standing);
  addStacks(standing);
  addWorkpieces(standing);
  addCranes(standing);
  addRails(standing);
  const ground = paintGround(standing);
  const buildings = standing.build();
  darkenNearGround(buildings.geometry);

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
