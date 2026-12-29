import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WebGLRenderer } from 'three';
import type { ErrorLog } from '../../src/debug/errorLog.ts';
import { Monitor } from '../../src/debug/monitor.ts';

const FRAME_MS = 1000 / 90;

function createMonitor(render = { calls: 0, triangles: 0 }): Monitor {
  const monitor = new Monitor({ info: { render } } as WebGLRenderer, { latest: [] } as unknown as ErrorLog);
  monitor.frameRateHz = 90;
  return monitor;
}

test('klatka narysowana za zasłoniętym obrazem nie liczy się do wyniku sceny', () => {
  const render = { calls: 160, triangles: 900_000 };
  const monitor = createMonitor(render);
  monitor.begin(2);
  monitor.sample(0, 'S2-1');
  Object.assign(render, { calls: 70, triangles: 230_000 });
  monitor.sample(FRAME_MS, 'S2-1');

  assert.deepEqual(monitor.summary(), [
    'Średnio 90,0 klatek na sekundę przy odświeżaniu 90 Hz.',
    'Najgorszy 1%: 89,7. Rysowanie: najwyżej 70. Błędy: brak.',
  ]);
});

test('po przejściu obu scen widać wynik każdej z nich', () => {
  const monitor = createMonitor();
  assert.deepEqual(monitor.results(), []);
  for (const [scene, frameMs] of [[1, FRAME_MS], [2, 2 * FRAME_MS]] as const) {
    monitor.begin(scene);
    monitor.sample(0, `S${scene}-1`);
    monitor.sample(frameMs, `S${scene}-1`);
  }

  assert.deepEqual(monitor.results(), ['Scena 1: średnio 90,0, najgorszy 1%: 89,7', 'Scena 2: średnio 45,0, najgorszy 1%: 44,9']);
});
