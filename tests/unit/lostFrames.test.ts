import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LostFrames } from '../../src/debug/lostFrames.ts';

const PERIOD_MS = 1000 / 90;

test('drobne wahania czasu to nie zgubione klatki', () => {
  const lost = new LostFrames();
  for (const share of [0.7, 1, 1.3, 1.45]) {
    lost.add(PERIOD_MS * share, 5, PERIOD_MS, 'S2-1');
  }
  assert.equal(lost.total, 0);
});

test('liczy, ile odświeżeń przepadło, osobno w każdym etapie', () => {
  const lost = new LostFrames();
  lost.add(PERIOD_MS * 2, 5, PERIOD_MS, 'S2-1');
  lost.add(PERIOD_MS, 5, PERIOD_MS, 'S2-1');
  lost.add(PERIOD_MS * 4.1, 5, PERIOD_MS, 'S2-2');
  assert.deepEqual([...lost.perStage], [['S2-1', 1], ['S2-2', 3]]);
  assert.equal(lost.total, 4);
});

test('porównuje pracę procesora w klatkach na czas i w spóźnionych', () => {
  const lost = new LostFrames();
  assert.deepEqual(lost.workMs, { inTime: null, late: null });
  lost.add(PERIOD_MS, 4, PERIOD_MS, 'S2-1');
  lost.add(PERIOD_MS, 6, PERIOD_MS, 'S2-1');
  lost.add(PERIOD_MS * 2, 14, PERIOD_MS, 'S2-1');
  assert.deepEqual(lost.workMs, { inTime: 5, late: 14 });
});
