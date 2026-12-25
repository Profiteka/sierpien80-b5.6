import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasStruck } from '../../src/scenes/crane/people/hammerRhythm.ts';

/** Chwile uderzeń w ciągu minuty przy podanej liczbie klatek na sekundę. */
function strikes(phase: number, framesPerSecond: number): number[] {
  const deltaS = 1 / framesPerSecond;
  const frames = Array.from({ length: 60 * framesPerSecond }, (_, index) => (index + 1) * deltaS);
  return frames.filter((clockS) => hasStruck(clockS, deltaS, phase));
}

test('młot uderza w tych samych chwilach przy każdej liczbie klatek na sekundę', () => {
  for (const phase of [0, 0.3, 0.618, 0.95]) {
    const smooth = strikes(phase, 90);
    const choppy = strikes(phase, 20);
    assert.equal(choppy.length, smooth.length);
    choppy.forEach((clockS, index) => assert.ok(Math.abs(clockS - smooth[index]) < 0.051));
  }
});

test('po sześciu uderzeniach młot odpoczywa przez trzy zamachy', () => {
  const times = strikes(0, 90);
  const gaps = times.slice(1).map((clockS, index) => clockS - times[index]);
  const beatS = Math.min(...gaps);
  assert.deepEqual(
    gaps.slice(0, 11).map((gap) => Math.round(gap / beatS)),
    [1, 1, 1, 1, 1, 4, 1, 1, 1, 1, 1],
  );
});
