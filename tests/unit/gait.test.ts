import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Gait, STROLL, walk } from '../../src/scenes/people/gait.ts';
import { FLOATS_PER_POSE, pointOn, writePose } from '../../src/scenes/people/skeleton.ts';
import type { Point3 } from '../../src/scenes/solidBuilder.ts';

/** Podeszwa lewego buta: pięta, nasada palców i czubek. */
const SOLE: readonly Point3[] = [[0.095, 0, -0.06], [0.095, 0, 0.12], [0.095, 0, 0.175]];
const STEPS = 240;
/** Stopa podpiera ciało od dotknięcia piętą do oderwania palców. */
const ON_GROUND = 0.6;

const GAITS: Record<string, Gait> = {
  spacer: STROLL,
  'krótki krok': { ...STROLL, strideM: 0.8, arms: 0.4 },
  'szybki krok': { strideM: 1.6, arms: 1.2, leanDeg: 5, sway: 1 },
};

test('stopa, która podpiera ciało, nie ślizga się po ziemi i w nią nie wchodzi', () => {
  const pose = new Float32Array(FLOATS_PER_POSE);
  for (const [name, gait] of Object.entries(GAITS)) {
    let last: Point3[] | null = null;
    for (let step = 0; step <= STEPS; step++) {
      const phase = step / STEPS;
      writePose(walk(phase % 1, gait), pose);
      const sole = SOLE.map((point): Point3 => {
        const [x, y, z] = pointOn(pose, 'footL', point);
        return [x, y, z + phase * gait.strideM];
      });
      const lowest = sole.reduce((best, [, y], index) => (y < sole[best][1] ? index : best), 0);
      assert.ok(sole[lowest][1] > -0.015, `${name}: but pod ziemią w ${phase.toFixed(2)} kroku`);
      if (last && phase < ON_GROUND) {
        const slip = (Math.abs(sole[lowest][2] - last[lowest][2]) * STEPS) / gait.strideM;
        assert.ok(slip < 0.12, `${name}: stopa ślizga się z ${(slip * 100).toFixed(0)}% szybkości marszu w ${phase.toFixed(2)} kroku`);
        assert.ok(sole[lowest][1] < 0.012, `${name}: stopa wisi nad ziemią w ${phase.toFixed(2)} kroku`);
      }
      last = sole;
    }
  }
});
