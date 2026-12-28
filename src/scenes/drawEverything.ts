import type { Object3D } from '@iwsdk/core';

/**
 * Pierwsze rysowanie obiektu trwa długo, bo karta graficzna dostaje wtedy jego bryłę, tekstury i program
 * cieniujący. Ta funkcja odsłania na chwilę całą scenę, także to, co pojawi się dopiero później. Wywołaj ją,
 * gdy obraz jest zasłonięty, a po jednej klatce cofnij zmiany zwróconą funkcją.
 */
export function drawEverything(root: Object3D): () => void {
  const before: [object: Object3D, visible: boolean, frustumCulled: boolean][] = [];
  root.traverse((object) => {
    before.push([object, object.visible, object.frustumCulled]);
    object.visible = true;
    object.frustumCulled = false;
  });
  return () => before.forEach(([object, visible, frustumCulled]) => Object.assign(object, { visible, frustumCulled }));
}
