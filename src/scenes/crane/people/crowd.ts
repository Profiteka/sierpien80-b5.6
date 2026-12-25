import {
  type BufferGeometry,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  type Material,
  Mesh,
} from '@iwsdk/core';
import { SeededRandom } from '../../../random.ts';
import type { Point2 } from '../../solidBuilder.ts';
import { COLORS } from '../palette.ts';
import {
  createDistantMaterial,
  createPersonMaterial,
  createPersonShadowMaterial,
  type CrowdTime,
} from './crowdMaterial.ts';
import { createDistantFigure, createFigure, createShadowFigure } from './figure.ts';

export type Work = 'mlot' | 'spawanie' | 'pomoc';

/** Jedna osoba: skąd, którędy i dokąd idzie. Kto stoi w miejscu, ma same równe punkty. */
export interface Person {
  from: Point2;
  via: Point2;
  to: Point2;
  /** Zwrot na początku i na końcu drogi, w radianach. Zero to strona gracza. */
  facing: number;
  facingAtEnd: number;
  /** Chwila wyjścia od początku marszu. Dla ludzi na placu: chwila, w której się pojawiają. */
  departS: number;
  paceMS: number;
  work?: Work | undefined;
  /** Wysokość podłoża, na przykład rusztowania. */
  floorM?: number | undefined;
  /** Faza zamachów młotem, które słychać, od 0 do 1. Kto jej nie ma, porusza się w fazie losowej. */
  heardPhase?: number | undefined;
}

/** Wartości czytane przez program cieniujący: rodzaj pracy i najwyższe podłoże. */
const WORK_CODES: Record<Work, number> = { mlot: 1, spawanie: 0.5, pomoc: 0 };
const MAX_FLOOR_M = 16;

const SUITS = ['#4b5d80', '#5a6c88', '#3f4d69', '#66707f', '#7c7568', '#56616e', '#6d5f58'].map(toRgb);
const CAPS = ['#f3efe4', '#f3efe4', '#efc040', '#efc040', '#e58a3c', '#7d95b4'].map(toRgb);

/** Tłum narysowany jednym wywołaniem i jego cienie drugim. */
export class Crowd {
  readonly object = new Group();
  readonly time: CrowdTime = { clock: { value: 0 }, walk: { value: -1 } };

  static near(people: readonly Person[], seed: number): Crowd {
    const crowd = new Crowd();
    const traits = describe(people, seed);
    crowd.add(createFigure(), traits, people.length, createPersonMaterial(crowd.time));
    crowd.add(
      createShadowFigure(),
      traits,
      people.length,
      createPersonShadowMaterial(crowd.time, COLORS.personShade),
    );
    return crowd;
  }

  static distant(people: readonly Person[], seed: number): Crowd {
    const crowd = new Crowd();
    crowd.add(createDistantFigure(), describe(people, seed), people.length, createDistantMaterial(crowd.time));
    return crowd;
  }

  private constructor() {}

  private add(figure: BufferGeometry, traits: Traits, count: number, material: Material): void {
    const geometry = new InstancedBufferGeometry();
    geometry.instanceCount = count;
    geometry.setIndex(figure.index);
    Object.entries(figure.attributes).forEach(([name, attribute]) => geometry.setAttribute(name, attribute));
    Object.entries(traits).forEach(([name, attribute]) => geometry.setAttribute(name, attribute));
    const mesh = new Mesh(geometry, material);
    // Biblioteka nie zna drogi ludzi, więc nie umie sprawdzić, czy są w polu widzenia.
    mesh.frustumCulled = false;
    this.object.add(mesh);
  }
}

type Traits = Record<'aStart' | 'aVia' | 'aEnd' | 'aSuit' | 'aCap', InstancedBufferAttribute>;

function describe(people: readonly Person[], seed: number): Traits {
  const random = new SeededRandom(seed);
  const rows = people.map((person) => {
    const { from, via, to, facing, facingAtEnd, departS, paceMS, work = 'pomoc', floorM = 0 } = person;
    const phase = person.heardPhase ?? random.between(0, 1);
    return {
      aStart: [...from, facing, departS],
      aVia: [...via, facingAtEnd, paceMS],
      aEnd: [...to, phase, random.between(0.94, 1.07)],
      aSuit: [...random.pick(SUITS), WORK_CODES[work]],
      aCap: [...random.pick(CAPS), floorM / MAX_FLOOR_M],
    };
  });
  const floats = (name: 'aStart' | 'aVia' | 'aEnd') =>
    new InstancedBufferAttribute(new Float32Array(rows.flatMap((row) => row[name])), 4);
  const bytes = (name: 'aSuit' | 'aCap') =>
    new InstancedBufferAttribute(new Uint8Array(rows.flatMap((row) => row[name].map((x) => Math.round(x * 255)))), 4, true);
  return { aStart: floats('aStart'), aVia: floats('aVia'), aEnd: floats('aEnd'), aSuit: bytes('aSuit'), aCap: bytes('aCap') };
}

/** Składowe koloru w przestrzeni, w której liczy karta graficzna. */
function toRgb(color: string): number[] {
  return new Color(color).toArray() as number[];
}
