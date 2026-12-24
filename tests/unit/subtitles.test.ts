import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildCues, estimateDuration, splitSubtitles } from '../../src/audio/subtitles.ts';

const lines = ['scena1', 'scena2'].flatMap((scene) => {
  const file = new URL(`../../content/${scene}.json`, import.meta.url);
  return JSON.parse(readFileSync(file, 'utf8')).kwestie as { id: string; tekst: string; czas_s: number; napisy_od_s?: number[] }[];
});

test('napisy każdej kwestii odtwarzają jej tekst znak po znaku', () => {
  assert.equal(lines.length, 19);
  for (const line of lines) {
    assert.equal(splitSubtitles(line.tekst).join(' '), line.tekst, line.id);
  }
});

test('żaden napis nie jest dłuższy niż dwa wiersze', () => {
  for (const line of lines) {
    for (const cue of splitSubtitles(line.tekst)) {
      assert.ok(cue.length <= 95, `${line.id}: ${cue.length} znaków: ${cue}`);
    }
  }
});

test('napisy pokrywają cały czas nagrania bez przerw', () => {
  for (const line of lines) {
    const cues = buildCues(line.tekst, line.czas_s, line.napisy_od_s);
    assert.equal(cues[0].fromS, 0);
    assert.ok(Math.abs(cues.at(-1)!.toS - line.czas_s) < 1e-9);
    cues.slice(1).forEach((cue, i) => assert.equal(cue.fromS, cues[i].toS));
  }
});

test('początki napisów pasują do podziału kwestii i rosną', () => {
  for (const line of lines.filter(({ napisy_od_s }) => napisy_od_s)) {
    const cues = buildCues(line.tekst, line.czas_s, line.napisy_od_s);
    assert.equal(line.napisy_od_s!.length, cues.length - 1, line.id);
    cues.forEach((cue) => assert.ok(cue.toS > cue.fromS, `${line.id}: ${cue.text}`));
  }
});

test('bez nagrania czas wynika z długości tekstu', () => {
  assert.equal(estimateDuration('x'.repeat(30)), 2);
});
