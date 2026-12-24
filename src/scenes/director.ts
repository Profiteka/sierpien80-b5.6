import type { World } from '@iwsdk/core';
import { FADE_IN_S, FADE_OUT_S } from '../config.ts';
import type { SceneNumber } from '../content/scenes.ts';
import { placePlayer } from '../xr/playerStart.ts';
import type { ScreenFade } from '../xr/screenFade.ts';
import type { SceneActions, VrScene } from './scene.ts';

type Phase = 'off' | 'loading' | 'aligning' | 'running' | 'leaving';

/** Tyle najwyżej czekamy, aż gogle podadzą zmierzone położenie głowy. */
const HEAD_WAIT_S = 1;

/**
 * Wymienia sceny w trakcie sesji VR. Kolejność jest stała: wygaszenie obrazu, budowa sceny,
 * ustawienie gracza na miejscu startu, rozjaśnienie obrazu.
 */
export class SceneDirector {
  private readonly world: World;
  private readonly fade: ScreenFade;
  private readonly build: (scene: SceneNumber, actions: SceneActions) => VrScene;
  private scene: VrScene | null = null;
  private phase: Phase = 'off';
  private waitedS = 0;

  constructor(world: World, fade: ScreenFade, build: (scene: SceneNumber, actions: SceneActions) => VrScene) {
    this.world = world;
    this.fade = fade;
    this.build = build;
  }

  /** Nazwa etapu działającej sceny albo `null`, gdy obraz jest zasłonięty lub gaśnie. */
  get runningStage(): string | null {
    return this.phase === 'running' && this.scene ? this.scene.stageName : null;
  }

  /** Zaczyna sesję VR od podanej sceny. */
  enter(scene: SceneNumber): void {
    // Gracz może w goglach wyśrodkować widok. Układ odniesienia wtedy się przesuwa,
    // więc jeszcze raz ustawiamy gracza na miejscu startu.
    this.world.xrReferenceSpace?.addEventListener('reset', () => {
      if (this.phase === 'running') {
        this.align();
      }
    });
    void this.load(scene);
  }

  /** Sprząta po sesji, także po zamknięciu jej z menu gogli. */
  close(): void {
    this.scene?.dispose();
    this.scene = null;
    this.phase = 'off';
  }

  update(deltaS: number): void {
    this.fade.update(deltaS);
    if (this.phase === 'aligning') {
      this.waitedS += deltaS;
      if (this.scene && this.isHeadTracked()) {
        placePlayer(this.world.player, this.world.player.head, this.scene.start);
        this.fade.fadeIn(FADE_IN_S);
        this.phase = 'running';
      }
    }
    if (this.phase === 'running' || this.phase === 'leaving') {
      this.scene?.update(deltaS);
    }
  }

  private async load(scene: SceneNumber): Promise<void> {
    this.phase = 'loading';
    try {
      await this.world.loadLevel();
      if (this.phase !== 'loading') {
        return; // Sesja skończyła się, zanim powstała scena.
      }
      this.scene = this.build(scene, {
        goTo: (next) => this.leaveScene(() => void this.load(next)),
        leaveVr: () => this.leaveScene(() => this.world.exitXR()),
      });
      this.align();
    } catch (error) {
      console.error(error);
      this.world.exitXR();
    }
  }

  private leaveScene(onDark: () => void): void {
    if (this.phase !== 'running') {
      return;
    }
    this.phase = 'leaving';
    this.fade.fadeOut(FADE_OUT_S, () => {
      this.close();
      onDark();
    });
  }

  private align(): void {
    this.fade.cover();
    this.waitedS = 0;
    this.phase = 'aligning';
  }

  private isHeadTracked(): boolean {
    const { xrFrame, xrReferenceSpace } = this.world;
    const pose = xrFrame && xrReferenceSpace ? xrFrame.getViewerPose(xrReferenceSpace) : null;
    return pose !== null && pose !== undefined && (!pose.emulatedPosition || this.waitedS > HEAD_WAIT_S);
  }
}
