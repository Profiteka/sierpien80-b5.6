/** Scena 1 w emulatorze gogli: gracz uczy się dźwigni, przenosi ładunek z placu i stawia go na podporach. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAB } from '../../src/scenes/crane/craneState.ts';
import { EmulatedApp, type Place, SEATED } from './emulator.ts';

/** Wysokość gałki nad pulpitem. */
const KNOB_M = 0.2;
const PUSH_M = 0.1;

test('gracz, który wykonuje polecenia, odkłada ładunek i widzi pochód', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&scene=1', SEATED);
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S1-1');
  await app.turn('head', 0, -25);

  // Lewą dźwignię gracz chwyta z bliska.
  const [x, y, z] = CAB.dzwignia_obrotu_m;
  await app.moveHand('left', [x, y + KNOB_M, z]);
  await app.trigger('left', true);
  await app.moveHand('left', [x + PUSH_M, y + KNOB_M, z]);
  await app.screenshot('s1-1-lewa-dzwignia', 1500);

  // Prawą chwyta z daleka promieniem.
  const hand: Place = [0.3, 1.05, 0];
  await app.aim('right', hand, [CAB.dzwignia_haka_m[0], CAB.dzwignia_haka_m[1] + KNOB_M, CAB.dzwignia_haka_m[2]]);
  await app.trigger('right', true);
  await app.moveHand('right', [hand[0], hand[1], hand[2] - PUSH_M]);
  await app.playUntilStage('S1-2');
  await app.screenshot('s1-2-transport');

  // Dalej trzyma obie. Ładunek zjeżdża na ziemię dopiero nad podporami i po poleceniu lektora.
  await app.playUntilStage('S1-3');
  await app.screenshot('s1-3-stocznia-staje', 12_000);
  await app.playUntilStage('S1-4');
  await app.trigger('left', false);
  await app.trigger('right', false);
  await app.turn('head', 0, -5);
  await app.screenshot('s1-4-pochod', 1500);

  const heard = await app.heardLines(1);
  assert.deepEqual(heard.slice(0, 5), ['L1-01', 'L1-02', 'L1-03', 'L1-04', 'L1-05']);
  await app.checkNoProblems();
});
