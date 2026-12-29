/** Strona, którą otwiera `scripts/make-models.ts`. Rysunki na ziemi, blasze i tkaninach maluje przeglądarka. */
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { MODELS } from './catalog.ts';

declare global {
  interface Window {
    /** Zawartość pliku GLB zapisana jako tekst base64. */
    makeModel(file: string): Promise<string>;
  }
}

window.makeModel = async (file) => {
  const { root, clips = [] } = MODELS[file]();
  root.updateMatrixWorld(true);
  const glb = (await new GLTFExporter().parseAsync(root, { binary: true, animations: [...clips] })) as ArrayBuffer;
  const reader = new FileReader();
  await new Promise((resolve) => {
    reader.onload = resolve;
    reader.readAsDataURL(new Blob([glb]));
  });
  return (reader.result as string).split(',')[1];
};
