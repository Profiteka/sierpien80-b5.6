import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FrameStats } from '../../src/debug/frameStats.ts';

test('równe klatki dają średnią i 1% najgorszych równe częstotliwości', () => {
  const stats = new FrameStats();
  for (let i = 0; i < 900; i++) {
    stats.add(1000 / 90);
  }
  const { averageFps, worstFps, frames } = stats.totalSummary();
  assert.equal(frames, 900);
  assert.ok(Math.abs(averageFps - 90) < 0.01);
  assert.ok(Math.abs(worstFps - 90) < 1);
});

test('1% najgorszych liczy tylko najdłuższe klatki', () => {
  const stats = new FrameStats();
  for (let i = 0; i < 1000; i++) {
    stats.add(i % 100 === 0 ? 50 : 10);
  }
  assert.ok(Math.abs(stats.totalSummary().worstFps - 20) < 0.1);
  assert.ok(stats.totalSummary().averageFps > 95);
});

test('okno pamięta tylko ostatnie klatki, a suma całą scenę', () => {
  const stats = new FrameStats(100);
  for (let i = 0; i < 100; i++) {
    stats.add(100);
  }
  for (let i = 0; i < 100; i++) {
    stats.add(10);
  }
  assert.ok(Math.abs(stats.recentSummary().averageFps - 100) < 0.01);
  assert.equal(stats.totalSummary().frames, 200);
});

test('po wyzerowaniu nie ma klatek', () => {
  const stats = new FrameStats();
  stats.add(10);
  stats.reset();
  assert.deepEqual(stats.totalSummary(), { frames: 0, averageFps: 0, worstFps: 0 });
});
