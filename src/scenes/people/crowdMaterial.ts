import {
  CustomBlending,
  DoubleSide,
  type IUniform,
  type Material,
  MeshBasicMaterial,
  MinEquation,
  OneFactor,
} from 'three';
import type { Point3 } from '../solidBuilder.ts';
import { DYES } from './figureBuilder.ts';
import { FRAMES } from './moveLibrary.ts';
import { BONES } from './skeleton.ts';

/** Tyle osób mieści się w jednym wierszu tekstur ze stanem ludzi i ze strojami. */
export const PEOPLE_PER_ROW = 64;
/** Pól tekstury na osobę: miejsce i zwrot, ruch, podświetlenie. */
export const TEXELS_PER_PERSON = 3;
/** Pól tekstury ze strojami na osobę: barwa i drugi kolor wzoru dla każdej części. */
export const DYES_PER_PERSON = DYES.length * 2;

/** Wzory tkanin. Numer to miejsce na liście. */
export const PATTERNS = ['gladki', 'krata', 'paski', 'kwiaty'] as const;
export type Pattern = (typeof PATTERNS)[number];
/** Szerokość powtarzalnego kawałka wzoru w metrach. */
export const PATTERN_M = { krata: 0.058, paski: 0.034, kwiaty: 0.052 } as const satisfies Partial<Record<Pattern, number>>;

/** Zmienne wspólne dla wszystkich brył jednego tłumu. */
export type CrowdUniforms = Record<'uPeople' | 'uMoves' | 'uActors' | 'uDyes', IUniform>;

/** Ruch o numerze ujemnym to poza aktora z podanego wiersza tekstury `uActors`. Liczy ją procesor. */
export const actorMove = (row: number) => -1 - row;

/** Światło padające na ludzi. Kod zawiera funkcję `vec3 lightOn(vec3 place, vec3 normal)`. */
export interface PeopleLight {
  glsl: string;
  uniforms: Record<string, IUniform>;
}

/** Ustawia bryłę w pozie danej osoby i w jej miejscu. Tak samo liczy się postać i jej cień. */
const POSE = /* glsl */ `
attribute float person;
attribute vec4 skin; // kość, druga kość, udział drugiej
uniform sampler2D uPeople;
uniform sampler2D uMoves;
uniform sampler2D uActors;

vec4 personPlace;  // x, y, z, zwrot
vec4 personMotion; // ruch, ruch następny, udział następnego, wielkość

vec4 readPerson(int texel) {
  int index = int(person);
  return texelFetch(uPeople, ivec2((index % ${PEOPLE_PER_ROW}) * ${TEXELS_PER_PERSON} + texel, index / ${PEOPLE_PER_ROW}), 0);
}

// Trzy wiersze macierzy kości. Część całkowita ruchu to jego numer, a ułamek to chwila pętli.
mat3x4 boneAt(float move, float bone) {
  if (move < 0.0) {
    ivec2 texel = ivec2(int(bone) * 3, int(-move) - 1);
    return mat3x4(texelFetch(uActors, texel, 0), texelFetch(uActors, texel + ivec2(1, 0), 0), texelFetch(uActors, texel + ivec2(2, 0), 0));
  }
  float rowSize = 1.0 / float(textureSize(uMoves, 0).y);
  vec2 at = vec2(fract(move) + ${(0.5 / FRAMES).toFixed(6)}, ((floor(move) * ${BONES.length}.0 + bone) * 3.0 + 0.5) * rowSize);
  return mat3x4(
    textureLod(uMoves, at, 0.0),
    textureLod(uMoves, at + vec2(0.0, rowSize), 0.0),
    textureLod(uMoves, at + vec2(0.0, 2.0 * rowSize), 0.0)
  );
}

mat3x4 poseAt(float move) {
  mat3x4 bones = boneAt(move, skin.x);
  float share = skin.z / 255.0;
  return share > 0.0 ? bones * (1.0 - share) + boneAt(move, skin.y) * share : bones;
}

mat3x4 readPose() {
  personPlace = readPerson(0);
  personMotion = readPerson(1);
  mat3x4 bones = poseAt(personMotion.x);
  return personMotion.z > 0.0 ? bones * (1.0 - personMotion.z) + poseAt(personMotion.y) * personMotion.z : bones;
}

vec3 turnPerson(vec3 v) {
  float s = sin(personPlace.w);
  float c = cos(personPlace.w);
  return vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s);
}
`;

const DRESS = /* glsl */ `
attribute vec4 paint; // kolor bryły i numer barwy stroju
attribute vec2 cloth;
uniform sampler2D uDyes;
varying vec3 vPaint;
#ifdef PATTERNED
varying vec3 vSecondPaint;
varying vec3 vCloth;
#endif

vec4 readDye(int column) {
  int index = int(person);
  return texelFetch(uDyes, ivec2((index % ${PEOPLE_PER_ROW}) * ${DYES_PER_PERSON} + column, index / ${PEOPLE_PER_ROW}), 0);
}
`;

