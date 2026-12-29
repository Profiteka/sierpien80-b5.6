import { cabModel, craneModel, shipyardModel } from './crane.ts';
import { gateModel, parcelModel } from './gate.ts';
import { PEOPLE_MODELS } from './people.ts';
import type { Model } from './portable.ts';

/** Pliki, które powstają z brył zapisanych w kodzie: ścieżka w `public/assets/models/` i sposób zbudowania. */
export const MODELS: Readonly<Record<string, () => Model>> = {
  'scena1-kabina.glb': () => ({ root: cabModel() }),
  'scena1-zuraw.glb': () => ({ root: craneModel() }),
  'scena1-stocznia.glb': () => ({ root: shipyardModel() }),
  'scena2-brama.glb': () => ({ root: gateModel() }),
  'scena2-paczka.glb': () => ({ root: parcelModel() }),
  ...Object.fromEntries(Object.entries(PEOPLE_MODELS).map(([name, build]) => [`ludzie/${name}.glb`, build])),
};
