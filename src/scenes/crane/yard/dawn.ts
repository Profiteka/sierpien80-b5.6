import {
  CircleGeometry,
  Color,
  DirectionalLight,
  FogExp2,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PlaneGeometry,
  Vector3,
} from '@iwsdk/core';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createGlowTexture } from '../../../ui/glow.ts';
import { createSky } from '../../../ui/sky.ts';
import type { PeopleLight } from '../../people/crowdMaterial.ts';
import type { Point3 } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';
import { EYES_ABOVE_GROUND_M, facePlayer, TOWARDS_SUN } from './sun.ts';

const { slonce: SUN } = SPACE;
const SUN_DISTANCE_M = 800;
const CLOUD_DISTANCE_M = 850;

/** Mgła: przy 250 m, czyli przy bramie, zakrywa jedną czwartą koloru, a przy 700 m prawie cały. */
export const DAWN_FOG = new FogExp2(COLORS.haze, 0.00215);

/** Smugi chmur nad horyzontem: kąt od kierunku bramy, wysokość, szerokość i grubość, wszystko w stopniach. */
const CLOUDS = [
  [-8, 10, 46, 2.6],
  [-52, 12, 52, 3.2],
  [-28, 17.5, 40, 2.2],
  [26, 13.5, 54, 3],
  [58, 9, 40, 2.4],
  [8, 23, 60, 3.4],
  [-84, 15, 50, 3],
] as const;

/** Przezroczystość poświaty słońca i smugi chmury od środka do brzegu. */
const HALO = [0.95, 0.52, 0.24, 0.07, 0] as const;
const CLOUD = [0.34, 0.29, 0.17, 0.05, 0] as const;

/** Niebo, słońce i światło świtu według R2 i R9. */
export function createDawn(): Object3D[] {
  return [createDawnSky(), createSun(), createSunHalo(), createClouds(), createSunlight(), createSkylight()];
}

function createDawnSky(): Mesh {
  return createSky([
    { height: 0, color: COLORS.haze },
    { height: 0.05, color: '#f5bfa4' },
    { height: 0.16, color: '#e2abb4' },
    { height: 0.4, color: '#aea3cc' },
    { height: 1, color: '#8393c4' },
  ]);
}

function createSun(): Mesh {
  const sun = new Mesh(
    facePlayer(new CircleGeometry(23, 40), inSky(SUN.kat_deg, SUN.wysokosc_deg, SUN_DISTANCE_M)),
    new MeshBasicMaterial({ color: '#fff1c9', fog: false, toneMapped: false }),
  );
  sun.renderOrder = 3;
  return sun;
}

/** Poświata wokół słońca. */
function createSunHalo(): Mesh {
  const halo = new Mesh(
    facePlayer(new PlaneGeometry(620, 480), inSky(SUN.kat_deg, SUN.wysokosc_deg, SUN_DISTANCE_M + 5)),
    createGlow('255, 214, 158', HALO),
  );
  halo.renderOrder = 2;
  return halo;
}

function createClouds(): Mesh {
  const metersPerDegree = (CLOUD_DISTANCE_M * Math.PI) / 180;
  const planes = CLOUDS.map(([angle, height, width, thickness]) =>
    facePlayer(
      new PlaneGeometry(width * metersPerDegree, thickness * metersPerDegree),
      inSky(angle, height, CLOUD_DISTANCE_M),
    ),
  );
  const clouds = new Mesh(mergeGeometries(planes), createGlow('255, 205, 184', CLOUD));
  clouds.renderOrder = 2;
  return clouds;
}

function createGlow(rgb: string, alphas: readonly number[]): MeshBasicMaterial {
  return new MeshBasicMaterial({
    map: createGlowTexture(rgb, alphas),
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
}

/** Miejsce na niebie: kąt od kierunku bramy i wysokość nad horyzontem w stopniach. */
function inSky(angleDeg: number, heightDeg: number, distanceM: number): Point3 {
  return around(distanceM, angleDeg, EYES_ABOVE_GROUND_M + distanceM * Math.tan((heightDeg * Math.PI) / 180));
}

const SUNSHINE = { color: '#ffb878', strength: 4 } as const;
/** Rozproszone światło nieba od góry i odbite od ziemi od dołu. */
const SKYLIGHT = { sky: '#cfc6ee', earth: '#b7989a', strength: 2.3 } as const;

function createSunlight(): Group {
  const light = new DirectionalLight(SUNSHINE.color, SUNSHINE.strength);
  light.position.set(...TOWARDS_SUN).multiplyScalar(100);
  const group = new Group();
  group.add(light, light.target);
  return group;
}

function createSkylight(): HemisphereLight {
  return new HemisphereLight(SKYLIGHT.sky, SKYLIGHT.earth, SKYLIGHT.strength);
}

/** To samo światło dla ludzi, liczone w wierzchołkach. Biblioteka dzieli natężenie światła przez π. */
export function createDawnLight(): PeopleLight {
  const lit = (color: string, strength: number) => ({ value: new Color(color).multiplyScalar(strength / Math.PI) });
  return {
    glsl: /* glsl */ `
uniform vec3 uSun;
uniform vec3 uSky;
uniform vec3 uEarth;
uniform vec3 uTowardsSun;
vec3 lightOn(vec3 place, vec3 normal) {
  return mix(uEarth, uSky, 0.5 + 0.5 * normal.y) + uSun * max(0.0, dot(normal, uTowardsSun));
}
`,
    uniforms: {
      uSun: lit(SUNSHINE.color, SUNSHINE.strength),
      uSky: lit(SKYLIGHT.sky, SKYLIGHT.strength),
      uEarth: lit(SKYLIGHT.earth, SKYLIGHT.strength),
      uTowardsSun: { value: new Vector3(...TOWARDS_SUN).normalize() },
    },
  };
}
