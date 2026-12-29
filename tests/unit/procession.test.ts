import assert from 'node:assert/strict';
import { test } from 'node:test';
import scena1 from '../../content/scena1.json' with { type: 'json' };
import { formProcession, Marcher } from '../../src/scenes/crane/people/procession.ts';
import { NO_STRIDE, type Stride } from '../../src/scenes/people/journey.ts';
import { MOVES } from '../../src/scenes/people/moveLibrary.ts';

const { liczba: COLUMN, z_boku: JOINING } = scena1.ludzie.pochod;
const FRAME_S = 1 / 30;
/** Bliżej siebie środki dwóch osób nie zmieszczą się bez zderzenia. */
const SHOULDERS_M = 0.35;
/** Tyle trwa etap z pochodem. */
const LASTS_S = 42;

const marchers = formProcession().map((plan) => new Marcher(plan));
const column = marchers.slice(0, COLUMN);

function strideOf(marcher: Marcher, timeS: number): Stride {
  const stride = { ...NO_STRIDE };
  marcher.at(timeS, stride);
  return stride;
}

test('w pochodzie idzie tyle osób, ile podają dane sceny', () => {
  assert.equal(marchers.length, COLUMN + JOINING);
});

test('ludzie w pochodzie prawie nigdy nie wchodzą na siebie', () => {
  for (let timeS = 0; timeS < LASTS_S; timeS += 1.5) {
    const places = marchers.map((marcher) => strideOf(marcher, timeS)).sort((a, b) => a.z - b.z);
    let touching = 0;
    places.forEach(({ x, z }, index) => {
      for (let next = index + 1; next < places.length && places[next].z - z < SHOULDERS_M; next++) {
        touching += Math.hypot(places[next].x - x, places[next].z - z) < SHOULDERS_M ? 1 : 0;
      }
    });
    assert.ok(touching <= marchers.length / 60, `po ${timeS} s ${touching} par wchodzi na siebie`);
  }
});

test('każdy przebiera nogami tak szybko, jak naprawdę idzie, i patrzy tam, dokąd idzie', () => {
  for (const marcher of column.filter((_, index) => index % 9 === 0)) {
    const { step, scale, journey } = marcher.plan;
    for (let timeS = journey.departS + 2; timeS < LASTS_S; timeS += 3.1) {
      const [before, after] = [strideOf(marcher, timeS), strideOf(marcher, timeS + FRAME_S)];
      const goneM = Math.hypot(after.x - before.x, after.z - before.z);
      const steppedM = after.goneM - before.goneM;
      assert.ok(goneM / FRAME_S > 0.7 && goneM / FRAME_S < 2, `${step}: idzie ${(goneM / FRAME_S).toFixed(2)} m/s`);
      assert.ok(Math.abs(goneM / steppedM - 1) < 0.05, `${step}: nogi idą inaczej niż ciało`);
      assert.ok((steppedM / FRAME_S / (MOVES[step].loop * scale)) < 1.4, 'za szybkie kroki');
      const heading = Math.atan2(after.x - before.x, after.z - before.z);
      const turned = Math.atan2(Math.sin(heading - before.facing), Math.cos(heading - before.facing));
      assert.ok(Math.abs(turned) < 0.08, `${step}: idzie bokiem o ${turned.toFixed(2)} rad`);
    }
  }
});

test('nikt nie cofa się ani nie przeskakuje, gdy pochód rusza', () => {
  for (const marcher of marchers.filter((_, index) => index % 7 === 0)) {
    let last = strideOf(marcher, 0);
    for (let timeS = FRAME_S; timeS < LASTS_S; timeS += FRAME_S) {
      const now = strideOf(marcher, timeS);
      assert.ok(now.goneM >= last.goneM - 1e-6, 'ktoś się cofa');
      assert.ok(Math.hypot(now.x - last.x, now.z - last.z) < 2.1 * FRAME_S, 'ktoś przeskoczył');
      last = now;
    }
  }
});
