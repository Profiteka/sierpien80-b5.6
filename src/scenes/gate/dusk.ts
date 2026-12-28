import {
  BufferGeometry,
  type CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from '@iwsdk/core';
import scena2 from '../../../content/scena2.json' with { type: 'json' };
import { radians } from '../../angles.ts';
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
      // Gotowe tablice liczb. Listę obiektów biblioteka przepisywałaby do nich od nowa w każdej klatce.
      uLamps: { value: new Float32Array(LAMPS.flatMap(({ x_m, y_m, z_m, zasieg_m }) => [x_m, y_m, z_m, zasieg_m ** 2])) },
      uLampColors: { value: new Float32Array(LAMPS.flatMap(({ kolor, moc }) => new Color(kolor).multiplyScalar(moc).toArray())) },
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
      { height: 0, color: '#dd7088' },
      { height: 0.06, color: '#ab5c9a' },
      { height: 0.16, color: '#664f9f' },
      { height: 0.36, color: '#2f3d8e' },
      { height: 1, color: '#151f55' },
    ]),
    createClouds(),
  );
  return sky;
}

const CLOUD_DISTANCE_M = 850;
/** Chmury jak na R5: kąt od kierunku bramy, wysokość, szerokość i grubość w stopniach. */
const CLOUDS = [
  [-13, 17, 26, 3.2],
  [17, 22, 30, 3.6],
  [34, 12.5, 22, 2.2],
  [-33, 24, 30, 3.8],
  [-52, 13, 26, 2.6],
  [58, 19, 34, 4],
  [96, 14, 36, 3.4],
  [140, 22, 40, 4.4],
  [-96, 18, 40, 4.2],
  [-150, 14, 38, 3.4],
] as const;
/** Kanciasty płat chmury: połowy szerokości i grubości, od lewego końca górą i z powrotem dołem. */
const CLOUD_OUTLINE = [
  [-1, -0.1], [-0.52, 0.42], [-0.16, 0.6], [0.2, 1], [0.58, 0.5],
  [1, 0.12], [0.44, -0.5], [-0.08, -0.72], [-0.55, -0.42],
] as const;
/** Każda chmura to dwa płaty: szeroki i mniejszy, jaśniejszy, przesunięty w górę. */
const CLOUD_LAYERS = [
  { color: '#8a5c9e', size: 1, up: 0 },
  { color: '#a869a6', size: 0.56, up: 0.55 },
] as const;

function createClouds(): Mesh {
  const [positions, colors]: [number[], number[]] = [[], []];
  CLOUDS.forEach(([angle, height, width, thickness], index) => {
    const isMirrored = index % 2 === 1;
    const at = (x: number, y: number) => {
      const [yaw, pitch] = [radians(-(angle + (isMirrored ? -x : x) * width * 0.5)), radians(height + y * thickness * 0.5)];
      const aheadM = CLOUD_DISTANCE_M * Math.cos(pitch);
      return new Vector3(-Math.sin(yaw) * aheadM, CLOUD_DISTANCE_M * Math.sin(pitch), -Math.cos(yaw) * aheadM);
    };
    for (const { color, size, up } of CLOUD_LAYERS) {
      const tint = new Color(color).toArray();
      const outline = CLOUD_OUTLINE.map(([x, y]) => at(x * size, y * size + up));
      for (let i = 1; i + 1 < outline.length; i++) {
        positions.push(...[outline[0], outline[i], outline[i + 1]].flatMap((corner) => corner.toArray()));
        colors.push(...tint, ...tint, ...tint);
      }
    }
  });
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(positions, 3));
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const clouds = new Mesh(
    shape,
    new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.5,
      side: DoubleSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  clouds.renderOrder = 2;
  return clouds;
}
