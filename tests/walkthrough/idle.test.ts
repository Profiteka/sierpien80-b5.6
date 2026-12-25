/** Scena 1, gdy gracz nic nie robi. Każdy etap ma sam dojść do następnego. Limity co do sekundy sprawdza test jednostkowy. */
import { test } from 'node:test';
import { getScene } from '../../src/content/scenes.ts';
import { EmulatedApp, SEATED, STAGE_MS } from './emulator.ts';

test('scena idzie dalej bez gracza', { concurrency: true }, async (t) => {
  const { etapy } = getScene(1);
  await Promise.all(
    etapy.slice(0, -1).map(({ id }, index) =>
      t.test(`${id} kończy się sam`, async (part) => {
        const app = await EmulatedApp.open(part, `?debug=1&skip=${id}`, SEATED);
        await app.waitForStartPage();
        await app.enterVr();
        await app.waitForStage(id);
        await app.waitForStage(etapy[index + 1].id, STAGE_MS);
        await app.checkNoProblems();
      }),
    ),
  );
});
