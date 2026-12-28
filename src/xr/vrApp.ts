import { ReferenceSpaceType, SessionMode, VisibilityState, World } from '@iwsdk/core';
import { AudioOutput } from '../audio/audioOutput.ts';
import { Recordings } from '../audio/recordings.ts';
import { SpeechPlayer } from '../audio/speechPlayer.ts';
import { FOVEATION, FRAME_RATES_HZ, IS_TEST_VERSION, VIEW_RANGE_M } from '../config.ts';
import { getScene, SCENE_NUMBERS, type SceneNumber } from '../content/scenes.ts';
import { DebugPanel } from '../debug/debugPanel.ts';
import type { ErrorLog } from '../debug/errorLog.ts';
import { Monitor } from '../debug/monitor.ts';
import { CraneScene } from '../scenes/crane/craneScene.ts';
import { SceneDirector } from '../scenes/director.ts';
import { GateScene } from '../scenes/gate/gateScene.ts';
import type { SceneActions, VrScene } from '../scenes/scene.ts';
import { loadFonts } from '../ui/fonts.ts';
import { useNeutralControllers } from './controllers.ts';
import { applyFrameRate } from './frameRate.ts';
import { FrameRateGuard } from './frameRateGuard.ts';
import { ScreenFade } from './screenFade.ts';

export interface VrAppOptions {
  errors: ErrorLog;
  /** Pokazuje w VR nakładkę diagnostyczną. */
  debug: boolean;
  /** Etap, od którego zaczyna się pierwsza scena. */
  startStage: string | null;
  /** Postęp wczytywania: od 0 do 1. */
  onProgress(share: number): void;
  onEntered(): void;
  onExited(): void;
  /** Przeglądarka odmówiła wejścia do VR albo gracz się nie zgodził. */
  onRefused(): void;
}

const REQUEST_POLL_MS = 100;

/** Sesja VR od wejścia do wyjścia: dźwięk, odświeżanie, pomiary i wymiana scen. */
export class VrApp {
  readonly monitor: Monitor;

  private readonly world: World;
  private readonly recordings: Recordings;
  private readonly options: VrAppOptions;
  private readonly fade: ScreenFade;
  private readonly director: SceneDirector;
  private readonly debugPanel: DebugPanel | null;
  private readonly frameRateGuard = new FrameRateGuard();
  /** Dźwięk powstaje przy pierwszym wejściu do VR, bo wcześniej przeglądarka nie pozwala grać. */
  private audio: AudioOutput | null = null;
  private speech: SpeechPlayer | null = null;
  private chosenScene: SceneNumber = 1;
  private startStage: string | null;
  private inVr = false;

  static async load(container: HTMLElement, options: VrAppOptions): Promise<VrApp> {
    const world = await World.create(container, {
      xr: {
        sessionMode: SessionMode.ImmersiveVR,
        referenceSpace: ReferenceSpaceType.LocalFloor,
        offer: 'none',
      },
      render: { near: VIEW_RANGE_M.near, far: VIEW_RANGE_M.far },
      input: { canvasPointerEvents: false },
      features: { spatialUI: false },
    });
    // Poza VR nie ma czego rysować: gracz widzi zwykłą stronę.
    world.renderMode = 'on-demand';

    const recordings = new Recordings();
    const scenes = SCENE_NUMBERS.map(getScene);
    await reportProgress(
      [
        useNeutralControllers(world),
        loadFonts(),
        ...scenes.map(({ kwestie: [firstLine] }) => recordings.load(firstLine.plik)),
      ],
      options.onProgress,
    );
    // Pozostałe nagrania wczytują się w tle, gdy gracz jest jeszcze na ekranie startowym.
    for (const { kwestie, dzwieki } of scenes) {
      const background = Object.values(dzwieki?.nagrania ?? {});
      [...kwestie, ...background].forEach(({ plik }) => void recordings.load(plik));
    }
    return new VrApp(world, recordings, options);
  }

