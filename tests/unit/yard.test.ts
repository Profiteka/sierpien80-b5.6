import assert from 'node:assert/strict';
import { test } from 'node:test';
import scena1 from '../../content/scena1.json' with { type: 'json' };
import { gatherInGroups } from '../../src/scenes/crane/people/choreography.ts';
import { Patrol } from '../../src/scenes/crane/people/patrol.ts';
import { formProcession } from '../../src/scenes/crane/people/procession.ts';
import { blockedM, clearanceM, ROOM_M } from '../../src/scenes/crane/yard/obstacles.ts';
import { STACK_KINDS } from '../../src/scenes/crane/yard/stacks.ts';
import { NO_STRIDE } from '../../src/scenes/people/journey.ts';
import { type Point2, SolidBuilder } from '../../src/scenes/solidBuilder.ts';

const { pochod, wrota_hal: DOORS } = scena1.ludzie;
/** Tak daleko od środka wrót człowiek jest jeszcze w progu hali. */
const DOORSTEP_M = 4;
/** Kto pracuje przy blasze, ten stoi tuż przy niej. */
const AT_WORK_M = 0.3;

const workers = gatherInGroups().filter(({ floorM }) => floorM === 0);
const place = ([x, z]: Point2) => `(${x.toFixed(1)}, ${z.toFixed(1)})`;
const isInDoorway = ([x, z]: Point2) => DOORS.some((door) => Math.hypot(door.x_m - x, door.z_m - z) < DOORSTEP_M);

function along(from: Point2, to: Point2, share: number): Point2 {
  return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

test('nikt nie stoi w stosie blach ani w stanowisku, ani przy pracy, ani w grupie', () => {
  for (const { journey: { from, to }, job } of workers) {
    assert.ok(isInDoorway(from) || clearanceM(from) >= AT_WORK_M, `${job} stoi w przeszkodzie w ${place(from)}`);
    assert.ok(clearanceM(to) >= ROOM_M, `grupa stoi w przeszkodzie w ${place(to)}`);
  }
});

test('ludzie idą do grup naokoło stosów, stanowisk i hal', () => {
  for (const { journey: { from, via, to }, job } of workers) {
    for (const [start, end] of [[from, via], [via, to]] as const) {
      for (let share = 0; share <= 1; share += 0.02) {
        const point = along(start, end, share);
        const isAtStart = Math.hypot(point[0] - from[0], point[1] - from[1]) < 1;
        assert.ok(isAtStart || isInDoorway(point) || clearanceM(point) > 0.1, `${job} przechodzi przez przeszkodę w ${place(point)}`);
      }
    }
  }
});

test('trasy z ładunkiem omijają stosy, także na zakrętach', () => {
  for (const { route, job } of workers) {
    if (route) {
      const patrol = new Patrol(route, 1.2, 0);
      const stride = { ...NO_STRIDE };
      for (let timeS = 0; timeS < 120; timeS += 0.5) {
        patrol.at(timeS, stride);
        assert.ok(clearanceM([stride.x, stride.z]) > ROOM_M, `${job} zahacza o przeszkodę w ${place([stride.x, stride.z])}`);
      }
    }
  }
});

test('dochodzący do pochodu nie przechodzą przez stosy', () => {
  for (const { journey: { from, via, to } } of formProcession().slice(pochod.liczba)) {
    assert.ok(blockedM(from, via) + blockedM(via, to) < 1, `droga z ${place(from)} prowadzi przez przeszkodę`);
  }
});

test('obrys każdego stosu obejmuje całą jego bryłę', () => {
  for (const [name, { add, from, to }] of Object.entries(STACK_KINDS)) {
    const solid = new SolidBuilder();
    add(solid, [0, 0, 0], 0, 5);
    for (const [x, z] of solid.castShadows([0, -1, 0]).flat()) {
      const isInside = x > from[0] - 0.05 && x < to[0] + 0.05 && z > from[1] - 0.05 && z < to[1] + 0.05;
      assert.ok(isInside, `${name} wystaje w ${place([x, z])}`);
    }
  }
});
