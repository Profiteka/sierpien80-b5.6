/**
 * Łamanie tekstu na wiersze według polskich zasad składu. Treść zostaje bez zmian,
 * zmienia się tylko miejsce złamania.
 */

const NUMBER = /^\d+([.,]\d+)?$/;
/** Jednoliterowe spójniki i przyimki oraz skróty, które nie mogą zostać same na końcu wiersza. */
const KEEP_WITH_NEXT = /^[(„]?(a|i|o|u|w|z|nr|ok\.|im\.)$/i;

/** Dzieli tekst na części, których nie wolno rozdzielić: „w kabinie”, „14 sierpnia”, „nr 2”, „1980 r.”. */
export function splitIntoUnits(text: string): string[] {
  const units: string[] = [];
  let unit = '';
  for (const word of text.split(' ')) {
    unit = unit === '' ? word : `${unit} ${word}`;
    if (!NUMBER.test(word) && !KEEP_WITH_NEXT.test(word)) {
      units.push(unit);
      unit = '';
    }
  }
  if (unit !== '') {
    units.push(unit);
  }
  return units;
}

export function wrapText(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const unit of splitIntoUnits(text)) {
    const candidate = line === '' ? unit : `${line} ${unit}`;
    if (line !== '' && measure(candidate) > maxWidth) {
      lines.push(line);
      line = unit;
    } else {
      line = candidate;
    }
  }
  if (line !== '') {
    lines.push(line);
  }
  return lines;
}
