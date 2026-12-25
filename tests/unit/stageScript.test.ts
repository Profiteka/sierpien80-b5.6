import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getScene, SCENE_NUMBERS } from '../../src/content/scenes.ts';
import { StageScript } from '../../src/scenes/stageScript.ts';

test('krok czeka na koniec kwestii i na swoją przerwę', () => {
  const script = new StageScript([{ kwestia: 'A' }, { zdarzenie: 'syrena', po_s: 2 }, { kwestia: 'B' }]);
  assert.deepEqual(script.update(0.1, false), { kwestia: 'A' });
  assert.equal(script.hasReached('A'), true);
  assert.equal(script.hasReached('B'), false);
  assert.equal(script.update(10, true), null);
  assert.equal(script.update(1.5, false), null);
  assert.deepEqual(script.update(0.6, false), { zdarzenie: 'syrena', po_s: 2 });
  assert.equal(script.isFinished, false);
  assert.deepEqual(script.update(0.1, false), { kwestia: 'B' });
  assert.equal(script.isFinished, true);
  assert.equal(script.update(5, false), null);
});

test('w każdej scenie przebieg etapów zawiera wszystkie kwestie w kolejności z dokumentacji', () => {
  for (const number of SCENE_NUMBERS) {
    const { etapy, kwestie } = getScene(number);
    const spoken = etapy.flatMap(({ przebieg }) => przebieg.flatMap(({ kwestia }) => kwestia ?? []));
    assert.deepEqual(spoken, kwestie.map(({ id }) => id));
  }
});
