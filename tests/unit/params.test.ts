import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readParams } from '../../src/params.ts';

test('bez parametrów zaznaczona jest scena 1, a diagnostyka wyłączona', () => {
  assert.deepEqual(readParams(''), { scene: 1, debug: false, debugInVr: false, skip: null });
});

test('odczytuje scenę i tryb diagnostyczny', () => {
  assert.deepEqual(readParams('?scene=2&debug=1'), { scene: 2, debug: true, debugInVr: true, skip: null });
});

test('pomiary mogą być tylko na ekranie startowym', () => {
  assert.deepEqual(readParams('?debug=strona'), { scene: 1, debug: true, debugInVr: false, skip: null });
});

test('nieznana scena wraca do pierwszej', () => {
  assert.equal(readParams('?scene=7').scene, 1);
});

test('skok do etapu wybiera też scenę', () => {
  assert.deepEqual(readParams('?skip=S2-3'), { scene: 2, debug: false, debugInVr: false, skip: 'S2-3' });
  assert.equal(readParams('?skip=S3-9').skip, null);
});
