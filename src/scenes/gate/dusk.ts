import {
  type BufferGeometry,
  type CanvasTexture,
  Color,
  Float32BufferAttribute,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Vector3,
  Vector4,
} from '@iwsdk/core';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import scena2 from '../../../content/scena2.json' with { type: 'json' };
import { createGlowTexture } from '../../ui/glow.ts';
import { createSky } from '../../ui/sky.ts';
import type { PeopleLight } from '../people/crowdMaterial.ts';

const { lampy: LAMPS } = scena2.swiatlo;

/** Rozproszone światło zmierzchu: granat z góry, fiolet odbity od ziemi. */
const AMBIENT = { sky: '#6474c4', earth: '#54466e', strength: 0.62 } as const;

export const DUSK_FOG = new Fog('#4a3f7c', 22, 210);

/**
 * Światło sceny liczone w wierzchołkach: zmierzch i lampy. Ta sama funkcja oświetla ludzi, bramę i ziemię,
 * dlatego wszystko ma te same ciepłe plamy światła, a gogle nie liczą żadnych cieni.
 */
export function createDuskLight(): PeopleLight {
  const ambient = (color: string) => ({ value: new Color(color).multiplyScalar(AMBIENT.strength) });
  return {
    glsl: /* glsl */ `
uniform vec3 uSky;
uniform vec3 uEarth;
uniform vec4 uLamps[${LAMPS.length}]; // miejsce i kwadrat zasięgu
uniform vec3 uLampColors[${LAMPS.length}];
vec3 lightOn(vec3 place, vec3 normal) {
  vec3 light = mix(uEarth, uSky, 0.5 + 0.5 * normal.y);
  for (int i = 0; i < ${LAMPS.length}; i++) {
    vec3 toLamp = uLamps[i].xyz - place;
    float distance2 = dot(toLamp, toLamp);
    // Światło trochę zachodzi na boki, bo żarówek jest dużo i oświetlają też siebie nawzajem.
    float facing = 0.25 + 0.75 * dot(normal, toLamp) * inversesqrt(distance2);
    light += uLampColors[i] * max(0.0, facing) / (1.0 + distance2 / uLamps[i].w);
  }
  return light;
}
`,
    uniforms: {
      uSky: ambient(AMBIENT.sky),
      uEarth: ambient(AMBIENT.earth),
      uLamps: { value: LAMPS.map(({ x_m, y_m, z_m, zasieg_m }) => new Vector4(x_m, y_m, z_m, zasieg_m ** 2)) },
      uLampColors: { value: LAMPS.map(({ kolor, moc }) => new Color(kolor).multiplyScalar(moc)) },
    },
  };
}

/** Materiał brył i ziemi. Kolor pochodzi z rysunku albo z wierzchołków, a światło dodaje karta graficzna. */
export function createLitMaterial(map: CanvasTexture | null = null): MeshBasicMaterial {
  const { glsl, uniforms } = createDuskLight();
  const material = new MeshBasicMaterial({ map, vertexColors: true });
  const color = map ? 'vec3(1.0)' : 'color';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${glsl}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvColor.rgb = ${color} * lightOn((modelMatrix * vec4(position, 1.0)).xyz, normalize(mat3(modelMatrix) * normal));`);
  };
  material.customProgramCacheKey = () => `zmierzch ${color}`;
  return material;
}

/** Dzieli długie ściany na mniejsze trójkąty, żeby plama światła lampy miała na nich kształt. */
export function subdivide(shape: BufferGeometry, longestM: number): BufferGeometry {
  const names = ['position', 'normal', 'color'] as const;
  const sources = names.map((name) => shape.getAttribute(name));
  const targets: number[][] = names.map(() => []);
  type Corner = number[][];
  const cornerAt = (index: number): Corner =>
    sources.map((source) => [source.getX(index), source.getY(index), source.getZ(index)]);
  const between = (a: Corner, b: Corner): Corner => a.map((values, i) => values.map((value, j) => (value + b[i][j]) / 2));
  const lengthOf = (a: Corner, b: Corner) => Math.hypot(...a[0].map((value, i) => value - b[0][i]));
  const add = (a: Corner, b: Corner, c: Corner): void => {
    const sides = [lengthOf(a, b), lengthOf(b, c), lengthOf(c, a)];
    const longest = sides.indexOf(Math.max(...sides));
    if (sides[longest] <= longestM) {
      [a, b, c].forEach((corner) => corner.forEach((values, i) => targets[i].push(...values)));
      return;
    }
    // Zawsze dzieli się najdłuższy bok, więc sąsiednie trójkąty dzielą wspólną krawędź w tym samym miejscu.
    const [from, to, tip] = longest === 0 ? [a, b, c] : longest === 1 ? [b, c, a] : [c, a, b];
    const middle = between(from, to);
    add(from, middle, tip);
    add(middle, to, tip);
  };
  for (let i = 0; i < sources[0].count; i += 3) {
    add(cornerAt(i), cornerAt(i + 1), cornerAt(i + 2));
  }
  names.forEach((name, i) => shape.setAttribute(name, new Float32BufferAttribute(targets[i], 3)));
  return shape;
}

/** Niebo według R5: granat, a nad horyzontem fiolet i róż po zachodzie słońca. */
export function createDuskSky(): Group {
  const sky = new Group();
  sky.add(
    createSky([
      { height: 0, color: '#c8698a' },
      { height: 0.05, color: '#96589a' },
      { height: 0.13, color: '#584a9c' },
      { height: 0.32, color: '#2b3a88' },
      { height: 1, color: '#151f55' },
    ]),
    createClouds(),
  );
  return sky;
}

const CLOUD_DISTANCE_M = 850;
/** Smugi chmur: kąt od kierunku bramy, wysokość, szerokość i grubość w stopniach. */
const CLOUDS = [
  [-6, 21, 34, 2.4],
  [24, 15, 40, 2.2],
  [44, 24, 36, 2.8],
  [-38, 17, 44, 2.6],
  [-70, 25, 40, 3],
  [96, 16, 60, 3],
  [180, 20, 70, 3.4],
  [-120, 15, 60, 2.8],
] as const;

function createClouds(): Mesh {
  const perDegreeM = (CLOUD_DISTANCE_M * Math.PI) / 180;
  const planes = CLOUDS.map(([angle, height, width, thickness]) => {
    const yaw = (-angle * Math.PI) / 180;
    const place = new Vector3(-Math.sin(yaw), Math.tan((height * Math.PI) / 180), -Math.cos(yaw)).multiplyScalar(CLOUD_DISTANCE_M);
    return new PlaneGeometry(width * perDegreeM, thickness * perDegreeM).rotateY(yaw).translate(...place.toArray());
  });
  const clouds = new Mesh(
    mergeGeometries(planes),
    new MeshBasicMaterial({
      map: createGlowTexture('178, 104, 172', [0.42, 0.34, 0.18, 0.05, 0]),
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  clouds.renderOrder = 2;
  return clouds;
}
