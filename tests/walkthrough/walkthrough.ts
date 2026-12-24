/**
 * Przejście zbudowanej aplikacji w emulatorze gogli: ekran startowy, wejście do VR, głos lektora,
 * menu gogli, wyśrodkowanie widoku, zmiana sceny, wyjście i ponowne wejście. Zrzuty ekranu trafiają
 * do katalogu podanego w zmiennej SCREENSHOTS.
 * Uruchomienie: `npm run build`, potem `npm run test:walkthrough`.
 */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { XRDevice } from 'iwer';
import { chromium, type Page } from 'playwright-core';
import { preview } from 'vite';

interface EmulatedWindow extends Window {
  headset: XRDevice;
  /** Kierunek, w którym stoi gracz, w stopniach. Względem niego celują kontrolery. */
  bodyYawDeg: number;
  startedRecordings: number;
  /** Kontekst dźwięku, w którym mówi lektor. */
  voice: BaseAudioContext;
}
declare const window: EmulatedWindow;
declare const IWER: typeof import('iwer');

/** Gracz zakłada gogle z boku pokoju i jest odwrócony. Scena i tak ma się ustawić przed nim. */
const START_POSE = { xM: 1.2, eyesM: 1.65, handM: 1.25, zM: 0.8, yawDeg: 100 };
const WAIT_MS = 10_000;

const screenshots = process.env.SCREENSHOTS;
const problems: string[] = [];

const server = await preview({ preview: { port: 0 }, logLevel: 'error' });
const address = server.resolvedUrls!.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  channel: process.env.CHROMIUM_PATH ? undefined : 'chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

try {
  const page = await openPage('?debug=1&scene=2');
  await checkStartPage(page);

  await enterVr(page);
  await waitForStage(page, 'TEST-2');
  await screenshot(page, 'scena-testowa-2');

  await pressAlong(page, -41, () => window.startedRecordings === 1);
  await page.waitForTimeout(1500);
  await screenshot(page, 'napisy');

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
  await screenshot(page, 'po-wysrodkowaniu');

  await pressAlong(page, -10, () => document.body.innerText.includes('TEST-1'));
  await screenshot(page, 'scena-testowa-1');

  await pressAlong(page, 10, () => !('vr' in document.documentElement.dataset));
  assert.equal(await page.getByRole('button', { name: 'Wejdź do VR' }).isEnabled(), true);

  // Drugie wejście i wyjście z menu gogli.
  await enterVr(page);
  await waitForStage(page, 'TEST-2');
  await page.evaluate(() => window.headset.activeSession!.end());
  await page.getByRole('button', { name: 'Wejdź do VR' }).waitFor({ timeout: WAIT_MS });

  assert.match(await page.locator('.diagnostics pre').innerText(), /Błędy: brak/);
  assert.deepEqual(problems, []);
  console.log('Przejście zakończone bez błędów.');
} finally {
  await browser.close();
  await server.close();
}

async function openPage(query: string): Promise<Page> {
  // Lokalny serwer podglądu używa własnego, niepodpisanego certyfikatu.
  const page = await browser.newPage({ viewport: { width: 1280, height: 670 }, ignoreHTTPSErrors: true });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      problems.push(message.text());
    }
  });
  page.on('request', (request) => {
    const url = request.url();
    if (/^https?:/.test(url) && !url.startsWith(address)) {
      problems.push(`Zapytanie poza aplikację: ${url}`);
    }
  });
  await page.addInitScript({ path: 'node_modules/iwer/build/iwer.min.js' });
  await page.addInitScript((pose) => {
    const headset = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: false, frameClearEnabled: false });
    headset.installRuntime({ forceInstall: true });
    headset.fovy = (55 * Math.PI) / 180;
    const yaw = (pose.yawDeg * Math.PI) / 180;
    const placeInFront = (object: { position: XRDevice['position'] }, rightM: number, heightM: number, forwardM: number) =>
      object.position.set(
        pose.xM + rightM * Math.cos(yaw) - forwardM * Math.sin(yaw),
        heightM,
        pose.zM - rightM * Math.sin(yaw) - forwardM * Math.cos(yaw),
      );
    placeInFront(headset, 0, pose.eyesM, 0);
    placeInFront(headset.controllers.left!, -0.22, pose.handM, 0.35);
    placeInFront(headset.controllers.right!, 0, pose.handM, 0.1);
    headset.quaternion.set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2));
    window.headset = headset;
    window.bodyYawDeg = pose.yawDeg;

    window.startedRecordings = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...when) {
      window.startedRecordings++;
      window.voice = this.context;
      start.apply(this, when);
    };
  }, START_POSE);
  await page.goto(address + query);
  return page;
}

async function checkStartPage(page: Page): Promise<void> {
  assert.equal(await page.title(), 'Sierpień 80 – demo');
  await page.getByRole('heading', { name: 'Sierpień 80 – demo' }).waitFor();
  await page.getByText('Wersja B', { exact: true }).waitFor();
  assert.equal(await page.getByRole('radio').count(), 2);
  assert.equal(await page.getByRole('radio', { name: 'Scena 2' }).isChecked(), true);
  await page.getByRole('button', { name: 'Wejdź do VR' }).waitFor({ timeout: WAIT_MS });
  await screenshot(page, 'ekran-startowy');
}

async function enterVr(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Wejdź do VR' }).click();
  await page.locator('html[data-vr]').waitFor({ state: 'attached', timeout: WAIT_MS });
}

async function waitForStage(page: Page, stage: string): Promise<void> {
  await page.waitForFunction((name) => document.body.innerText.includes(`Etap: ${name}`), stage, {
    timeout: WAIT_MS,
  });
}

/**
 * Prowadzi promień prawego kontrolera z góry na dół w podanym kierunku i co krok naciska spust,
 * aż stanie się to, na co czekamy. Dzięki temu test nie zna dokładnych położeń przycisków.
 */
async function pressAlong(page: Page, yawDeg: number, isDone: () => boolean): Promise<void> {
  for (let pitchDeg = 6; pitchDeg > -35; pitchDeg -= 2) {
    await page.evaluate(
      async ([yawDeg, pitchDeg]) => {
        const yaw = ((window.bodyYawDeg + yawDeg) * Math.PI) / 360;
        const pitch = (pitchDeg * Math.PI) / 360;
        const hand = window.headset.controllers.right!;
        const frames = (count: number) =>
          new Promise<void>((resolve) => {
            const tick = () => (count-- > 0 ? window.headset.activeSession?.requestAnimationFrame(tick) : resolve());
            tick();
            setTimeout(resolve, 1000);
          });
        hand.quaternion.set(
          Math.cos(yaw) * Math.sin(pitch),
          Math.sin(yaw) * Math.cos(pitch),
          -Math.sin(yaw) * Math.sin(pitch),
          Math.cos(yaw) * Math.cos(pitch),
        );
        await frames(2);
        hand.updateButtonValue('trigger', 1);
        await frames(2);
        hand.updateButtonValue('trigger', 0);
        await frames(2);
      },
      [yawDeg, pitchDeg],
    );
    if (await page.evaluate(isDone)) {
      return;
    }
  }
  await page.waitForFunction(isDone, undefined, { timeout: 5000 });
}

async function screenshot(page: Page, name: string): Promise<void> {
  if (screenshots) {
    mkdirSync(screenshots, { recursive: true });
    await page.screenshot({ path: join(screenshots, `${name}.png`) });
  }
}
