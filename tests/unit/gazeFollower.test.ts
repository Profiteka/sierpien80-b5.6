import assert from 'node:assert/strict';
import { test } from 'node:test';
import { radians } from '../../src/angles.ts';
import { GazeFollower } from '../../src/ui/gazeFollower.ts';

/** Patrzy w podanym kierunku przez podany czas. */
function look(follower: GazeFollower, yawDeg: number, lastsS: number): number {
  for (let time = 0; time < lastsS; time += 1 / 72) {
    follower.update(1 / 72, radians(yawDeg));
  }
  return (follower.yaw * 180) / Math.PI;
}

test('napisy stoją, gdy gracz tylko się rozgląda', () => {
  const follower = new GazeFollower();
  assert.equal(look(follower, 20, 3), 0);
  assert.equal(look(follower, -25, 3), 0);
});

test('napisy doganiają wzrok, gdy gracz się odwróci', () => {
  const follower = new GazeFollower();
  assert.ok(Math.abs(look(follower, 90, 2) - 90) < 3);
  // Stoją dalej, gdy wzrok drgnie.
  const stopped = follower.yaw;
  look(follower, 80, 1);
  assert.equal(follower.yaw, stopped);
});

test('napisy idą za wzrokiem krótszą drogą', () => {
  const follower = new GazeFollower();
  follower.jumpTo(radians(170));
  const yaw = look(follower, -150, 2);
  assert.ok(Math.abs(yaw - 210) < 3, `tabliczka jest na ${yaw}°`);
});
