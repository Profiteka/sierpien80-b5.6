import assert from 'node:assert/strict';
import { test } from 'node:test';
import { splitIntoUnits, wrapText } from '../../src/ui/textLayout.ts';

const byLength = (text: string): number => text.length;

test('nie rozdziela przyimków, liczb i skrótów od następnego słowa', () => {
  assert.deepEqual(splitIntoUnits('Szedł w stronę bramy nr 2 o świcie'), ['Szedł', 'w stronę', 'bramy', 'nr 2 o świcie']);
  assert.deepEqual(splitIntoUnits('14 sierpnia 1980 r. ok. 10 tys. osób'), ['14 sierpnia', '1980 r.', 'ok. 10 tys.', 'osób']);
});

test('złamane wiersze składają się z powrotem w ten sam tekst', () => {
  const text = 'Na placu zebrało się ponad 10 tys. robotników. Oddali hołd poległym w Grudniu 1970 i zaśpiewali hymn.';
  const lines = wrapText(text, 30, byLength);
  assert.ok(lines.length > 1);
  assert.equal(lines.join(' '), text);
});

test('żaden wiersz nie przekracza szerokości, jeśli mieszczą się w niej słowa', () => {
  for (const line of wrapText('Lektor czyta tekst, a napisy pokazują to samo słowo w słowo.', 20, byLength)) {
    assert.ok(line.length <= 20, line);
  }
});

test('pojedyncze zbyt długie słowo zajmuje własny wiersz', () => {
  assert.deepEqual(wrapText('ab konstantynopolitańczyk cd', 5, byLength), ['ab', 'konstantynopolitańczyk', 'cd']);
});
