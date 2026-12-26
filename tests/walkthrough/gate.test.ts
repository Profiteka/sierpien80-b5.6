/** Scena 2 w emulatorze gogli: gracz pyta ludzi promieniem, a potem podaje bratu paczkę między prętami. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import scena2 from '../../content/scena2.json' with { type: 'json' };
import { playerPlace } from '../../src/scenes/gate/gateSpace.ts';
import { HANDOVER } from '../../src/scenes/gate/people/brother.ts';
import { EmulatedApp, type EmulatedWindow, type Hand, type Place, SEATED, STANDING } from './emulator.ts';

declare const window: EmulatedWindow;

/** Paczka wisi tyle pod dłonią. */
const HANGS_M = 0.17;
/** Bez pomocy sceny brat dostaje paczkę dużo wcześniej niż po minucie. */
const WITHOUT_HELP_S = 50;

/** Celuje w rozmówcę i naciska spust, aż padnie odpowiedź. Pytać można dopiero po poleceniu lektora. */
async function ask(app: EmulatedApp, hand: Hand, person: string, answer: string): Promise<void> {
  const { x_m, z_m } = scena2.ludzie.rozmowcy.find(({ id }) => id === person)!;
  await app.aim(hand, [hand === 'left' ? -0.2 : 0.2, 0.9, -0.3], [x_m, 1.3, z_m]);
  await app.waitForLine(2, answer, async () => {
    await app.trigger(hand, true);
    await app.trigger(hand, false);
  });
}

/** Miejsce w pokoju, w którym dłoń trzyma paczkę tuż przed dłonią brata, między prętami. */
function betweenBars(): Place {
  const [playerX, playerZ] = playerPlace('przy_kracie');
  const [x, y, z] = HANDOVER;
  return [x - playerX, y + HANGS_M, z - playerZ];
}

async function secondsOfSound(app: EmulatedApp): Promise<number> {
  return app.page.evaluate(() => window.voice.currentTime);
}

test('gracz pyta ludzi, słyszy wywołanie i podaje bratu paczkę', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&skip=S2-2', SEATED);
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S2-2');
  await app.screenshot('s2-2-kogo-zapytac', 6000);
  await app.page.evaluate(() => void (window.skipsDrawing = true));

  await ask(app, 'right', 'kobieta_z_siatka', 'N2-01');
  await ask(app, 'left', 'mezczyzna_w_kratce', 'N2-02');
  await ask(app, 'right', 'stoczniowiec_w_srodku', 'N2-03');
  await app.playUntilStage('S2-3');
  await app.screenshot('s2-3-wywolanie', 4500);

  await app.playUntilStage('S2-4');
  const startedS = await secondsOfSound(app);
  await app.moveHand('left', betweenBars());
  await app.screenshot('s2-4-paczka', 14_000);
  await app.playUntilStage('S2-5');
  await app.screenshot('s2-5-plansza', 1500);
  // Po podaniu paczki brat i lektor mówią jeszcze 13 sekund.
  assert.ok((await secondsOfSound(app)) - startedS < WITHOUT_HELP_S, 'brat nie wziął paczki od gracza');
  assert.deepEqual(
    await app.heardLines(2),
    ['L2-03', 'N2-01', 'N2-02', 'N2-03', 'N2-04', 'M2-01', 'L2-04', 'L2-05', 'N2-05', 'L2-06'],
  );
  await app.checkNoProblems();
});

test('gracz przekłada paczkę do prawej ręki i podaje ją na stojąco', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&skip=S2-4', STANDING);
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S2-4');
  const startedS = await secondsOfSound(app);
  await app.page.evaluate(() => void (window.skipsDrawing = true));

  const parcel: Place = [0, 1 - HANGS_M, -0.25];
  await app.moveHand('left', [0, 1, -0.25]);
  await app.moveHand('right', parcel);
  await app.page.waitForTimeout(1500);
  await app.trigger('right', true);
  await app.trigger('right', false);
  await app.moveHand('left', [-0.3, 0.8, 0.1]);
  await app.moveHand('right', betweenBars());
  await app.playUntilStage('S2-5');
  assert.ok((await secondsOfSound(app)) - startedS < WITHOUT_HELP_S, 'brat nie wziął paczki z prawej ręki');
  await app.checkNoProblems();
});
