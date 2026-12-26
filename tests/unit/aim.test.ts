import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Ray, Vector3 } from 'three';
import scena2 from '../../content/scena2.json' with { type: 'json' };
import { aimAt } from '../../src/scenes/gate/aim.ts';
import type { Point2 } from '../../src/scenes/solidBuilder.ts';

const PLACES = scena2.ludzie.rozmowcy.map(({ x_m, z_m }): Point2 => [x_m, z_m]);
/** Prawa dłoń gracza, który siedzi, i takiego, który stoi. */
const HANDS = [new Vector3(0.25, 0.75, -0.3), new Vector3(0.25, 1.2, -0.3)];

/** Promień z dłoni w punkt, a potem skręcony w bok o podany kąt. */
function pointed(from: Vector3, to: Vector3, asideDeg = 0): Ray {
  const direction = to.clone().sub(from).normalize();
  return new Ray(from.clone(), direction.applyAxisAngle(new Vector3(0, 1, 0), (asideDeg * Math.PI) / 180));
}

test('promień w tułów wybiera właśnie tego rozmówcę', () => {
  for (const hand of HANDS) {
    for (const [target, [x, z]] of PLACES.entries()) {
      const aim = aimAt(pointed(hand, new Vector3(x, 1.2, z)), PLACES);
      assert.equal(aim?.target, target, scena2.ludzie.rozmowcy[target].id);
      assert.ok(Math.hypot(aim.point.x - x, aim.point.z - z) < 0.3, 'promień kończy się na tej osobie');
    }
  }
});

test('drżąca dłoń może chybić o kilka stopni', () => {
  const [hand] = HANDS;
  const target = scena2.ludzie.rozmowcy.findIndex(({ id }) => id === 'kobieta_z_siatka');
  const [x, z] = PLACES[target];
  const chest = new Vector3(x, 1.2, z);
  assert.equal(aimAt(pointed(hand, chest, 8), [PLACES[target]])?.target, 0);
  assert.equal(aimAt(pointed(hand, chest, 20), [PLACES[target]]), null);
});

test('wskazany jest ten, kto stoi bliżej na drodze promienia', () => {
  const hand = new Vector3(0, 1.2, 0);
  assert.equal(aimAt(pointed(hand, new Vector3(0, 1.2, -5)), [[0.1, -5], [0, -2.5]])?.target, 1);
});

test('promień w niebo, w ziemię albo za siebie nikogo nie wybiera', () => {
  const hand = new Vector3(0, 1.2, 0);
  for (const to of [new Vector3(0, 9, -3), new Vector3(0, 0, -0.4), new Vector3(0, 1.2, 5)]) {
    assert.equal(aimAt(pointed(hand, to), [[0, -3]]), null);
  }
});
