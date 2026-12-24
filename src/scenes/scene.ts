import type { SceneNumber } from '../content/scenes.ts';
import type { PlayerStart } from '../xr/playerStart.ts';

/** Scena VR. Powstaje w pustym poziomie i znika razem z nim. */
export interface VrScene {
  /** Nazwa etapu pokazywana w trybie diagnostycznym. */
  readonly stageName: string;
  readonly start: PlayerStart;
  update(deltaS: number): void;
  dispose(): void;
}

/** To, o co scena może poprosić aplikację. Każda zmiana odbywa się przez wygaszenie obrazu. */
export interface SceneActions {
  goTo(scene: SceneNumber): void;
  leaveVr(): void;
}
