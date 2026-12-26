import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { TestContext } from 'node:test';
import type { XRDevice } from 'iwer';
import { chromium, type Page } from 'playwright-core';
import { preview } from 'vite';
import { getScene, type SceneNumber } from '../../src/content/scenes.ts';

export interface EmulatedWindow extends Window {
  headset: XRDevice;
  /** Kierunek, w którym zwrócony jest gracz, w stopniach. Względem niego celują kontrolery. */
  bodyYawDeg: number;
  /** Odtworzone nagrania w kolejności: ile trwają i w której sekundzie się zaczęły. */
  played: { lengthS: number; atS: number }[];
  /** Kontekst, w którym gra dźwięk. */
  voice: BaseAudioContext;
  /** Scena działa, ale nic nie jest rysowane. */
  skipsDrawing: boolean;
}
declare const window: EmulatedWindow;
declare const IWER: typeof import('iwer');

export type Hand = 'left' | 'right';
export type Place = readonly [x: number, y: number, z: number];

/** Gdzie w pokoju jest gracz, gdy zakłada gogle, i w którą stronę jest zwrócony. */
export interface Pose {
  xM: number;
  zM: number;
  yawDeg: number;
  eyesM: number;
  handsM: number;
}

/** Tyle czekamy na wszystko, co na goglach dzieje się od razu. Serwer bez karty graficznej potrzebuje dużo czasu. */
const WAIT_MS = 60_000;
/** Najdłuższy etap sceny trwa 75 s, ale na wolnym serwerze czas sceny płynie wolniej. */
const STAGE_MS = 180_000;
const LINE_MS = 40_000;

/** Folder na zrzuty ekranu. Bez niego obraz jest mały, żeby przeglądarki działające naraz nie zwalniały. */
const SCREENSHOTS = process.env.SCREENSHOTS;
const VIEWPORT = SCREENSHOTS ? { width: 1000, height: 560 } : { width: 320, height: 180 };

/** Gracz siedzi przodem do sceny w środku pokoju, więc miejsca w scenie i w pokoju są te same. */
export const SEATED: Pose = { xM: 0, zM: 0, yawDeg: 0, eyesM: 1.2, handsM: 0.75 };
/** To samo na stojąco. */
export const STANDING: Pose = { ...SEATED, eyesM: 1.65, handsM: 1.05 };
/** Gracz zakłada gogle z boku pokoju i jest odwrócony. Scena i tak ma się ustawić przed nim. */
export const TURNED_AWAY: Pose = { xM: 1.2, zM: 0.8, yawDeg: 100, eyesM: 1.65, handsM: 1.25 };

/** Zbudowana aplikacja w przeglądarce z emulatorem gogli. Każdy test ma własną. */
export class EmulatedApp {
  readonly page: Page;
  private readonly problems: string[] = [];

