import { readFileSync } from 'node:fs';
import { getScene, SCENE_NUMBERS } from '../src/content/scenes.ts';

export const FACTS_FILE = 'docs/FAKTY_UZYTE.md';
export const TABLE_START = '<!-- tabela tekstów: początek -->';
export const TABLE_END = '<!-- tabela tekstów: koniec -->';

/** Tabela wszystkich tekstów historycznych aplikacji z podstawą każdego z nich. */
export function buildFactsTable(): string {
  const rows = SCENE_NUMBERS.flatMap((number) => {
    const scene = getScene(number);
    const place = `Scena ${number}`;
    return [
      [`${place}, tytuł`, scene.tytul, scene.tytul_podstawa],
      ...scene.kwestie.map((line) => [`${place}, ${line.id}, ${line.rola}`, line.tekst, line.podstawa]),
      ...scene.plansza.sekcje.flatMap(({ naglowek, punkty }) =>
        punkty.map((point) => [`${place}, plansza, „${naglowek.replace(':', '')}”`, point.tekst, point.podstawa]),
      ),
    ] as [string, string, string[]][];
  });
  return [
    '| Miejsce w aplikacji | Dokładny tekst | Podstawa |',
    '| --- | --- | --- |',
    ...rows.map(([place, text, basis]) => `| ${place} | ${text} | ${basis.join(', ')} |`),
  ].join('\n');
}

/** Zwraca treść pliku z faktami z podmienioną tabelą. */
export function withFreshTable(): string {
  const content = readFileSync(FACTS_FILE, 'utf8');
  const [before, rest] = content.split(TABLE_START);
  const after = rest.split(TABLE_END)[1];
  return `${before}${TABLE_START}\n\n${buildFactsTable()}\n\n${TABLE_END}${after}`;
}
