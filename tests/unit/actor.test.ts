import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SeededRandom } from '../../src/random.ts';
import { Actor } from '../../src/scenes/people/actor.ts';
import { MoveLibrary, type MoveName } from '../../src/scenes/people/moveLibrary.ts';
import { toWorld } from '../../src/scenes/people/placement.ts';
import type { Point3 } from '../../src/scenes/solidBuilder.ts';
import { JumpWatch, RecordedCrowd } from './recordedCrowd.ts';

const FRAME_S = 1 / 72;
const NAMES: readonly MoveName[] = ['stoi', 'rozmawia', 'trzyma_krate', 'siega', 'podaje_kartki', 'siega_po_kartki', 'pokazuje_w_prawo', 'pokazuje_w_lewo', 'macha'];
const [X_M, Z_M] = [1, -2];

function stage(move: MoveName) {
  const recorded = new RecordedCrowd(NAMES);
  const actor = new Actor(recorded.asCrowd, new MoveLibrary(NAMES), 0, { x: X_M, z: Z_M, facing: 0.4 }, move);
  const watch = new JumpWatch(recorded, 0);
  const advance = (seconds: number, what: string) => {
    for (let leftS = seconds; leftS > 0; leftS -= FRAME_S) {
      actor.update(FRAME_S);
      watch.check(FRAME_S, what);
    }
  };
  return { recorded, actor, advance };
}

test('aktor przerywa jedno zajęcie drugim i nic mu przy tym nie przeskakuje', () => {
  const random = new SeededRandom(80);
  const { actor, advance } = stage('stoi');
  const { right } = actor.hands;
  const inReach = (): Point3 => {
    const placement = { x: X_M, z: Z_M, floorM: 0, scale: 1, facing: actor.facing };
    return toWorld(placement, [random.between(-0.5, 0.2), random.between(0.9, 1.4), random.between(0.3, 0.6)]);
  };
  const acts: Record<string, () => void> = {
    ruch: () => actor.perform(random.pick(NAMES)),
    obrót: () => actor.turnTo(random.between(-3, 3)),
    spojrzenie: () => actor.lookAt(random.pick([null, [3, 1.6, 1], [-2, 1.2, 0], [1, 1.1, -1.5]])),
    sięganie: () => (right.isFree ? right.reach(inReach(), random.between(0.5, 0.9)) : right.release(random.between(0.5, 0.9))),
    gest: () => actor.gestureWith(random.pick(['macha', 'pokazuje_w_prawo', null])),
  };
  for (let i = 0; i < 400; i++) {
    const what = random.pick(Object.keys(acts));
    acts[what]();
    advance(random.between(0.05, 1.2), what);
  }
});

test('aktor, wokół którego nic się nie dzieje, płynnie wraca do ruchu z biblioteki i nie zajmuje procesora', () => {
  const { recorded, actor, advance } = stage('rozmawia');
  advance(1, 'początek');
  assert.ok(!recorded.isActing(0), 'na początku procesor nie ma nic do roboty');
  actor.perform('trzyma_krate');
  actor.turnTo(1.5);
  advance(FRAME_S, 'nowy ruch');
  assert.ok(recorded.isActing(0));
  advance(6, 'powrót');
  assert.ok(!recorded.isActing(0));
  assert.ok(actor.isSettled && Math.abs(actor.facing - 1.5) < 0.03);
});
