import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyFrameRate, chooseFrameRate } from '../../src/xr/frameRate.ts';

test('wybiera pierwszą obsługiwaną częstotliwość z listy życzeń', () => {
  assert.equal(chooseFrameRate([90, 80, 72], [72, 80, 90, 120]), 90);
  assert.equal(chooseFrameRate([90, 80, 72], [60, 72]), 72);
  assert.equal(chooseFrameRate([90, 80, 72], []), null);
});

test('ustawia częstotliwość sesji i podaje tę, która obowiązuje', async () => {
  const session = {
    supportedFrameRates: new Float32Array([72, 90]),
    frameRate: 72,
    async updateTargetFrameRate(rate: number) {
      this.frameRate = rate;
    },
  };
  const info = await applyFrameRate(session as unknown as XRSession, [90, 72]);
  assert.deepEqual(info, { current: 90, supported: [72, 90] });
});

test('odmowa zmiany częstotliwości nie przerywa sesji', async () => {
  const session = {
    supportedFrameRates: new Float32Array([72, 90]),
    frameRate: 72,
    updateTargetFrameRate: () => Promise.reject(new Error('odmowa')),
  };
  const info = await applyFrameRate(session as unknown as XRSession, [90]);
  assert.equal(info.current, 72);
});