const PATTERN_SHARE = /* glsl */ `
varying vec3 vPaint;
#ifdef PATTERNED
varying vec3 vSecondPaint;
varying vec3 vCloth; // położenie na tkaninie w metrach i numer wzoru

float stripe(float at, float widthM) {
  float period = at / widthM;
  float blur = max(fwidth(period), 0.02);
  return mix(smoothstep(0.25 - blur, 0.25 + blur, abs(fract(period) - 0.5)), 0.5, smoothstep(0.35, 0.8, blur));
}

float flowers(vec2 at) {
  vec2 cell = at / ${PATTERN_M.kwiaty};
  vec2 corner = floor(cell);
  vec2 shift = fract(sin(vec2(dot(corner, vec2(12.99, 78.23)), dot(corner, vec2(39.35, 11.14)))) * 4375.85);
  float reach = length(fract(cell) - 0.32 - 0.36 * shift);
  float blur = max(length(fwidth(cell)), 0.03);
  return mix(1.0 - smoothstep(0.24 - blur, 0.24 + blur, reach), 0.2, smoothstep(0.4, 1.0, blur));
}

float patternShare() {
  if (vCloth.z < 0.5) return 0.0;
  if (vCloth.z < 1.5) return 0.5 * (stripe(vCloth.x, ${PATTERN_M.krata}) + stripe(vCloth.y, ${PATTERN_M.krata}));
  if (vCloth.z < 2.5) return stripe(vCloth.x, ${PATTERN_M.paski});
  return flowers(vCloth.xy);
}
#endif
`;

export interface PersonMaterialOptions {
  light: PeopleLight;
  /** Kraty, paski i kwiaty na tkaninach. Z daleka ich nie widać, a kosztują. */
  isPatterned: boolean;
}

/** Postacie w strojach. Światło liczy się w wierzchołkach, bo ludzi jest dużo, a bryły są gładkie. */
export function createPersonMaterial(shared: CrowdUniforms, { light, isPatterned }: PersonMaterialOptions): Material {
  const material = new MeshBasicMaterial();
  if (isPatterned) {
    material.defines = { PATTERNED: '' };
  }
  extend(material, { ...shared, ...light.uniforms }, {
    vertexHead: POSE + DRESS + light.glsl,
    begin_vertex: /* glsl */ `
      mat3x4 bones = readPose();
      transformed = turnPerson(vec4(position, 1.0) * bones * personMotion.w) + personPlace.xyz;
      vec3 light = lightOn(transformed, normalize(turnPerson(vec4(normal, 0.0) * bones)));
      vec3 tint = paint.rgb * paint.rgb / 65025.0;
      vec4 dye = readDye(int(paint.w));
      #ifdef PATTERNED
        light *= 1.0 + readPerson(2).x;
        vSecondPaint = tint * light * readDye(int(paint.w) + ${DYES.length}).rgb;
        vCloth = vec3(cloth, floor(dye.a * 255.0 + 0.5));
      #endif
      vPaint = tint * light * dye.rgb;`,
    fragmentHead: PATTERN_SHARE,
    color_fragment: /* glsl */ `
      #ifdef PATTERNED
        diffuseColor.rgb = mix(vPaint, vSecondPaint, patternShare());
      #else
        diffuseColor.rgb = vPaint;
      #endif`,
  });
  return material;
}

/**
 * Cienie kładące się na ziemi wzdłuż promieni słońca. Mieszanie „mniejsza wartość wygrywa” sprawia,
 * że nakładające się cienie nie robią się coraz ciemniejsze.
 */
export function createSunShadowMaterial(shared: CrowdUniforms, [dx, dy, dz]: Point3, color: string): Material {
  const material = new MeshBasicMaterial({
    color,
    // Spłaszczona bryła pokazuje raz jedną, raz drugą stronę ściany.
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: CustomBlending,
    blendEquation: MinEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
  });
  extend(material, shared, {
    vertexHead: POSE,
    begin_vertex: /* glsl */ `
      transformed = turnPerson(vec4(position, 1.0) * readPose() * personMotion.w);
      transformed.xz += vec2(${(dx / -dy).toFixed(4)}, ${(dz / -dy).toFixed(4)}) * transformed.y;
      transformed = vec3(transformed.x, 0.05, transformed.z) + personPlace.xyz;`,
  });
  return material;
}

/** Miękka ciemna plama pod stopami. Bryłą jest leżący kwadrat o boku 2, przesunięty w stronę, w którą pada cień. */
export function createContactShadeMaterial(shared: CrowdUniforms, color: string, strength: number): Material {
  const material = new MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false });
  extend(material, shared, {
    vertexHead: `${POSE}varying vec2 vFromMiddle;`,
    begin_vertex: /* glsl */ `
      vFromMiddle = position.xz;
      transformed = readPerson(0).xyz + vec3(position.x * 0.42, 0.012, position.z * 0.5 + 0.12) * readPerson(1).w;`,
    fragmentHead: 'varying vec2 vFromMiddle;',
    color_fragment: `diffuseColor.a = ${strength.toFixed(2)} * pow(max(0.0, 1.0 - dot(vFromMiddle, vFromMiddle)), 1.6);`,
  });
  return material;
}

interface Extension {
  vertexHead: string;
  begin_vertex: string;
  fragmentHead?: string;
  color_fragment?: string;
}

/** Dopisuje własny kod do programu cieniującego biblioteki, za fragmentami o podanych nazwach. */
function extend(material: Material, uniforms: Record<string, IUniform>, code: Extension): void {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${code.vertexHead}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${code.begin_vertex}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${code.fragmentHead ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${code.color_fragment ?? ''}`);
  };
  // Bez własnego klucza biblioteka użyłaby gotowego programu z innego materiału tego samego rodzaju.
  const key = Object.values(code).join();
  material.customProgramCacheKey = () => key;
}
