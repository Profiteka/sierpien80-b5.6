import assert from 'node:assert/strict';
import { test } from 'node:test';
import scena2 from '../../content/scena2.json' with { type: 'json' };
import { getScene } from '../../src/content/scenes.ts';
import { barsOfWing, playerPlace, SPACE } from '../../src/scenes/gate/gateSpace.ts';
import { LEAFLET_MOVES, LeafletChain } from '../../src/scenes/gate/people/leafletChain.ts';
import { distance, PASSERS } from '../../src/scenes/gate/people/layout.ts';
import { Actor } from '../../src/scenes/people/actor.ts';
import { PASS_M } from '../../src/scenes/people/gateMoves.ts';
import { MoveLibrary, type MoveName } from '../../src/scenes/people/moveLibrary.ts';
import type { Point2, Point3 } from '../../src/scenes/solidBuilder.ts';
import { RecordedCrowd } from './recordedCrowd.ts';

const { lancuch: CHAIN, odstep_m: APART_M } = scena2.ludzie.kartki;
const PLACES = CHAIN.map(({ id }): Point2 => {
  const speaker = scena2.ludzie.rozmowcy.find((one) => one.id === id);
  return speaker ? [speaker.x_m, speaker.z_m] : PASSERS.find((one) => one.id === id)!.place;
});
const FRAME_S = 1 / 72;
/** Środek prawej dłoni, gdy postać stoi prosto. */
const PALM_R: Point3 = [-0.185, 0.8, 0];
/** Tyle zostaje do końca etapu, gdy kartki ruszają: przerwa i kwestia lektora, która o nich mówi. */
const STAGE_LEFT_S = (() => {
  const { etapy, kwestie } = getScene(2);
  const steps = etapy.flatMap(({ przebieg }) => przebieg);
  const { kwestia, po_s = 0 } = steps[steps.findIndex(({ zdarzenie }) => zdarzenie === 'kartki') + 1];
  return po_s + kwestie.find(({ id }) => id === kwestia)!.czas_s;
})();

test('sąsiedzi w łańcuchu stoją na odległość dwóch wyciągniętych rąk', () => {
  assert.ok(Math.abs(APART_M - 2 * PASS_M.ahead) < 0.001);
  for (const [index, place] of PLACES.slice(1).entries()) {
    const apart = distance(place, PLACES[index]);
    assert.ok(Math.abs(apart - APART_M) < 0.003, `${CHAIN[index + 1].id} stoi ${apart.toFixed(3)} m od poprzedniej osoby`);
  }
});

test('kartki przechodzą przez bramę w środku przerwy między prętami', () => {
  const inside = PLACES.findLastIndex(([, z]) => z < SPACE.brama.z_m);
  const [[fromX, fromZ], [toX, toZ]] = [PLACES[inside], PLACES[inside + 1]];
  const x = fromX + ((SPACE.brama.z_m - fromZ) / (toZ - fromZ)) * (toX - fromX);
  const nearestBar = Math.min(...barsOfWing().flatMap((bar) => [Math.abs(x - bar), Math.abs(x + bar)]));
  assert.ok(Math.abs(nearestBar - SPACE.brama.odstep_pretow_m / 2) < 0.005, `do najbliższego pręta jest ${nearestBar.toFixed(3)} m`);
});

test('ludzie z kartkami nie stoją tuż przy graczu', () => {
  for (const place of ['przed_krata', 'przy_kracie'] as const) {
    for (const { id, place: spot } of PASSERS) {
      const awayM = distance(spot, playerPlace(place));
      assert.ok(awayM > SPACE.miejsca_gracza[place].wolne_wokol_m, `${id} stoi za blisko miejsca „${place}”`);
    }
  }
});

test('plik obchodzi wszystkich, nie skacze, nie wypada z rąk i zdąży przed końcem etapu', () => {
  const names: MoveName[] = [...LEAFLET_MOVES, 'stoi'];
  const recorded = new RecordedCrowd(names);
  const moves = new MoveLibrary(names);
  const people = PLACES.map(([x, z], person) => {
    const facing = z < SPACE.brama.z_m ? 0 : Math.PI;
    return new Actor(recorded.asCrowd, moves, person, { x, z, facing }, person === 0 ? 'trzyma_kartki' : 'stoi');
  });
  const stack = people.length;
  const chain = new LeafletChain(recorded.asCrowd, people, stack);
  const middleOfStack = () => recorded.pointOf(stack, 'prop', [0, 0, 0]);
  const toNearestPalm = (at: Point3) => Math.min(...people.map(({ person }) => apart(at, recorded.pointOf(person, 'handR', PALM_R))));

  const advance = () => {
    const passedAt = chain.direct(FRAME_S);
    people.forEach((one) => one.update(FRAME_S));
    chain.update();
    return passedAt;
  };
  for (let i = 0; i < 3 / FRAME_S; i++) {
    assert.equal(advance(), null, 'przed sygnałem nikt nie podaje kartek');
  }
  chain.start();
  let [clockS, passes, last] = [0, 0, middleOfStack()];
  while (passes < people.length - 1) {
    clockS += FRAME_S;
    assert.ok(clockS < STAGE_LEFT_S - 1, 'kartki idą za wolno');
    if (advance()) {
      passes++;
    }
    const now = middleOfStack();
    assert.ok(apart(now, last) < 0.03, `plik przeskoczył po ${clockS.toFixed(2)} s`);
    assert.ok(toNearestPalm(now) < 0.13, `plik wisi w powietrzu po ${clockS.toFixed(2)} s`);
    last = now;
  }
  for (let i = 0; i < 6 / FRAME_S; i++) {
    assert.equal(advance(), null, 'reszta pliku zostaje u ostatniej osoby');
  }
  assert.ok(apart(middleOfStack(), recorded.pointOf(people.length - 1, 'handR', PALM_R)) < 0.13);
  assert.ok(people.slice(0, -1).every(({ holds }) => holds), 'każdy zostaje ze swoją kartką');
});

function apart(one: Point3, other: Point3): number {
  return Math.hypot(...one.map((value, axis) => value - other[axis]));
}
