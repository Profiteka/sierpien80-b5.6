import type { Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D } from 'three';
import { addDecorations } from '../../src/scenes/gate/decorations.ts';
import { createParcelShape } from '../../src/scenes/gate/parcel.ts';
import { addShipyard, addTown } from '../../src/scenes/gate/skyline.ts';
import { createSquare } from '../../src/scenes/gate/square.ts';
import {
  addBushes,
  addGate,
  addLoudspeakers,
  addPassOffice,
  addStreetLamps,
  addWalls,
  type Solids,
} from '../../src/scenes/gate/structures.ts';
import { createBoards, createOuterGround } from '../../src/scenes/gate/surroundings.ts';
import { SolidBuilder } from '../../src/scenes/solidBuilder.ts';
import { createMaterial, group, part } from './portable.ts';

const PARTS: Readonly<Record<string, (solids: Solids) => void>> = {
  brama: addGate,
  mur: (solids) => addWalls(solids, solids),
  biuro_przepustek: addPassOffice,
  glosniki: addLoudspeakers,
  latarnie: addStreetLamps,
  krzewy: addBushes,
  dekoracje: addDecorations,
  stocznia_w_tle: addShipyard,
  miasto_w_tle: addTown,
};

/** Wszystko, co stoi przed bramą i za nią. Zero to miejsce gracza na początku sceny, −Z prowadzi do bramy. */
export function gateModel(): Object3D {
  const lit = createMaterial('oswietlany');
  const unlit = createMaterial('bez_oswietlenia');
  const parts = Object.entries(PARTS).flatMap(([name, add]) => {
    const solids: Solids = { lit: new SolidBuilder(), bright: new SolidBuilder() };
    add(solids);
    return [
      part(name, solids.lit.buildGeometry(), lit),
      ...(solids.bright.isEmpty ? [] : [part(`${name}_swieci`, solids.bright.buildGeometry(), unlit)]),
    ];
  });
  return group('brama_nr_2', [...parts, drawn('plac', createSquare()), drawn('ziemia', createOuterGround()), drawn('tablice', createBoards())]);
}

/** Powierzchnia z rysunkiem, na którą pada światło lamp. */
function drawn(name: string, { geometry, material }: Mesh): Mesh {
  return part(name, geometry, createMaterial('oswietlany', name, (material as MeshBasicMaterial).map));
}

/** Paczka z pętlą ze sznurka. Zero to środek paczki. */
export function parcelModel(): Object3D {
  const paint: MeshStandardMaterial = createMaterial('oswietlany');
  return part('paczka', createParcelShape(), paint);
}
