import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WebGLRenderer } from '@iwsdk/core';
import type { ErrorLog } from '../../src/debug/errorLog.ts';
import { Monitor } from '../../src/debug/monitor.ts';

test('klatka narysowana za zasłoniętym obrazem nie liczy się do wyniku sceny', () => {
  const render = { calls: 160, triangles: 900_000 };
  const monitor = new Monitor({ info: { render } } as WebGLRenderer, { latest: [] } as unknown as ErrorLog);
  monitor.frameRateHz = 90;
  monitor.sample(0, 'S2-1');
  Object.assign(render, { calls: 70, triangles: 230_000 });
  monitor.sample(1000 / 90, 'S2-1');

  assert.deepEqual(monitor.summary(), [
    'Średnio 90,0 klatek na sekundę przy odświeżaniu 90 Hz.',
    'Najgorszy 1%: 89,7. Rysowanie: najwyżej 70. Błędy: brak.',
  ]);
});
