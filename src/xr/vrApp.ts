import { ReferenceSpaceType, SessionMode, VisibilityState, World } from '@iwsdk/core';
import { SpeechPlayer } from '../audio/speechPlayer.ts';
import { FOVEATION, FRAME_RATES_HZ, VIEW_RANGE_M } from '../config.ts';
import { getScene, SCENE_NUMBERS, type SceneNumber } from '../content/scenes.ts';
import { DebugPanel } from '../debug/debugPanel.ts';
import type { ErrorLog } from '../debug/errorLog.ts';
import { Monitor } from '../debug/monitor.ts';
import { SceneDirector } from '../scenes/director.ts';
import { TestScene } from '../scenes/testScene.ts';
import { loadFonts } from '../ui/fonts.ts';
import { useNeutralControllers } from './controllers.ts';
import { applyFrameRate } from './frameRate.ts';
import { ScreenFade } from './screenFade.ts';

export interface VrAppOptions {
  errors: ErrorLog;
  /** Pokazuje w VR nakładkę diagnostyczną. */
  debug: boolean;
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
  private readonly speech: SpeechPlayer;
  private readonly options: VrAppOptions;
  private readonly fade: ScreenFade;
  private readonly director: SceneDirector;
  private readonly debugPanel: DebugPanel | null;
  private chosenScene: SceneNumber = 1;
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

    const speech = new SpeechPlayer();
    await reportProgress(
      [
        useNeutralControllers(world),
        loadFonts(),
        ...SCENE_NUMBERS.map((number) => speech.preload(getScene(number).kwestie[0])),
      ],
      options.onProgress,
    );
    return new VrApp(world, speech, options);
  }

  private constructor(world: World, speech: SpeechPlayer, options: VrAppOptions) {
    this.world = world;
    this.speech = speech;
    this.options = options;
    this.fade = new ScreenFade(world.camera);
    this.monitor = new Monitor(world.renderer, options.errors);
    this.debugPanel = options.debug ? new DebugPanel(world.player.raySpaces.left, this.monitor) : null;
    this.director = new SceneDirector(world, this.fade, (scene, actions) => {
      this.monitor.reset();
      return new TestScene(world, speech, scene, actions);
    });
    world.visibilityState.subscribe((state) => this.onVisibilityChange(state));
    world.onXRFrame((_frame, deltaS) => this.onFrame(deltaS));
  }

  /** Wywołuj w obsłudze kliknięcia: tego wymagają i wejście do VR, i dźwięk. */
  async enter(scene: SceneNumber): Promise<void> {
    this.chosenScene = scene;
    this.fade.cover();
    this.speech.unlock();
    this.world.launchXR();
    // Biblioteka nie zgłasza odmowy, więc sprawdzamy, czym skończyła się prośba o sesję.
    while (this.world.sessionRequestPending) {
      await new Promise((resolve) => setTimeout(resolve, REQUEST_POLL_MS));
    }
    if (!this.inVr) {
      this.options.onRefused();
    }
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
    this.speech.setPaused(state !== VisibilityState.Visible);
  }

  private begin(): void {
    const { session, renderer } = this.world;
    this.world.renderMode = 'continuous';
    renderer.xr.setFoveation(FOVEATION);
    void applyFrameRate(session!, FRAME_RATES_HZ).then((info) => (this.monitor.frameRate = info));
    this.director.enter(this.chosenScene);
    this.options.onEntered();
  }

  private end(): void {
    this.world.renderMode = 'on-demand';
    this.director.close();
    this.options.onExited();
  }

  private onFrame(deltaS: number): void {
    // Otwarte menu gogli wstrzymuje scenę razem z dźwiękiem.
    if (this.world.visibilityState.peek() !== VisibilityState.Visible) {
      this.monitor.skip();
      return;
    }
    this.director.update(deltaS);
    const stage = this.director.runningStage;
    if (stage === null) {
      this.monitor.skip();
    } else {
      this.monitor.sample(performance.now(), stage);
    }
    this.debugPanel?.update(deltaS);
  }
}

async function reportProgress(tasks: Promise<void>[], onProgress: (share: number) => void): Promise<void> {
  let done = 0;
  await Promise.all(tasks.map((task) => task.then(() => onProgress(++done / tasks.length))));
}
