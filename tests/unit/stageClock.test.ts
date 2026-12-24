import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getScene } from '../../src/content/scenes.ts';
import { StageClock } from '../../src/scenes/stageClock.ts';

/** Sekunda po sekundzie. Zwraca chwile, w których zegar kazał powtórzyć polecenie. */
function run(clock: StageClock, seconds: number, someoneSpeaks = false): number[] {
  return Array.from({ length: seconds }, (_, second) => second + 1).filter(() => clock.update(1, someoneSpeaks));
}

test('bez postępu po 15 s przychodzi podpowiedź, a po 30 s jedna powtórka polecenia', () => {
  for (const scene of [1, 2] as const) {
    const clock = new StageClock(getScene(scene), null);
    run(clock, 14);
    assert.equal(clock.needsHint, false);
    run(clock, 1);
    assert.equal(clock.needsHint, true);
    assert.deepEqual(run(clock, 60), [15]);
  }
});

test('postęp cofa podpowiedź, ale nie limit etapu', () => {
  const clock = new StageClock(getScene(1), 'S1-2');
  run(clock, 20);
  clock.progress();
  assert.equal(clock.needsHint, false);
  assert.equal(clock.remainingS, 40);
  assert.deepEqual(run(clock, 40), [30]);
  assert.equal(clock.remainingS, 0);
});

test('podpowiedź czeka, aż lektor skończy mówić', () => {
  const clock = new StageClock(getScene(1), null);
  run(clock, 20, true);
  assert.equal(clock.needsHint, false);
  run(clock, 15);
  assert.equal(clock.needsHint, true);
});

test('zaczyna od wskazanego etapu i przechodzi do następnego', () => {
  const clock = new StageClock(getScene(1), 'S1-2');
  assert.equal(clock.stage.id, 'S1-2');
  run(clock, 50);
  clock.next();
  assert.equal(clock.stage.id, 'S1-3');
  assert.equal(clock.remainingS, 75);
  assert.equal(clock.needsHint, false);
});
