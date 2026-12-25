import {
  CustomBlending,
  type IUniform,
  type Material,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MinEquation,
  OneFactor,
} from '@iwsdk/core';
import { SUNLIGHT } from '../yard/sun.ts';
import { HIP_M, LIMB, SHOULDER_M } from './figure.ts';
import { HAMMER_LIFT } from './hammerRhythm.ts';

/** Zegary tłumu: `clock` porusza pracą i drobnymi ruchami, `walk` liczy czas od początku marszu. */
export interface CrowdTime {
  clock: IUniform<number>;
  walk: IUniform<number>;
}

/**
 * Droga każdej osoby liczona w karcie graficznej. Procesor podaje tylko zegar, więc ruch setek ludzi
 * nic go nie kosztuje. Ten sam kod ustawia postać i jej cień.
 */
const WALK = /* glsl */ `
attribute vec4 aStart; // x, z, zwrot na początku, chwila wyjścia
attribute vec4 aVia;   // x, z, zwrot na końcu, tempo w m/s
attribute vec4 aEnd;   // x, z, faza ruchu, wzrost względem 1,75 m
attribute vec4 aSuit;  // kolor kombinezonu, rodzaj pracy
attribute vec4 aCap;   // kolor kasku, wysokość podłoża jako część 16 m
uniform float uClock;
uniform float uWalk;

vec2 personPlace;
vec2 personFacing;
float personGoneM;
float personMoving;

vec2 towards(float angle) {
  return vec2(sin(angle), cos(angle));
}

void walkPerson() {
  vec2 firstLeg = aVia.xy - aStart.xy;
  vec2 secondLeg = aEnd.xy - aVia.xy;
  float firstM = length(firstLeg);
  float secondM = length(secondLeg);
  float totalM = firstM + secondM;
  personGoneM = clamp((uWalk - aStart.w) * aVia.w, 0.0, totalM);
  personPlace = personGoneM < firstM
    ? aStart.xy + firstLeg * (personGoneM / firstM)
    : aVia.xy + secondLeg * ((personGoneM - firstM) / max(secondM, 0.001));
  vec2 ahead = mix(
    firstLeg / max(firstM, 0.001),
    secondLeg / max(secondM, 0.001),
    smoothstep(firstM - 0.8, firstM + 0.8, personGoneM) * step(0.01, secondM)
  );
  float started = smoothstep(0.0, 0.6, personGoneM);
  float finished = smoothstep(totalM - 0.6, totalM, personGoneM);
  float glance = 0.22 * sin(uClock * 0.35 + aEnd.z * 2.0);
  vec2 facing = mix(mix(towards(aStart.z), ahead, started), towards(aVia.z + glance), finished);
  personFacing = normalize(facing + vec2(0.0003, 0.0007));
  personMoving = started * (1.0 - finished);
}
`;

const POSE = /* glsl */ `
attribute vec2 kind;
${HAMMER_LIFT}
vec3 turnForward(vec3 point, float pivotM, float angle) {
  float s = sin(angle);
  float c = cos(angle);
  float y = point.y - pivotM;
  return vec3(point.x, pivotM + y * c + point.z * s, point.z * c - y * s);
}

// Ustawia jeden punkt postaci. Kierunek ściany liczy się tak samo, tylko bez przesunięć.
vec3 posePerson(vec3 point, float isPoint) {
  float limb = kind.x;
  float hip = ${HIP_M.toFixed(2)} * isPoint;
  float shoulder = ${SHOULDER_M.toFixed(2)} * isPoint;
  float isWorking = step(0.1, aSuit.w) * (1.0 - step(0.01, personGoneM));
  float hammers = step(0.75, aSuit.w) * isWorking;
  float lift = hammers > 0.5 ? hammerLift(uClock, aEnd.z) : 0.0;
  float stride = sin(personGoneM * 4.1 + aEnd.z * 6.283) * personMoving;
  float talk = smoothstep(0.75, 1.0, sin(uClock * 0.8 + aEnd.z * 40.0)) * (1.0 - personMoving) * (1.0 - isWorking);
  float side = mod(limb, 2.0) < 0.5 ? -1.0 : 1.0;

  if (limb == ${LIMB.leftLeg}.0 || limb == ${LIMB.rightLeg}.0) {
    point = turnForward(point, hip, stride * side * 0.55);
  } else if (limb == ${LIMB.tool}.0) {
    if (isWorking > 0.5) {
      // Narzędzie przedłuża prawą rękę.
      point = turnForward(point, 0.5 * isPoint, 1.45);
      point = point + vec3(0.0, 0.34, 0.3) * isPoint;
      point = turnForward(point, shoulder, 0.72 + 1.5 * lift);
    } else {
      // Odłożone leży tam, gdzie ktoś pracował, a kto nie pracował, ten go nie ma.
      point = point * step(0.1, aSuit.w);
      return vec3(point.y - 0.5 * isPoint, point.x * 0.4 + 0.02 * isPoint, point.z + 0.5 * isPoint);
    }
  } else if (limb == ${LIMB.rightArm}.0) {
    point = turnForward(point, shoulder, mix(stride * 0.5 + talk * 1.1, 0.72 + 1.5 * lift, isWorking));
  } else if (limb == ${LIMB.leftArm}.0) {
    point = turnForward(point, shoulder, mix(-stride * 0.5, 0.8, isWorking));
  }
  // Pochylenie tułowia przy pracy.
  if (limb == ${LIMB.body}.0 || limb >= ${LIMB.leftArm}.0) {
    point = turnForward(point, hip, -isWorking * (0.32 - 0.18 * lift));
  }
  point.y += abs(stride) * 0.035 * isPoint;
  return point;
}

vec3 placePerson(vec3 point, float isPoint) {
  vec3 posed = posePerson(point, isPoint) * mix(1.0, aEnd.w, isPoint);
  // Odłożone narzędzie zostaje na miejscu pracy i nie idzie z człowiekiem.
  bool stays = kind.x == ${LIMB.tool}.0 && personGoneM > 0.0;
  vec2 facing = stays ? towards(aStart.z) : personFacing;
  vec2 place = stays ? aStart.xy : personPlace;
  return vec3(
    posed.x * facing.y + posed.z * facing.x,
    posed.y,
    -posed.x * facing.x + posed.z * facing.y
  ) + vec3(place.x, aCap.w * 16.0, place.y) * isPoint;
}
`;

