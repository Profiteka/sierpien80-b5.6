import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getScene } from '../../src/content/scenes.ts';
import { GateStory, type PlayerActs } from '../../src/scenes/gate/gateStory.ts';

const FRAME_S = 1 / 30;
const LINES = getScene(2).kwestie;
const NOTHING: PlayerActs = { asked: null, hasGivenParcel: false };

interface Result {
  stages: Record<string, number>;
  heard: string[];
  tasks: string[];
  helped: string[];
  story: GateStory;
}

/** Gra całą scenę. `play` dostaje automat i czas etapu, a kwestie trwają tyle, ile ich nagrania. */
function run(play: (story: GateStory, stageS: number) => PlayerActs, startStage: string | null = null): Result {
  const story = new GateStory(startStage);
  const result: Result = { stages: {}, heard: [], tasks: [], helped: [], story };
  let speechS = 0;
  for (let time = 0; !story.isOver && time < 400; time += FRAME_S) {
    speechS -= FRAME_S;
    const { id } = story.stage;
    result.stages[id] = (result.stages[id] ?? 0) + FRAME_S;
    if (story.isHelping && !result.helped.includes(id)) {
      result.helped.push(id);
    }
    if (story.task && story.task !== result.tasks.at(-1)) {
      result.tasks.push(story.task);
    }
    for (const event of story.update(FRAME_S, play(story, result.stages[id]), speechS > 0)) {
      if (event.kind === 'line') {
        assert.ok(speechS <= 0, `${event.id} przerywa poprzednią kwestię`);
        speechS = LINES.find((line) => line.id === event.id)!.czas_s;
        result.heard.push(event.id);
      } else if (event.kind === 'cue') {
        result.heard.push(event.name);
      } else {
        assert.ok(speechS <= 0, `etap ${id} urywa kwestię`);
        story.nextStage();
      }
    }
  }
  return result;
}

/** Pyta kobietę, mężczyznę i stoczniowca, a paczkę podaje, gdy tylko brat ją przyjmuje. */
function obedient(): (story: GateStory, stageS: number) => PlayerActs {
  const toAsk: PlayerActs['asked'][] = ['kobieta', 'mezczyzna', 'stoczniowiec'];
  let sinceS = 0;
  return (story) => {
    sinceS += FRAME_S;
    const asked = story.canAsk && sinceS > 6 ? (toAsk.shift() ?? null) : null;
    sinceS = asked ? 0 : sinceS;
    return { asked, hasGivenParcel: story.isParcelAwaited };
  };
}

test('gracz, który pyta ludzi i podaje paczkę, słyszy wszystkie kwestie po kolei i bez pomocy', () => {
  const { stages, heard, helped, tasks } = run(obedient());
  assert.deepEqual(Object.keys(stages), ['S2-1', 'S2-2', 'S2-3', 'S2-4']);
  assert.deepEqual(helped, []);
  assert.deepEqual(heard.filter((entry) => LINES.some(({ id }) => id === entry)), LINES.map(({ id }) => id));
  assert.deepEqual(tasks, ['zapytaj', 'zapytaj_przy_bramie', 'podajesz_nazwisko', 'czekaj', 'podaj_paczke']);
});

test('bez gracza scena powtarza polecenia, sama prowadzi rozmowę i mieści się w limitach', () => {
  // Brat bierze paczkę sam, gdy scena pomaga.
  const { stages, heard, helped } = run((story) => ({ asked: null, hasGivenParcel: story.isHelping && story.isParcelAwaited }));
  assert.deepEqual(helped, ['S2-2', 'S2-4']);
  assert.deepEqual(heard, [
    'L2-01', 'L2-02', 'L2-03', 'L2-03', 'N2-03', 'N2-04', 'M2-01', 'kartki', 'L2-04',
    'brat_podchodzi', 'L2-05', 'L2-05', 'N2-05', 'L2-06',
  ]);
  for (const { id, limit_s } of getScene(2).etapy.slice(0, -1)) {
    assert.ok(stages[id] < limit_s!, `${id} trwa ${stages[id].toFixed(1)} s`);
  }
});

test('pytanie zadane w trakcie polecenia czeka na jego koniec, a liczy się ostatnie', () => {
  const story = new GateStory('S2-2');
  assert.deepEqual(story.update(FRAME_S, NOTHING, false), [{ kind: 'line', id: 'L2-03' }]);
  assert.deepEqual(story.update(FRAME_S, { ...NOTHING, asked: 'kobieta' }, true), []);
  assert.deepEqual(story.update(FRAME_S, { ...NOTHING, asked: 'mezczyzna' }, true), []);
  assert.deepEqual(story.update(FRAME_S, NOTHING, false), [{ kind: 'line', id: 'N2-02' }]);
});

test('po rozmowie ze stoczniowcem nie da się już nikogo zapytać', () => {
  const story = new GateStory('S2-2');
  story.update(FRAME_S, NOTHING, false);
  assert.deepEqual(story.update(FRAME_S, { ...NOTHING, asked: 'stoczniowiec' }, false), [{ kind: 'line', id: 'N2-03' }]);
  assert.equal(story.canAsk, false);
  assert.deepEqual(story.update(FRAME_S, { ...NOTHING, asked: 'kobieta' }, false), []);
  assert.equal(story.task, 'podajesz_nazwisko');
});

test('podpowiedź pojawia się po 15 s bez postępu i znika, gdy gracz kogoś zapyta', () => {
  const story = new GateStory('S2-2');
  story.update(FRAME_S, NOTHING, false);
  assert.equal(story.needsHint, false);
  story.update(15, NOTHING, false);
  assert.equal(story.needsHint, true);
  story.update(FRAME_S, { ...NOTHING, asked: 'kobieta' }, false);
  assert.equal(story.needsHint, false);
});

test('paczki nie da się podać przed kwestią „Podaj mu paczkę przez kratę”', () => {
  const story = new GateStory('S2-4');
  for (let time = 0; time < 4; time += FRAME_S) {
    assert.equal(story.isParcelAwaited, false);
    story.update(FRAME_S, NOTHING, false);
  }
  for (let time = 0; time < 2; time += FRAME_S) {
    story.update(FRAME_S, NOTHING, false);
  }
  assert.equal(story.isParcelAwaited, true);
});
