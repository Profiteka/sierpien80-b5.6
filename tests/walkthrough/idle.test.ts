/** Obie sceny, gdy gracz nic nie robi. Każdy etap ma sam dojść do następnego. Limity co do sekundy sprawdzają testy jednostkowe. */
import { test } from 'node:test';
import { getScene, SCENE_NUMBERS } from '../../src/content/scenes.ts';
import { EmulatedApp, SEATED } from './emulator.ts';

test('obie sceny idą dalej bez gracza', { concurrency: true }, async (t) => {
  const steps = SCENE_NUMBERS.flatMap((scene) => getScene(scene).etapy.slice(1).map(({ id }, index) => [getScene(scene).etapy[index].id, id]));
  await Promise.all(
    steps.map(([stage, next]) =>
      t.test(`${stage} kończy się sam`, async (part) => {
        const app = await EmulatedApp.open(part, `?debug=1&skip=${stage}`, SEATED);
        await app.waitForStartPage();
        await app.withoutDrawing(async () => {
          await app.enterVr();
          await app.waitForStage(stage);
          await app.playUntilStage(next);
        });
        await app.checkNoProblems();
      }),
    ),
  );
});