/** Postacie w kombinezonach i kaskach, ze światłem takim samym jak reszta sceny. */
export function createPersonMaterial(time: CrowdTime): Material {
  const material = new MeshLambertMaterial({ vertexColors: true });
  extend(material, time, WALK + POSE, {
    color_vertex: 'vColor.rgb *= kind.y > 1.5 ? aCap.rgb : kind.y > 0.5 ? aSuit.rgb : vec3(1.0);',
    beginnormal_vertex: 'walkPerson();\nobjectNormal = placePerson(objectNormal, 0.0);',
    begin_vertex: 'transformed = placePerson(transformed, 1.0);',
  });
  return material;
}

/**
 * Prosta postać stojąca daleko. Pojawia się o chwili `aStart.w`, rosnąc z ziemi. Z ponad 180 m
 * widać tylko, że tłum gęstnieje.
 */
export function createDistantMaterial(time: CrowdTime): Material {
  const material = new MeshLambertMaterial({ vertexColors: true });
  extend(material, time, `${WALK}attribute vec2 kind;`, {
    color_vertex: 'vColor.rgb *= kind.y > 1.5 ? aCap.rgb : aSuit.rgb;',
    begin_vertex: /* glsl */ `
      float grown = smoothstep(aStart.w, aStart.w + 2.0, uWalk);
      float shift = 0.12 * sin(uClock * 0.6 + aEnd.z * 6.283);
      transformed = transformed * vec3(1.0, aEnd.w * grown, 1.0) * step(0.01, grown)
        + vec3(aStart.x + shift * position.y, 0.0, aStart.y);`,
  });
  return material;
}

/**
 * Długie cienie na ziemi. Mieszanie „mniejsza wartość wygrywa” sprawia, że nakładające się cienie
 * nie robią się coraz ciemniejsze.
 */
export function createPersonShadowMaterial(time: CrowdTime, color: string): Material {
  const [dx, dy, dz] = SUNLIGHT;
  const reachM = (1.75 * Math.hypot(dx, dz)) / -dy;
  const length = Math.hypot(dx, dz);
  const material = new MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: CustomBlending,
    blendEquation: MinEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
  });
  extend(material, time, WALK, {
    begin_vertex: /* glsl */ `
      walkPerson();
      vec2 along = vec2(${(dx / length).toFixed(4)}, ${(dz / length).toFixed(4)});
      vec2 across = vec2(along.y, -along.x);
      float legs = 1.0 + 0.7 * abs(sin(personGoneM * 4.1 + aEnd.z * 6.283)) * personMoving * step(position.z, 0.3);
      vec2 ground = personPlace
        + (along * position.z * ${reachM.toFixed(3)} + across * position.x * legs) * aEnd.w * step(aCap.w, 0.001);
      transformed = vec3(ground.x, 0.05, ground.y);`,
  });
  return material;
}

/** Dopisuje własny kod za wskazanymi fragmentami programu cieniującego biblioteki. */
function extend(material: Material, time: CrowdTime, declarations: string, after: Record<string, string>): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uClock = time.clock;
    shader.uniforms.uWalk = time.walk;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${declarations}`);
    for (const [chunk, code] of Object.entries(after)) {
      shader.vertexShader = shader.vertexShader.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`);
    }
  };
  // Bez własnego klucza biblioteka użyłaby gotowego programu z innego materiału tego samego rodzaju.
  const key = declarations + Object.values(after).join();
  material.customProgramCacheKey = () => key;
}
