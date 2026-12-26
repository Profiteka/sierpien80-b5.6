import assert from 'node:assert/strict';
import { test } from 'node:test';
import scena2 from '../../content/scena2.json' with { type: 'json' };
import { barsOfWing, HORNS, type PlayerPlace, playerPlace, SPACE } from '../../src/scenes/gate/gateSpace.ts';
import { BROTHER_PLACE, canReach, HANDOVER } from '../../src/scenes/gate/people/brother.ts';
import { arrangeCrowd, distance, distanceToWay, hidesGate } from '../../src/scenes/gate/people/layout.ts';

const { brama: GATE, biuro_przepustek: OFFICE, tablice: BOARDS, slup_z_glosnikami: POLE } = SPACE;
const { rozmowcy: SPEAKERS, brat: BROTHER } = scena2.ludzie;
const PLACES = Object.keys(SPACE.miejsca_gracza) as PlayerPlace[];
/** Tyle miejsca zajmuje stojący człowiek. */
const BODY_M = 0.25;
/** Tak daleko sięga ręką gracz, który siedzi i lekko się pochyla. */
const REACH_M = 0.65;

test('układ sceny 2 trzyma się wymiarów z dokumentacji', () => {
  assert.deepEqual([GATE.szerokosc_m, GATE.wysokosc_m], [8, 3]);
  const [, playerZ] = playerPlace('w_tlumie');
  assert.ok(Math.abs(playerZ - GATE.z_m - 5) < 0.5, 'gracz stoi ok. 5 m przed bramą');
  assert.equal(BOARDS.length, 2);
  for (const { x_m } of [OFFICE, ...BOARDS]) {
    assert.ok(x_m > GATE.szerokosc_m / 2, 'biuro przepustek i tablice są na prawo od bramy');
  }
  assert.ok(Math.abs(POLE.x_m) > GATE.szerokosc_m / 2, 'słup nie stoi w przejściu');
  assert.ok(HORNS.length > 0 && HORNS.every(({ place }) => place[1] > GATE.wysokosc_m), 'głośniki wiszą nad bramą');
});

test('rozmówców jest dwunastu i stoją od 2 do 6 m od gracza', () => {
  assert.equal(SPEAKERS.length, 12);
  for (const { id, kogo, x_m, z_m } of SPEAKERS) {
    const away = distance([x_m, z_m], playerPlace('w_tlumie'));
    assert.ok(away >= 2 && away <= 6, `${id} stoi ${away.toFixed(1)} m od gracza`);
    assert.equal(z_m < GATE.z_m, kogo === 'stoczniowiec', `${id} stoi po złej stronie bramy`);
  }
});

test('tłum ma tylu ludzi, ilu trzeba, i nie wchodzi na gracza ani na siebie', () => {
  const crowd = arrangeCrowd();
  const isWorker = ({ kogo }: { kogo: string }) => kogo === 'stoczniowiec';
  const inFront = crowd.filter(({ side }) => side === 'plac').length + SPEAKERS.filter((one) => !isWorker(one)).length;
  const behind = crowd.filter(({ side }) => side === 'stocznia').length + SPEAKERS.filter(isWorker).length;
  assert.ok(inFront >= 150 && inFront <= 300, `przed bramą stoi ${inFront} osób`);
  assert.ok(behind >= 15 && behind <= 25, `za bramą stoi ${behind} osób`);

  const everyone = [...crowd.map(({ x, z }) => [x, z] as const), ...SPEAKERS.map(({ x_m, z_m }) => [x_m, z_m] as const)];
  for (const [index, person] of everyone.entries()) {
    for (const place of PLACES) {
      const away = distance([...person], playerPlace(place));
      assert.ok(away > SPACE.miejsca_gracza[place].wolne_wokol_m - 0.001, `ktoś stoi ${away.toFixed(2)} m od miejsca „${place}”`);
    }
    for (const other of everyone.slice(index + 1)) {
      assert.ok(distance([...person], [...other]) > 2 * BODY_M, `dwie osoby stoją w tym samym miejscu: ${person}`);
    }
  }
});

test('tłum nie zasłania bramy, rozmówców ani drogi brata', () => {
  for (const { side, x, z } of arrangeCrowd()) {
    if (side === 'plac') {
      assert.ok(!hidesGate([x, z]), `osoba w ${x.toFixed(1)}, ${z.toFixed(1)} zasłania bramę`);
      for (const { id, x_m, z_m } of SPEAKERS) {
        assert.ok(distanceToWay([x, z], playerPlace('w_tlumie'), [x_m, z_m]) > BODY_M, `ktoś zasłania: ${id}`);
      }
    } else {
      const [from, via, to] = BROTHER.droga.map(([a, b]) => [a, b] as [number, number]);
      assert.ok(Math.min(distanceToWay([x, z], from, via), distanceToWay([x, z], via, to)) > 2 * BODY_M, 'ktoś stoi na drodze brata');
    }
  }
});

test('dłoń z paczką dosięga brata między prętami', () => {
  const [playerX, playerZ] = playerPlace('przy_kracie');
  const [handX, , handZ] = HANDOVER;
  assert.ok(Math.hypot(handX - playerX, handZ - playerZ) < REACH_M, 'dłoń brata jest w zasięgu siedzącego gracza');
  assert.ok(BROTHER_PLACE[1] < GATE.z_m, 'brat stoi za kratą');
  // Brat wyciąga rękę w przerwę między prętami, a nie w pręt.
  const bars = barsOfWing().flatMap((x) => [GATE.x_m + x, GATE.x_m - x]);
  assert.ok(Math.min(...bars.map((x) => Math.abs(x - handX))) > 0.06);

  assert.ok(canReach({ x: handX, y: 1.1, z: GATE.z_m }), 'paczka między prętami');
  assert.ok(canReach({ x: handX - 0.4, y: 0.7, z: GATE.z_m - 0.05 }), 'paczka o dwa pręty dalej i nisko');
  assert.ok(canReach({ x: handX + 0.1, y: 1.1, z: handZ }), 'paczka na dłoni brata');
  assert.ok(!canReach({ x: playerX, y: 1, z: playerZ - 0.25 }), 'paczka przy ciele gracza');
  assert.ok(!canReach({ x: handX - 1, y: 1.1, z: GATE.z_m }), 'paczka daleko od brata');
  assert.ok(!canReach({ x: handX, y: 0.1, z: GATE.z_m }), 'paczka na ziemi');
});
