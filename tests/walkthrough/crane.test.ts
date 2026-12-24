/** Scena 1 w emulatorze gogli: gracz uczy się dźwigni, przenosi ładunek z placu i stawia go na podporach. */
import { test } from 'node:test';
import { CAB } from '../../src/scenes/crane/craneState.ts';
import { EmulatedApp, type Place } from './emulator.ts';

/** Siedzi przodem do sceny w środku pokoju, więc miejsca w scenie i w pokoju są te same. */
const SEATED = { xM: 0, zM: 0, yawDeg: 0, eyesM: 1.2, handsM: 0.75 };
/** Wysokość gałki nad pulpitem. */
const KNOB_M = 0.2;
const PUSH_M = 0.1;
const STAGE_MS = 40_000;

test('scena 1 sterowana dźwigniami od początku do końca', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&scene=1', SEATED);
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S1-1');

  await app.turn('head', 0, -25);

  // Lewą dźwignię gracz chwyta z bliska.
  const [x, y, z] = CAB.dzwignia_obrotu_m;
  const pushRight = () => app.moveHand('left', [x + PUSH_M, y + KNOB_M, z]);
  await app.moveHand('left', [x, y + KNOB_M, z]);
  await app.trigger('left', true);
  await pushRight();
  await app.page.waitForTimeout(1500);
  await app.screenshot('s1-1-lewa-dzwignia');

  // Prawą chwyta z daleka promieniem.
  const hand: Place = [0.3, 1.05, 0];
  const [knobX, knobY, knobZ] = [CAB.dzwignia_haka_m[0], CAB.dzwignia_haka_m[1] + KNOB_M, CAB.dzwignia_haka_m[2]];
  const [dx, dy, dz] = [knobX - hand[0], knobY - hand[1], knobZ - hand[2]];
  await app.moveHand('right', hand);
  await app.turn('right', degrees(Math.atan2(-dx, -dz)), degrees(Math.atan2(dy, Math.hypot(dx, dz))));
  await app.trigger('right', true);
  await app.moveHand('right', [hand[0], hand[1], hand[2] - PUSH_M]);
  await app.waitForStage('S1-2', STAGE_MS);
  await app.screenshot('s1-2');

  // Dalej trzyma obie. Ładunek zjeżdża na ziemię dopiero nad podporami.
  await app.waitForStage('S1-3', STAGE_MS);
  await app.page.waitForTimeout(9000);
  await app.screenshot('s1-3-nad-podporami');
  await app.waitForStage('S1-4', STAGE_MS);
  await app.trigger('left', false);
  await app.trigger('right', false);
  await app.turn('head', 0, 0);
  await app.page.waitForTimeout(1000);
  await app.screenshot('s1-4-koniec');

  await app.pressAlong(0, 10, () => !('vr' in document.documentElement.dataset));
  await app.waitForStartPage();
  await app.checkNoProblems();
});

function degrees(radians: number): number {
  return (radians * 180) / Math.PI;
}
