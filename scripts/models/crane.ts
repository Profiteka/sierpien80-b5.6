import { type Mesh, type MeshBasicMaterial, type MeshLambertMaterial, MeshStandardMaterial, type Object3D } from 'three';
import { buildCab } from '../../src/scenes/crane/cab/cab.ts';
import { createWornPaint, PAINT_TILE_M } from '../../src/scenes/crane/cab/wornPaint.ts';
import { CAB, CraneState } from '../../src/scenes/crane/craneState.ts';
import { createKnob, createStick } from '../../src/scenes/crane/leverParts.ts';
import { Rigging } from '../../src/scenes/crane/rigging.ts';
import { createOuterGround } from '../../src/scenes/crane/yard/ground.ts';
import { paintGround } from '../../src/scenes/crane/yard/groundPaint.ts';
import { YARD_PARTS } from '../../src/scenes/crane/yard/shipyard.ts';
import { createGlitter, createWater } from '../../src/scenes/crane/yard/water.ts';
import { SolidBuilder } from '../../src/scenes/solidBuilder.ts';
import { mapSurface } from '../../src/scenes/surfaceMap.ts';
import { createMaterial, group, part, portableTree } from './portable.ts';

/** Kabina z dwiema dźwigniami. Zero to podłoga pod graczem, −Z prowadzi do bramy. */
export function cabModel(): Object3D {
  const { painted, plain } = buildCab();
  const sheet = painted.buildGeometry();
  mapSurface(sheet, PAINT_TILE_M);
  const { map, color } = createWornPaint();
  return group('kabina', [
    part('blacha', sheet, createMaterial('oswietlany', 'stara_farba', map), color.r),
    part('wyposazenie', plain.buildGeometry(), createMaterial('oswietlany')),
    leverModel('dzwignia_obrotu', CAB.dzwignia_obrotu_m),
    leverModel('dzwignia_haka', CAB.dzwignia_haka_m),
  ]);
}

/** Zero części leży na osi wychylenia. Gałka ma własny materiał, bo zmienia kolor, gdy dłoń jest blisko. */
function leverModel(name: string, [x, y, z]: number[]): Object3D {
  return group(name, [ofOneColor('drazek', createStick()), ofOneColor('galka', createKnob())], [x, y, z]);
}

function ofOneColor(name: string, source: Mesh): Mesh {
  const mesh = source.clone();
  const material = new MeshStandardMaterial({ color: (source.material as MeshLambertMaterial).color, roughness: 0.6, metalness: 0 });
  material.name = `oswietlany_${name}`;
  mesh.name = name;
  mesh.material = material;
  return mesh;
}

/** Obrotowa część żurawia w ustawieniu z początku sceny. Zero to oś obrotu na poziomie podłogi kabiny. */
export function craneModel(): Object3D {
  const rigging = new Rigging();
  rigging.update(0, new CraneState());
  const model = portableTree(rigging.object, createMaterial('oswietlany'));
  model.position.set(0, 0, 0);
  return model;
}

/** Wszystko, co stoi w stoczni, ziemia z namalowanymi cieniami i woda. Zero to oś żurawia na ziemi. */
export function shipyardModel(): Object3D {
  const lit = createMaterial('oswietlany');
  const unlit = createMaterial('bez_oswietlenia');
  const standing = new SolidBuilder();
  const parts = Object.entries(YARD_PARTS).map(([name, add]) => {
    const solid = new SolidBuilder();
    add(solid);
    add(standing);
    return part(name, solid.buildGeometry(), lit);
  });
  const ground = paintGround(standing).map((mesh, index) => {
    const { geometry, material } = mesh as Mesh<Mesh['geometry'], MeshBasicMaterial>;
    const name = `ziemia_${index + 1}`;
    return part(name, geometry, createMaterial('bez_oswietlenia', name, material.map));
  });
  return group('stocznia', [
    ...parts,
    ...ground,
    part('lad', createOuterGround().geometry, unlit),
    part('woda', createWater().geometry, unlit),
    part('odblask_slonca', createGlitter().geometry, unlit),
  ]);
}
