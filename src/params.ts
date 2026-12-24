import type { SceneNumber } from './content/scenes.ts';

export interface AppParams {
  /** Scena zaznaczona na starcie: `?scene=1` albo `?scene=2`. */
  scene: SceneNumber;
  /** Tryb diagnostyczny: `?debug=1`. */
  debug: boolean;
}

export function readParams(search: string): AppParams {
  const params = new URLSearchParams(search);
  return {
    scene: params.get('scene') === '2' ? 2 : 1,
    debug: params.get('debug') === '1',
  };
}
