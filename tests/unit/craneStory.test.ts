import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getScene } from '../../src/content/scenes.ts';
import { type CraneCommand, STANDSTILL } from '../../src/scenes/crane/craneState.ts';
import { CraneStory } from '../../src/scenes/crane/craneStory.ts';

const FRAME_S = 1 / 30;

interface Result {
  /** Etapy i czas ich trwania w sekundach. */
  stages: Record<string, number>;
  repeats: string[];
  helped: boolean;
  story: CraneStory;
}

/** Gra całą scenę. `play` wybiera ruch dźwigni, a lektor mówi tyle, ile trwa jego nagranie. */
function run(play: (story: CraneStory) => CraneCommand, startStage: string | null = null): Result {
  const story = new CraneStory(startStage);
  const result: Result = { stages: {}, repeats: [], helped: false, story };
  let speechS = 0;
  const say = () => {
    speechS = getScene(1).kwestie.find(({ id }) => id === story.openingLine)!.czas_s;
  };
  say();
  for (let time = 0; !story.isOver && time < 300; time += FRAME_S) {
    speechS -= FRAME_S;
    result.stages[story.stage.id] = (result.stages[story.stage.id] ?? 0) + FRAME_S;
    result.helped ||= story.help !== null;
    for (const event of story.update(FRAME_S, play(story), speechS > 0)) {
      if (event === 'powtorz_polecenie') {
        result.repeats.push(story.stage.id);
        say();
      } else {
        story.nextStage();
        say();
      }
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

test('gracz, który słucha poleceń, sam odkłada ładunek', () => {
  for (const gear of [1, 2] as const) {
    const { stages, helped, repeats, story } = run(obey(gear));
    assert.deepEqual(Object.keys(stages), ['S1-1', 'S1-2', 'S1-3']);
    assert.ok(story.crane.isPlaced && story.crane.isAligned);
    assert.equal(helped, false, `bieg ${gear}`);
    assert.deepEqual(repeats, []);
    assert.ok(stages['S1-2'] + stages['S1-3'] < 90, 'transport i odłożenie trwają najwyżej 90 s');
  }
});

test('gdy gracz nic nie robi, scena powtarza polecenia, pomaga i mieści się w limitach', () => {
  const { stages, helped, repeats, story } = run(() => STANDSTILL);
  assert.ok(story.crane.isPlaced && story.crane.isAligned);
  assert.equal(helped, true);
  assert.deepEqual(repeats, ['S1-2', 'S1-3']);
  assert.ok(Math.abs(stages['S1-1'] - 40) < 0.1);
  assert.ok(Math.abs(stages['S1-2'] - 60) < 0.1);
  assert.ok(stages['S1-3'] <= 75);
});

test('gdy gracz ciągle psuje, scena i tak idzie dalej', () => {
  const { story } = run(() => ({ slew: 2, hoist: 2 }));
  assert.ok(story.crane.isPlaced && story.isOver);
});

test('strzałka uczy obu dźwigni od razu, a potem wraca dopiero po 15 s bez postępu', () => {
  const learning = new CraneStory(null);
  assert.deepEqual(learning.hint, { slew: -1, hoist: 0 });

  const story = new CraneStory('S1-2');
  assert.deepEqual(story.hint, STANDSTILL);
  for (let time = 0; time < 15.1; time += FRAME_S) {
    story.update(FRAME_S, STANDSTILL, false);
  }
  assert.deepEqual(story.hint, { slew: -1, hoist: 0 });
  story.update(1, { slew: -2, hoist: 0 }, false);
  assert.deepEqual(story.hint, STANDSTILL);
});

test('etap wybrany w adresie zaczyna się od pasującego położenia ładunku', () => {
  assert.equal(new CraneStory('S1-3').crane.travelled, 0.5);
  const finished = new CraneStory('S1-4');
  assert.ok(finished.crane.isPlaced && finished.isOver);
});
