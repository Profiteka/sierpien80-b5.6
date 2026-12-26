import type { World } from '@iwsdk/core';
import type { AudioOutput } from '../audio/audioOutput.ts';
import type { Recordings } from '../audio/recordings.ts';
import type { SpeechPlayer } from '../audio/speechPlayer.ts';
import type { SceneNumber } from '../content/scenes.ts';
import type { PlayerStart } from '../xr/playerStart.ts';

/** Scena VR. Powstaje w pustym poziomie i znika razem z nim. */
export interface VrScene {
  /** Nazwa etapu pokazywana w trybie diagnostycznym. */
  readonly stageName: string;
  /** Miejsce gracza. Gdy zmieni się razem z etapem, aplikacja przestawi gracza, zanim obraz się rozjaśni. */
  readonly start: PlayerStart;
  /** Miejsce tabliczki z pomiarami w trybie diagnostycznym: x, y, z względem miejsca gracza. */
  readonly debugPanelAt: readonly number[];
  update(deltaS: number): void;
  dispose(): void;
}

/** To, o co scena może poprosić aplikację. Każda zmiana odbywa się przez wygaszenie obrazu. */
export interface SceneActions {
  goTo(scene: SceneNumber): void;
  leaveVr(): void;
  /** Krótkie wygaszenie przy zmianie etapu. Scena działa dalej, `onDark` wypada w ciemności. */
  blink(onDark: () => void): void;
}

/** Wszystko, co scena dostaje od aplikacji. */
export interface SceneContext {
  world: World;
  audio: AudioOutput;
  recordings: Recordings;
  speech: SpeechPlayer;
  actions: SceneActions;
  /** Etap z adresu `?skip=`, od którego scena ma zacząć. */
  startStage: string | null;
  /** Wiersze z wynikiem pomiarów pod planszę końcową. W wersji do oceny pusto. */
  measurements(): string[];
}
