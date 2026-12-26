/**
 * Przejście aplikacji w emulatorze gogli: ekran startowy, głos lektora, menu gogli, wyśrodkowanie
 * widoku, wyjście i ponowne wejście.
 * Uruchomienie wszystkich przejść: `npm run build`, potem `npm run test:walkthrough`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EmulatedApp, type EmulatedWindow, TURNED_AWAY, WAIT_MS } from './emulator.ts';

declare const window: EmulatedWindow;

test('przejście przez aplikację', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&scene=2', TURNED_AWAY);
  const { page } = app;

  assert.equal(await page.title(), 'Sierpień 80 – demo');
  await page.getByRole('heading', { name: 'Sierpień 80 – demo' }).waitFor();
  await page.getByText('Wersja B', { exact: true }).waitFor();
  assert.equal(await page.getByRole('radio').count(), 2);
  assert.equal(await page.getByRole('radio', { name: 'Scena 2' }).isChecked(), true);
  await app.waitForStartPage();
  await app.screenshot('ekran-startowy');

  await app.enterVr();
  await app.waitForStage('S2-1');
  await app.waitForLine(2, 'L2-01');
  await app.screenshot('s2-1-w-tlumie', 1500);

  // Menu gogli wstrzymuje głos, powrót do aplikacji go wznawia.
  await page.evaluate(() => window.headset.updateVisibilityState('visible-blurred'));
  await page.waitForFunction(() => window.voice.state === 'suspended', undefined, { timeout: WAIT_MS });
  await page.evaluate(() => window.headset.updateVisibilityState('visible'));
  await page.waitForFunction(() => window.voice.state === 'running', undefined, { timeout: WAIT_MS });

  // Wyśrodkowanie widoku zmienia układ odniesienia. Brama ma dalej być przed graczem.
  await page.evaluate(() => {
    window.headset.recenter();
    window.bodyYawDeg = 0;
  });
  await page.waitForTimeout(1500);
  await app.screenshot('s2-1-po-wysrodkowaniu');

  // Wyjście przyciskiem w scenie, a za drugim razem z menu gogli.
  await app.pressAlong(-86, 2, () => !('vr' in document.documentElement.dataset));
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S2-1');
  await page.evaluate(() => window.headset.activeSession!.end());
  await app.waitForStartPage();
  await app.checkNoProblems();
});
