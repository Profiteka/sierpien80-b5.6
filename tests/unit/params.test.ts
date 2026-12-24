import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readParams } from '../../src/params.ts';

test('bez parametrów zaznaczona jest scena 1, a diagnostyka wyłączona', () => {
  assert.deepEqual(readParams(''), { scene: 1, debug: false });
});

test('odczytuje scenę i tryb diagnostyczny', () => {
  assert.deepEqual(readParams('?scene=2&debug=1'), { scene: 2, debug: true });
});

test('nieznana scena wraca do pierwszej', () => {
  assert.equal(readParams('?scene=7').scene, 1);
});
