import {
  CircleGeometry,
  DirectionalLight,
  FogExp2,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from '@iwsdk/core';
import { createSky } from '../../../ui/sky.ts';
import { SolidBuilder } from '../../solidBuilder.ts';
import { CAB, SPACE } from '../craneState.ts';
import { COLORS } from '../palette.ts';
import { addBuildings } from './buildings.ts';
import { addCranes } from './cranes.ts';
import { addGlitter, addGround } from './ground.ts';
import { around } from './polar.ts';
import { addSlipway } from './slipway.ts';
import { addStacks } from './stacks.ts';

const SUN_DISTANCE_M = 800;
/** Światło pada stromiej, niż stoi tarcza słońca. Inaczej ziemia byłaby prawie czarna. */
const LIGHT_HEIGHT_DEG = 19;

/** Mgła: przy 250 m, czyli przy bramie, zakrywa jedną czwartą koloru, a przy 700 m prawie cały. */
export const DAWN_FOG = new FogExp2(COLORS.haze, 0.00215);

/**
 * Otoczenie żurawia z prostych brył. Punkt zero to oś żurawia na ziemi, −Z prowadzi do bramy.
 * Układ jest poglądowy, pozycje są w `content/scena1.json`.
 */
export function createShipyard(): Group {
  const solid = new SolidBuilder();
  addGround(solid);
  addBuildings(solid);
  addSlipway(solid);
  addStacks(solid);
  addCranes(solid);

  const yard = new Group();
  yard.add(solid.build(), createGlitter(), createSun(), createDawnSky(), createSunlight(), createSkylight());
  return yard;
}

function createDawnSky(): Mesh {
  return createSky([
    { height: 0, color: COLORS.haze },
    { height: 0.05, color: '#f3bfa9' },
    { height: 0.16, color: '#dfadbb' },
    { height: 0.4, color: '#aea6cb' },
    { height: 1, color: '#8797c4' },
  ]);
}

function createGlitter(): Mesh {
  const solid = new SolidBuilder();
  addGlitter(solid);
  return new Mesh(solid.buildGeometry(), new MeshBasicMaterial({ color: COLORS.glitter, toneMapped: false }));
}

function createSun(): Mesh {
  const { kat_deg, wysokosc_deg } = SPACE.slonce;
  const eyes = CAB.podloga_nad_ziemia_m + 1.2;
  const height = eyes + SUN_DISTANCE_M * Math.tan((wysokosc_deg * Math.PI) / 180);
  const sun = new Mesh(
    new CircleGeometry(24, 40),
    new MeshBasicMaterial({ color: '#ffe7b4', fog: false, toneMapped: false }),
  );
  sun.position.set(...around(SUN_DISTANCE_M, kat_deg, height));
  sun.lookAt(new Vector3(0, eyes, 0));
  return sun;
}

function createSunlight(): Group {
  const light = new DirectionalLight('#ffc78c', 3.6);
  light.position.set(...around(100, SPACE.slonce.kat_deg, 100 * Math.tan((LIGHT_HEIGHT_DEG * Math.PI) / 180)));
  const group = new Group();
  group.add(light, light.target);
  return group;
}

/** Rozproszone światło nieba od góry i odbite od ziemi od dołu. */
function createSkylight(): HemisphereLight {
  return new HemisphereLight('#d8d2ec', '#b0958f', 2.5);
}
