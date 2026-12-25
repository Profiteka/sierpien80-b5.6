/** Plansza końcowa sceny 1 w emulatorze gogli: oba przyciski i wyjście z VR. */
import { test } from 'node:test';
import { EmulatedApp, SEATED, STAGE_MS, TURNED_AWAY } from './emulator.ts';

test('po pochodzie jest plansza, a „Dalej” prowadzi do sceny 2', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&skip=S1-4', SEATED);
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S1-4');
  await app.waitForStage('S1-5', STAGE_MS);
  await app.page.waitForTimeout(1500);
  await app.screenshot('s1-5-plansza');
  await app.pressAlong(6, 30, () => document.body.innerText.includes('Etap: TEST-2'));
  await app.checkNoProblems();
});

test('„Jeszcze raz” zaczyna scenę od początku, a przycisk na ścianie kabiny kończy VR', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&skip=S1-5', TURNED_AWAY);
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S1-5');
  await app.pressAlong(-6, 16, () => document.body.innerText.includes('Etap: S1-1'));
  await app.pressAlong(-95, 10, () => !('vr' in document.documentElement.dataset));
  await app.waitForStartPage();
  await app.checkNoProblems();
});
