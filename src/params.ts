import type { SceneNumber } from './content/scenes.ts';

export interface AppParams {
  /** Scena zaznaczona na starcie: `?scene=1` albo `?scene=2`. */
  scene: SceneNumber;
  /** Pomiary na ekranie startowym: `?debug=1` albo `?debug=strona`. */
  debug: boolean;
  /** Pomiary także w VR, na tabliczce i pod planszą końcową: tylko `?debug=1`. */
  debugInVr: boolean;
  /** Etap, od którego zaczyna się scena: `?skip=S1-3`. */
  skip: string | null;
}

export function readParams(search: string): AppParams {
  const params = new URLSearchParams(search);
  const skip = params.get('skip')?.match(/^S([12])-[1-5]$/) ?? null;
  return {
    scene: (skip?.[1] ?? params.get('scene')) === '2' ? 2 : 1,
    debug: ['1', 'strona'].includes(params.get('debug') ?? ''),
    debugInVr: params.get('debug') === '1',
    skip: skip?.[0] ?? null,
  };
}
