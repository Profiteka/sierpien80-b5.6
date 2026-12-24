/**
 * Porównuje teksty aplikacji z dokumentacją w docs/pakiet znak po znaku: tytuły, etapy, kwestie,
 * plansze końcowe i ich podstawy. Sprawdza też nagrania mowy i tabelę w docs/FAKTY_UZYTE.md.
 * Uruchomienie: npm run check:texts
 */
import { existsSync, readFileSync } from 'node:fs';
import { APP_TITLE } from '../src/config.ts';
import { type EndBoardSection, getScene, SCENE_NUMBERS } from '../src/content/scenes.ts';
import { FACTS_FILE, withFreshTable } from './factsTable.ts';

const read = (path: string) => readFileSync(path, 'utf8');
const brief = read('docs/pakiet/01_BRIEF.md');
const factCard = read('docs/pakiet/02_KARTA_FAKTOW.md');
const scenesDoc = read('docs/pakiet/03_SCENY.md');
const requirements = read('docs/pakiet/04_WYMAGANIA_TECHNICZNE.md');
const recordings: { id: string; plik: string; czas_s: number }[] = JSON.parse(
  read('public/assets/audio/mowa/manifest.json'),
).pliki;

const counts = new Map<string, number>();
const differences: string[] = [];

const title = requirements.match(/Tytuł aplikacji: „(.+?)”/)![1];
compare('tytuł aplikacji', 'src/config.ts', APP_TITLE, title);
compare('tytuł aplikacji', 'index.html', read('index.html').match(/<title>(.*)<\/title>/)![1], title);

for (const number of SCENE_NUMBERS) {
  const scene = getScene(number);
  const chapter = splitByHeading(scenesDoc, '## ').find((part) => part.startsWith(`Scena ${number}:`))!;
  const parts = splitByHeading(chapter, '### ');
  const part = (name: string) => parts.find((text) => text.startsWith(name))!;

  const [, sceneTitle, minutes] = brief.match(new RegExp(`Scena ${number}: „(.+?)”, ok\\. (\\d+) minut`))!;
  compare('tytuły scen', `scena ${number}`, scene.tytul, sceneTitle);
  compare('czasy scen', `scena ${number}`, String(scene.czas_min), minutes);

  const stages = tableRows(part('Przebieg'));
  compare(
    'listy etapów',
    `scena ${number}`,
    scene.etapy.map(({ id, nazwa }) => `${id} ${nazwa}`),
    stages.map(([stage]) => stage),
  );

  // Tabela sceny 1 nie ma kolumny „Kto mówi”, bo mówi tam tylko lektor.
  const lines = tableRows(part('Tekst')).map((cells) =>
    cells.length === 3 ? [cells[0], 'lektor', cells[1], cells[2]] : cells,
  );
  compare('listy kwestii', `scena ${number}`, scene.kwestie.map((line) => line.id), lines.map(([id]) => id));
  for (const [index, [id, role, text, basis]] of lines.entries()) {
    const line = scene.kwestie[index];
    compare('kwestie', id, line.tekst, text);
    compare('role', id, line.rola, role);
    // „mechanizm z F2-02” w dokumentacji to odwołanie do faktu F2-02.
    compare('podstawy kwestii', id, line.podstawa, basis.split(', ').map((entry) => entry.replace('mechanizm z ', '')));
    const recording = recordings.find((entry) => entry.id === id)!;
    compare('nagrania', id, [line.plik, line.czas_s], [`assets/audio/mowa/${recording.plik}`, recording.czas_s]);
    compare('nagrania', `${id}, plik`, existsSync(`public/${line.plik}`), true);
  }

  const board = part('Plansza końcowa');
  compare('plansze', `scena ${number}`, boardLines(scene.plansza.sekcje), quotedLines(board));
  compare(
    'podstawy plansz',
    `scena ${number}`,
    factIds(scene.plansza.sekcje.flatMap(({ punkty }) => punkty.flatMap(({ podstawa }) => podstawa)).join()),
    factIds(board.match(/Podstawa planszy: (.+)/)![1]),
  );
  const choice = stages.at(-1)!.join(' ');
  compare(
    'przyciski plansz',
    `scena ${number}`,
    scene.plansza.przyciski,
    [...choice.matchAll(/„(.+?)”/g)].map(([, label]) => label),
  );

  for (const id of factIds(JSON.stringify(scene))) {
    compare('identyfikatory faktów', id, factCard.includes(`| ${id} |`), true);
  }
}

compare('tabela faktów', FACTS_FILE, read(FACTS_FILE), withFreshTable());

for (const [kind, count] of counts) {
  console.log(`${String(count).padStart(4)}  ${kind}`);
}
if (differences.length > 0) {
  console.error(`\nRóżnice: ${differences.length}\n\n${differences.join('\n\n')}`);
  process.exit(1);
}
console.log('Wszystkie teksty zgadzają się z dokumentacją znak po znaku.');

function compare(kind: string, place: string, actual: unknown, expected: unknown): void {
  counts.set(kind, (counts.get(kind) ?? 0) + 1);
  const [inApp, inDocs] = [JSON.stringify(actual), JSON.stringify(expected)];
  if (inApp !== inDocs) {
    differences.push(`${kind}: ${place}\n  aplikacja:    ${inApp}\n  dokumentacja: ${inDocs}`);
  }
}

function splitByHeading(markdown: string, marker: string): string[] {
  return `\n${markdown}`.split(`\n${marker}`).slice(1);
}

/** Wiersze pierwszej tabeli bez nagłówka i linii oddzielającej. */
function tableRows(markdown: string): string[][] {
  return markdown
    .split('\n')
    .filter((line) => line.startsWith('| '))
    .map((line) => line.slice(2, -2).split(' | '))
    .slice(2);
}

function quotedLines(markdown: string): string[] {
  return markdown
    .split('\n')
    .filter((line) => line.startsWith('> '))
    .map((line) => line.slice(2));
}

function boardLines(sections: EndBoardSection[]): string[] {
  return sections.flatMap(({ naglowek, uklad, punkty }) =>
    uklad === 'lista'
      ? [`**${naglowek}**`, ...punkty.map(({ tekst }) => `- ${tekst}`)]
      : [`**${naglowek}** ${punkty.map(({ tekst }) => tekst).join(' ')}`],
  );
}

function factIds(text: string): string[] {
  return [...new Set(text.match(/F\d-\d\d/g))].sort();
}
