import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type MoveName, MOVES } from '../../src/scenes/people/moveLibrary.ts';
import { hasStruck, type Move, phaseAt } from '../../src/scenes/people/moves.ts';
import { ANKLE_M, FLOATS_PER_POSE, writePose } from '../../src/scenes/people/skeleton.ts';

const NAMES = Object.keys(MOVES) as MoveName[];
const STRIKING = NAMES.filter((name) => (MOVES[name] as Move).strikeAt !== undefined);

/** Chwile uderzeń w ciągu minuty przy podanej liczbie klatek na sekundę. */
function strikes(move: Move, offset: number, framesPerSecond: number): number[] {
  const deltaS = 1 / framesPerSecond;
  const frames = Array.from({ length: 60 * framesPerSecond }, (_, index) => (index + 1) * deltaS);
  return frames.filter((clockS) => hasStruck(move, clockS, deltaS, offset));
}

test('narzędzia uderzają w tych samych chwilach przy każdej liczbie klatek na sekundę', () => {
  assert.ok(STRIKING.length >= 3);
  for (const name of STRIKING) {
    for (const offset of [0, 0.3, 0.618, 0.95]) {
      const smooth = strikes(MOVES[name], offset, 90);
      const choppy = strikes(MOVES[name], offset, 20);
      assert.ok(smooth.length > 10, name);
      assert.equal(choppy.length, smooth.length, name);
      choppy.forEach((clockS, index) => assert.ok(Math.abs(clockS - smooth[index]) < 0.051, name));
    }
  }
});

test('po serii uderzeń człowiek odpoczywa i wtedy nic nie słychać', () => {
  for (const name of STRIKING) {
    const move: Move = MOVES[name];
    const { play, length } = move.series!;
    const gaps = strikes(move, 0, 90).map((clockS, index, all) => clockS - (all[index - 1] ?? clockS)).slice(1);
    assert.ok(Math.max(...gaps) > (length - play) * move.loop, name);
    // W przerwie postać czeka w pozie z początku pętli.
    assert.equal(phaseAt(move, (play + 0.5) * move.loop, 0), 0, name);
  }
});

test('każdy ruch jest pętlą bez skoku i nikt nie zapada się w ziemię', () => {
  const first = new Float32Array(FLOATS_PER_POSE);
  const last = new Float32Array(FLOATS_PER_POSE);
  for (const name of NAMES) {
    const move: Move = MOVES[name];
    writePose(move.pose(0), first);
    writePose(move.pose(1 - 1e-6), last);
    first.forEach((value, index) => assert.ok(Math.abs(value - last[index]) < 0.02, `${name}: pętla się nie zamyka`));
    for (let phase = 0; phase < 1; phase += 1 / 64) {
      const { footL, footR } = move.pose(phase);
      assert.ok(Math.min(footL[1], footR[1]) > ANKLE_M - 0.001, `${name}: stopa pod ziemią`);
    }
  }
});
