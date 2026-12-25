import assert from 'node:assert/strict';
import { test } from 'node:test';
import { convexHull } from '../../src/scenes/convexHull.ts';

test('wypukła otoczka pomija punkty w środku i na krawędziach', () => {
  const hull = convexHull([[0, 0], [2, 0], [1, 1], [2, 2], [0, 2], [1, 0], [0, 0]]);
  assert.equal(hull.length, 4);
  for (const corner of [[0, 0], [2, 0], [2, 2], [0, 2]]) {
    assert.ok(hull.some(([x, y]) => x === corner[0] && y === corner[1]));
  }
});
