import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getScene } from '../../src/content/scenes.ts';
import { type CraneCommand, STANDSTILL } from '../../src/scenes/crane/craneState.ts';
import { CraneStory } from '../../src/scenes/crane/craneStory.ts';

const FRAME_S = 1 / 30;
const LINES = getScene(1).kwestie.map(({ id }) => id);

interface Result {
  /** Etapy i czas ich trwania w sekundach. */
  stages: Record<string, number>;
  /** Kwestie i zdarzenia w kolejności, w jakiej je słychać. */
  heard: string[];
  helped: boolean;
  /** Zdarzenia, które padły, zanim ładunek stanął na podporach. */
  heardBeforePlaced: string[];
  story: CraneStory;
}

/** Gra całą scenę. `play` wybiera ruch dźwigni, a lektor mówi tyle, ile trwa jego nagranie. */
function run(play: (story: CraneStory) => CraneCommand, startStage: string | null = null): Result {
  const story = new CraneStory(startStage);
  const result: Result = { stages: {}, heard: [], helped: false, heardBeforePlaced: [], story };
  let speechS = 0;
  for (let time = 0; !story.isOver && time < 400; time += FRAME_S) {
    speechS -= FRAME_S;
    result.stages[story.stage.id] = (result.stages[story.stage.id] ?? 0) + FRAME_S;
    result.helped ||= story.help !== null;
    for (const event of story.update(FRAME_S, play(story), speechS > 0)) {
      if (event.kind === 'line') {
        assert.ok(speechS <= 0, `${event.id} przerywa poprzednią kwestię`);
        speechS = getScene(1).kwestie.find(({ id }) => id === event.id)!.czas_s;
        result.heard.push(event.id);
      } else if (event.kind === 'cue') {
        result.heard.push(event.name);
      } else {
        story.nextStage();
      }
    }
    if (!story.crane.isPlaced) {
      result.heardBeforePlaced = [...result.heard];
    }
  }
  return result;
}

/** Robi to, o co prosi bieżące polecenie. */
function obey(gear: 1 | 2): (story: CraneStory) => CraneCommand {
  return ({ task }) => {
    switch (task) {
      case 'nauka_obrotu':
      case 'obroc_w_prawo':
        return { slew: -gear as -1 | -2, hoist: 0 };
      case 'obroc_w_lewo':
        return { slew: gear, hoist: 0 };
      case 'nauka_haka':
      case 'opusc':
        return { slew: 0, hoist: -gear as -1 | -2 };
      default:
        return STANDSTILL;
    }
  };
}

const onlyLines = (heard: string[]) => heard.filter((entry) => LINES.includes(entry));

test('gracz, który słucha poleceń, sam odkłada ładunek i słyszy siedem kwestii po kolei', () => {
  for (const gear of [1, 2] as const) {
    const { stages, heard, helped, heardBeforePlaced, story } = run(obey(gear));
    assert.deepEqual(Object.keys(stages), ['S1-1', 'S1-2', 'S1-3', 'S1-4']);
    assert.ok(story.crane.isPlaced && story.crane.isAligned);
    assert.equal(helped, false, `bieg ${gear}`);
    assert.deepEqual(onlyLines(heard), LINES);
    assert.ok(heardBeforePlaced.includes('L1-05'), 'polecenie pada, zanim ładunek stanie');
  }
});

test('bieg drugi wystarcza, żeby przenieść i odłożyć ładunek w 90 s', () => {
  const { stages } = run(obey(2));
  assert.ok(stages['S1-2'] + stages['S1-3'] < 90);
});

test('syrena odzywa się po kwestii o wydziałach, a przed zdaniem o syrenie', () => {
  const { heard } = run(obey(2));
  const from = heard.indexOf('L1-03');
  assert.deepEqual(heard.slice(from, from + 5), ['L1-03', 'syrena', 'L1-04', 'L1-05', 'glos_z_glosnikow']);
});

test('gdy gracz nic nie robi, scena powtarza polecenia, pomaga i mieści się w limitach', () => {
  const { stages, heard, helped, story } = run(() => STANDSTILL);
  assert.ok(story.crane.isPlaced && story.crane.isAligned && story.isOver);
  assert.equal(helped, true);
  assert.deepEqual(onlyLines(heard), ['L1-01', 'L1-02', 'L1-02', 'L1-03', 'L1-04', 'L1-05', 'L1-05', 'L1-06', 'L1-07']);
  assert.ok(Math.abs(stages['S1-1'] - 40) < 0.1);
  assert.ok(Math.abs(stages['S1-2'] - 60) < 0.1);
  assert.ok(stages['S1-3'] <= 75);
  assert.ok(stages['S1-4'] >= 40 && stages['S1-4'] <= 50, `pochód trwa ${stages['S1-4'].toFixed(1)} s`);
});

test('gdy gracz ciągle psuje, scena i tak idzie dalej', () => {
  const { story } = run(() => ({ slew: 2, hoist: 2 }));
  assert.ok(story.crane.isPlaced && story.isOver);
});

test('przy nauce ładunek nie odjeżdża z placu', () => {
  const story = new CraneStory(null);
  for (let time = 0; time < 30; time += FRAME_S) {
    story.update(FRAME_S, { slew: -2, hoist: 0 }, true);
  }
  assert.equal(story.stage.id, 'S1-1');
  assert.ok(story.crane.travelled < 0.3);
});

test('ładunku nie da się postawić, zanim lektor o to poprosi', () => {
  const story = new CraneStory('S1-3');
  story.crane.jumpTo(0.99);
  for (let time = 0; time < 15; time += FRAME_S) {
    story.update(FRAME_S, { slew: 0, hoist: -2 }, true);
  }
  assert.equal(story.crane.isPlaced, false);
  assert.equal(story.task, null);
});

test('strzałka uczy obu dźwigni od razu, a potem wraca dopiero po 15 s bez postępu', () => {
  const learning = new CraneStory(null);
  assert.deepEqual(learning.hint, { slew: -1, hoist: 0 });
  assert.deepEqual(learning.signal, STANDSTILL);

  const story = new CraneStory('S1-2');
  assert.deepEqual(story.hint, STANDSTILL);
  assert.deepEqual(story.signal, { slew: -1, hoist: 0 });
  for (let time = 0; time < 15.1; time += FRAME_S) {
    story.update(FRAME_S, STANDSTILL, false);
  }
  assert.deepEqual(story.hint, { slew: -1, hoist: 0 });
  story.update(1, { slew: -2, hoist: 0 }, false);
  assert.deepEqual(story.hint, STANDSTILL);
});

test('etap wybrany w adresie zaczyna się od pasującego położenia ładunku', () => {
  assert.equal(new CraneStory('S1-3').crane.travelled, 0.5);
  assert.ok(new CraneStory('S1-4').crane.isPlaced);
  const board = new CraneStory('S1-5');
  assert.ok(board.crane.isPlaced && board.isOver);
});
