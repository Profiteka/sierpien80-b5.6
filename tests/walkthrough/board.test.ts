/** Plansze końcowe obu scen w emulatorze gogli: wszystkie przyciski i wyjście z VR. */
import { test } from 'node:test';
import { EmulatedApp, SEATED, TURNED_AWAY } from './emulator.ts';

test('po pochodzie jest plansza, a „Dalej” prowadzi do sceny 2', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&skip=S1-4', SEATED);
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S1-4');
  await app.playUntilStage('S1-5');
  await app.screenshot('s1-5-plansza', 1500);
  await app.pressAlong(6, 30, () => document.body.innerText.includes('Etap: S2-1'));
  await app.checkNoProblems();
});

test('w scenie 1 „Jeszcze raz” zaczyna od początku, a przycisk na ścianie kabiny kończy VR', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&skip=S1-5', TURNED_AWAY);
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S1-5');
  await app.pressAlong(-6, 16, () => document.body.innerText.includes('Etap: S1-1'));
  await app.pressAlong(-95, 10, () => !('vr' in document.documentElement.dataset));
  await app.waitForStartPage();
  await app.checkNoProblems();
});

test('w scenie 2 „Zakończ” kończy VR, a następne wejście zaczyna ją od początku', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&skip=S2-5', TURNED_AWAY);
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S2-5');
  await app.pressAlong(6, 16, () => !('vr' in document.documentElement.dataset));
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S2-1');
  await app.checkNoProblems();
});

test('w scenie 2 „Jeszcze raz” zaczyna od początku', async (t) => {
  const app = await EmulatedApp.open(t, '?debug=1&skip=S2-5', SEATED);
  await app.waitForStartPage();
  await app.enterVr();
  await app.waitForStage('S2-5');
  await app.pressAlong(-6, 30, () => document.body.innerText.includes('Etap: S2-1'));
  await app.checkNoProblems();
});
