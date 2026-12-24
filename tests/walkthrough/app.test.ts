/**
 * Przejście aplikacji w emulatorze gogli: ekran startowy, głos lektora, menu gogli, wyśrodkowanie
 * widoku, zmiana sceny, wyjście i ponowne wejście.
 * Uruchomienie wszystkich przejść: `npm run build`, potem `npm run test:walkthrough`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EmulatedApp, type EmulatedWindow, WAIT_MS } from './emulator.ts';

declare const window: EmulatedWindow;

/** Gracz zakłada gogle z boku pokoju i jest odwrócony. Scena i tak ma się ustawić przed nim. */
const TURNED_AWAY = { xM: 1.2, zM: 0.8, yawDeg: 100, eyesM: 1.65, handsM: 1.25 };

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
  await app.waitForStage('TEST-2');
  await app.screenshot('scena-testowa');

  await app.pressAlong(-41, 2, () => window.startedRecordings === 1);
  await page.waitForTimeout(1500);
  await app.screenshot('napisy');

  // Menu gogli wstrzymuje głos, powrót do aplikacji go wznawia.
  await page.evaluate(() => window.headset.updateVisibilityState('visible-blurred'));
  await page.waitForFunction(() => window.voice.state === 'suspended', undefined, { timeout: WAIT_MS });
  await page.evaluate(() => window.headset.updateVisibilityState('visible'));
  await page.waitForFunction(() => window.voice.state === 'running', undefined, { timeout: WAIT_MS });

  // Wyśrodkowanie widoku zmienia układ odniesienia. Tablica ma dalej być przed graczem.
  await page.evaluate(() => {
    window.headset.recenter();
    window.bodyYawDeg = 0;
  });
  await page.waitForTimeout(1500);
  await app.screenshot('po-wysrodkowaniu');

  await app.pressAlong(-10, 2, () => document.body.innerText.includes('Etap: S1-1'));
  // Wyjście z menu gogli.
  await page.evaluate(() => window.headset.activeSession!.end());
  await app.waitForStartPage();

  // Drugie wejście i wyjście przyciskiem w scenie.
  await app.enterVr();
  await app.waitForStage('TEST-2');
  await app.pressAlong(10, 2, () => !('vr' in document.documentElement.dataset));
  await app.waitForStartPage();
  await app.checkNoProblems();
});

test('„Jeszcze raz” zaczyna scenę 1 od początku', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&skip=S1-4', TURNED_AWAY);
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S1-4');
  await app.pressAlong(10, 2, () => document.body.innerText.includes('Etap: S1-1'));
  await app.checkNoProblems();
});
