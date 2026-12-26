import assert from 'node:assert/strict';
import { test } from 'node:test';
import scena1 from '../../content/scena1.json' with { type: 'json' };
import { STRIKE_SAMPLE_RATE, synthesizeStrike } from '../../src/audio/struckObject.ts';
import { SeededRandom } from '../../src/random.ts';

const STEEL = Object.entries(scena1.dzwieki.mloty).map(([name, { od_hz, do_hz, tony, tlumienie, zetkniecie_ms }]) => ({
  name,
  object: { lowHz: od_hz, highHz: do_hz, tones: tony, damping: tlumienie, contactMs: zetkniecie_ms },
}));

/** Udział energii powyżej podanej częstotliwości, liczony z widma początku dźwięku. */
function shareAbove(samples: Float32Array, limitHz: number): number {
  const length = 1024;
  let [above, all] = [0, 0];
  for (let bin = 1; bin < length / 2; bin++) {
    let [re, im] = [0, 0];
    for (let i = 0; i < length; i++) {
      const angle = (2 * Math.PI * bin * i) / length;
      re += samples[i] * Math.cos(angle);
      im += samples[i] * Math.sin(angle);
    }
    const energy = re * re + im * im;
    all += energy;
    above += (bin * STRIKE_SAMPLE_RATE) / length > limitHz ? energy : 0;
  }
  return above / all;
}

test('kolejne uderzenia w tę samą stal brzmią inaczej i nie są przesterowane', () => {
  for (const { name, object } of STEEL) {
    const random = new SeededRandom(1);
    const [one, other] = [synthesizeStrike(object, random), synthesizeStrike(object, random)];
    const difference = one.reduce((sum, sample, index) => sum + (sample - (other[index] ?? 0)) ** 2, 0);
    const energy = one.reduce((sum, sample) => sum + sample * sample, 0);
    assert.ok(difference > 0.5 * energy, name);
    assert.ok(Math.max(...one.map(Math.abs)) <= 1, name);
  }
});

test('młoty nie kłują w uszy: wysokie tony mają małą część energii', () => {
  for (const { name, object } of STEEL) {
    const share = shareAbove(synthesizeStrike(object, new SeededRandom(2)), 3000);
    assert.ok(share < 0.1, `${name}: ${(share * 100).toFixed(1)}%`);
  }
});
