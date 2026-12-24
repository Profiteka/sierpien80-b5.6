import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FrameRateGuard } from '../../src/xr/frameRateGuard.ts';

function lowersWithin(fps: number, targetHz: number, seconds: number): boolean {
  const guard = new FrameRateGuard();
  return Array.from({ length: fps * seconds }).some(() => guard.add(1 / fps, targetHz));
}

test('obniża częstotliwość, gdy gogle stale nie nadążają', () => {
  assert.equal(lowersWithin(75, 90, 10), true);
});

test('nie rusza częstotliwości, gdy klatek jest dość albo spadek jest krótki', () => {
  assert.equal(lowersWithin(89, 90, 60), false);
  assert.equal(lowersWithin(60, 90, 5), false);
});