  /** Otwiera aplikację, a po teście ją zamyka. */
  static async open(test: TestContext, query: string, pose: Pose): Promise<EmulatedApp> {
    const server = await preview({ preview: { port: 0 }, logLevel: 'error' });
    test.after(() => server.close());
    const browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      channel: process.env.CHROMIUM_PATH ? undefined : 'chrome',
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    });
    test.after(() => browser.close());
    // Lokalny serwer podglądu używa własnego, niepodpisanego certyfikatu.
    const page = await browser.newPage({ viewport: VIEWPORT, ignoreHTTPSErrors: true });
    page.setDefaultTimeout(WAIT_MS);
    const address = server.resolvedUrls!.local[0];
    const app = new EmulatedApp(page, address);
    await page.addInitScript({ path: 'node_modules/iwer/build/iwer.min.js' });
    await page.addInitScript(putOnHeadset, pose);
    await page.goto(address + query);
    return app;
  }

  private constructor(page: Page, address: string) {
    this.page = page;
    page.on('pageerror', (error) => this.problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') {
        this.problems.push(message.text());
      }
    });
    page.on('request', (request) => {
      const url = request.url();
      if (/^https?:/.test(url) && !url.startsWith(address)) {
        this.problems.push(`Zapytanie poza aplikację: ${url}`);
      }
    });
  }

  async enterVr(): Promise<void> {
    await this.withoutDrawing(async () => {
      await this.page.getByRole('button', { name: 'Wejdź do VR' }).click();
      await this.page.locator('html[data-vr]').waitFor({ state: 'attached' });
    });
  }

  /** Czeka na etap, którego nazwę podaje nakładka diagnostyczna. */
  async waitForStage(stage: string, timeoutMs = WAIT_MS): Promise<void> {
    await this.page.waitForFunction((name) => document.body.innerText.includes(`Etap: ${name}`), stage, { timeout: timeoutMs });
  }

  /**
   * W tym czasie scena działa, ale nic nie jest rysowane. Bez karty graficznej rysowanie tłumu trwa tak długo,
   * że czas sceny płynąłby kilka razy wolniej niż prawdziwy.
   */
  async withoutDrawing(action: () => Promise<void>): Promise<void> {
    const wasSkipping = await this.setSkipping(true);
    await action();
    await this.setSkipping(wasSkipping);
    await this.waitForFrames();
  }

  /** Gra scenę aż do podanego etapu. */
  async playUntilStage(stage: string): Promise<void> {
    await this.withoutDrawing(() => this.waitForStage(stage, STAGE_MS));
  }

  async waitForStartPage(): Promise<void> {
    await this.page.locator('html:not([data-vr])').waitFor({ state: 'attached' });
    await this.page.getByRole('button', { name: 'Wejdź do VR' }).waitFor();
  }

  /** Obraca głowę albo kontroler w podanym kierunku. */
  async turn(device: 'head' | Hand, yawDeg: number, pitchDeg: number): Promise<void> {
    await this.page.evaluate(
      ([device, yawDeg, pitchDeg]) => {
        const yaw = ((window.bodyYawDeg + yawDeg) * Math.PI) / 360;
        const pitch = (pitchDeg * Math.PI) / 360;
        const { quaternion } = device === 'head' ? window.headset : window.headset.controllers[device]!;
        quaternion.set(
          Math.cos(yaw) * Math.sin(pitch),
          Math.sin(yaw) * Math.cos(pitch),
          -Math.sin(yaw) * Math.sin(pitch),
          Math.cos(yaw) * Math.cos(pitch),
        );
      },
      [device, yawDeg, pitchDeg] as const,
    );
    await this.waitForFrames();
  }

  /** Przenosi kontroler w podane miejsce pokoju. */
  async moveHand(hand: Hand, place: Place): Promise<void> {
    await this.page.evaluate(
      ([hand, place]) => void window.headset.controllers[hand]!.position.set(...place),
      [hand, place] as const,
    );
    await this.waitForFrames();
  }

  /** Przenosi kontroler w podane miejsce pokoju i celuje nim w podany punkt. Tylko dla gracza zwróconego przodem. */
  async aim(hand: Hand, from: Place, target: Place): Promise<void> {
    const [dx, dy, dz] = target.map((value, axis) => value - from[axis]);
    await this.moveHand(hand, from);
    await this.turn(hand, degrees(Math.atan2(-dx, -dz)), degrees(Math.atan2(dy, Math.hypot(dx, dz))));
  }

  /** Naciska albo puszcza spust. */
  async trigger(hand: Hand, isPressed: boolean): Promise<void> {
    await this.page.evaluate(
      ([hand, isPressed]) => window.headset.controllers[hand]!.updateButtonValue('trigger', isPressed ? 1 : 0),
      [hand, isPressed] as const,
    );
    await this.waitForFrames();
  }

  /** Naciska i puszcza spust. */
  async click(hand: Hand): Promise<void> {
    await this.trigger(hand, true);
    await this.trigger(hand, false);
  }

  /**
   * Prowadzi promień prawego kontrolera z góry na dół w podanym kierunku i co krok naciska spust,
   * aż stanie się to, na co czekamy. Dzięki temu test nie zna dokładnych położeń przycisków.
   */
  async pressAlong(yawDeg: number, fromPitchDeg: number, isDone: () => boolean): Promise<void> {
    await this.withoutDrawing(async () => {
      for (let pitchDeg = fromPitchDeg; pitchDeg > fromPitchDeg - 30; pitchDeg -= 2) {
        await this.turn('right', yawDeg, pitchDeg);
        await this.click('right');
        if (await this.page.evaluate(isDone)) {
          return;
        }
      }
      await this.page.waitForFunction(isDone);
    });
  }

  /** Kwestie danej sceny, które już zagrały, w kolejności z dokumentacji. */
  async heardLines(scene: SceneNumber): Promise<string[]> {
    return [...(await this.lineStarts(scene)).keys()];
  }

  /** Ile sekund minęło od początku jednej kwestii do początku drugiej. */
  async secondsBetween(scene: SceneNumber, first: string, second: string): Promise<number> {
    const starts = await this.lineStarts(scene);
    return starts.get(second)! - starts.get(first)!;
  }

  /** Początki kwestii, które już zagrały. Kwestie poznajemy po długości, bo w dźwięku są też odgłosy. */
  private async lineStarts(scene: SceneNumber): Promise<Map<string, number>> {
    const played = await this.page.evaluate(() => window.played);
    return new Map(
      getScene(scene).kwestie.flatMap(({ id, czas_s }) => {
        const sound = played.find(({ lengthS }) => Math.abs(lengthS - czas_s) < 0.1);
        return sound ? [[id, sound.atS] as const] : [];
      }),
    );
  }

  /** Czeka, aż zacznie się podana kwestia, a w tym czasie co chwilę robi to, co podano. */
  async waitForLine(scene: SceneNumber, line: string, meanwhile = async () => {}): Promise<void> {
    const giveUp = Date.now() + LINE_MS;
    while (!(await this.heardLines(scene)).includes(line)) {
      assert.ok(Date.now() < giveUp, `Nie słychać ${line}`);
      await meanwhile();
      await this.page.waitForTimeout(200);
    }
  }

  /** Po podanym czasie zapisuje obraz do folderu ze zmiennej SCREENSHOTS. Bez niej nic nie robi. */
  async screenshot(name: string, afterMs = 0): Promise<void> {
    if (SCREENSHOTS) {
      await this.page.waitForTimeout(afterMs);
      mkdirSync(SCREENSHOTS, { recursive: true });
      await this.page.screenshot({ path: join(SCREENSHOTS, `${name}.png`) });
    }
  }

  async checkNoProblems(): Promise<void> {
    assert.match(await this.page.locator('.diagnostics pre').innerText(), /Błędy: brak/);
    assert.deepEqual(this.problems, []);
  }

  /** Włącza albo wyłącza pomijanie rysowania i zwraca poprzedni stan. */
  private setSkipping(skips: boolean): Promise<boolean> {
    return this.page.evaluate((skips) => {
      const before = window.skipsDrawing;
      window.skipsDrawing = skips;
      return before;
    }, skips);
  }

  /** Czeka, aż aplikacja zobaczy zmianę i na nią odpowie. Po wyjściu z VR nie ma na co czekać. */
  private async waitForFrames(): Promise<void> {
    await this.page.evaluate(
      (longestMs) =>
        new Promise<void>((resolve) => {
          const session = window.headset.activeSession;
          if (!session) {
            resolve();
            return;
          }
          session.addEventListener('end', () => resolve());
          session.requestAnimationFrame(() => session.requestAnimationFrame(() => resolve()));
          setTimeout(resolve, longestMs);
        }),
      WAIT_MS,
    );
  }
}

function degrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/** Działa na stronie, zanim ruszy aplikacja: podstawia emulator gogli, liczy nagrania i pozwala wyłączyć rysowanie. */
function putOnHeadset(pose: Pose): void {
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
  placeInFront(headset.controllers.left!, -0.22, pose.handsM, 0.35);
  placeInFront(headset.controllers.right!, 0, pose.handsM, 0.1);
  headset.quaternion.set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2));
  window.headset = headset;
  window.bodyYawDeg = pose.yawDeg;

  window.played = [];
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...when) {
    window.played.push({ lengthS: this.buffer!.duration, atS: this.context.currentTime });
    window.voice = this.context;
    start.apply(this, when);
  };

  window.skipsDrawing = false;
  const graphics = WebGL2RenderingContext.prototype as unknown as Record<string, (...values: number[]) => void>;
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const draw = graphics[name];
    graphics[name] = function (...values) {
      if (!window.skipsDrawing) {
        draw.apply(this, values);
      }
    };
  }
}
