import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gatherInGroups } from '../../src/scenes/crane/people/choreography.ts';
import { Patrol } from '../../src/scenes/crane/people/patrol.ts';
import { NO_STRIDE, type Stride, Walk } from '../../src/scenes/people/journey.ts';

const STEP_S = 1 / 30;

/** Najdłuższy krok w metrach między kolejnymi klatkami. */
function longestStep(at: (timeS: number, target: Stride) => void, seconds: number): number {
  const stride = { ...NO_STRIDE };
  let longest = 0;
  at(0, stride);
  for (let timeS = STEP_S; timeS < seconds; timeS += STEP_S) {
    const { x, z } = stride;
    at(timeS, stride);
    longest = Math.max(longest, Math.hypot(stride.x - x, stride.z - z));
  }
  return longest;
}

test('każdy, kto schodzi ze stanowiska, dochodzi do swojej grupy i po drodze nie przeskakuje', () => {
  for (const { journey } of gatherInGroups()) {
    const walk = new Walk(journey);
    const end = { ...NO_STRIDE };
    walk.at(1000, end);
    assert.ok(Math.hypot(end.x - journey.to[0], end.z - journey.to[1]) < 0.01);
    assert.equal(end.pace, 0);
    assert.ok(longestStep((timeS, target) => walk.at(timeS, target), 60) <= journey.paceMS * STEP_S * 1.001);
  }
});

test('kto niesie belkę, zawraca po łuku i idzie stałym krokiem', () => {
  const paceMS = 1.2;
  const patrol = new Patrol({ from: [3, -40], to: [-5, -80] }, paceMS, 0.4);
  assert.ok(longestStep((timeS, target) => patrol.at(timeS, target), 120) <= paceMS * STEP_S * 1.001);
});