  private constructor(world: World, recordings: Recordings, options: VrAppOptions) {
    this.world = world;
    this.recordings = recordings;
    this.options = options;
    this.startStage = options.startStage;
    this.fade = new ScreenFade(world.camera);
    this.monitor = new Monitor(world.renderer, options.errors);
    this.debugPanel = options.debug ? new DebugPanel(world.scene, this.monitor) : null;
    this.director = new SceneDirector(world, this.fade, (number, actions) => {
      this.monitor.reset();
      const scene = this.createScene(number, actions);
      this.debugPanel?.follow(scene);
      return scene;
    });
    world.visibilityState.subscribe((state) => this.onVisibilityChange(state));
    world.onXRFrame((_frame, deltaS) => this.onFrame(deltaS));
    world.scene.onAfterRender = () => this.monitor.finish(performance.now());
  }

  /** Wywołuj w obsłudze kliknięcia: tego wymagają i wejście do VR, i dźwięk. */
  async enter(scene: SceneNumber): Promise<void> {
    this.chosenScene = scene;
    this.fade.cover();
    this.audio ??= new AudioOutput();
    this.speech ??= new SpeechPlayer(this.audio, this.recordings);
    this.audio.setPaused(false);
    this.world.launchXR();
    // Biblioteka nie zgłasza odmowy, więc sprawdzamy, czym skończyła się prośba o sesję.
    while (this.world.sessionRequestPending) {
      await new Promise((resolve) => setTimeout(resolve, REQUEST_POLL_MS));
    }
    if (!this.inVr) {
      this.options.onRefused();
    }
  }

  private createScene(number: SceneNumber, actions: SceneActions): VrScene {
    // Skok z adresu dotyczy tylko pierwszego uruchomienia. „Jeszcze raz” zaczyna od początku.
    const startStage = this.startStage;
    this.startStage = null;
    const context = {
      world: this.world,
      audio: this.audio!,
      recordings: this.recordings,
      speech: this.speech!,
      actions,
      startStage,
      measurements: () => (IS_TEST_VERSION ? this.monitor.summary() : []),
    };
    return number === 1 ? new CraneScene(context) : new GateScene(context);
  }

  private onVisibilityChange(state: VisibilityState): void {
    const inVr = state !== VisibilityState.NonImmersive;
    if (inVr !== this.inVr) {
      this.inVr = inVr;
      if (inVr) {
        this.begin();
      } else {
        this.end();
      }
    }
    this.audio?.setPaused(state !== VisibilityState.Visible);
  }

  private begin(): void {
    this.monitor.reset();
    this.world.renderMode = 'continuous';
    this.world.renderer.xr.setFoveation(FOVEATION);
    void this.setFrameRate(FRAME_RATES_HZ);
    this.director.enter(this.chosenScene);
    this.options.onEntered();
  }

  private end(): void {
    this.world.renderMode = 'on-demand';
    this.director.close();
    this.options.onExited();
  }

  /** Gdy gogle nie nadążają, przechodzi na niższą częstotliwość. Równy obraz jest ważniejszy niż szybki. */
  private guardFrameRate(deltaS: number): void {
    const currentHz = this.monitor.frameRateHz;
    if (currentHz !== null && this.frameRateGuard.add(deltaS, currentHz)) {
      void this.setFrameRate(FRAME_RATES_HZ.filter((rate) => rate < currentHz));
    }
  }

  private async setFrameRate(preferred: readonly number[]): Promise<void> {
    this.monitor.frameRateHz = await applyFrameRate(this.world.session!, preferred);
  }

  private onFrame(deltaS: number): void {
    const startedAt = performance.now();
    // Otwarte menu gogli wstrzymuje scenę razem z dźwiękiem.
    if (this.world.visibilityState.peek() !== VisibilityState.Visible) {
      this.monitor.skip();
      return;
    }
    this.director.update(deltaS);
    this.audio?.update(this.world.player.head, this.speech!.isSpeaking);
    const stage = this.director.runningStage;
    if (stage === null) {
      this.monitor.skip();
    } else {
      this.monitor.sample(startedAt, stage);
      this.guardFrameRate(deltaS);
    }
    this.debugPanel?.update(deltaS);
  }
}

async function reportProgress(tasks: Promise<void>[], onProgress: (share: number) => void): Promise<void> {
  let done = 0;
  await Promise.all(tasks.map((task) => task.then(() => onProgress(++done / tasks.length))));
}
