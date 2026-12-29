import { type AnimationClip, BufferAttribute, type BufferGeometry, Mesh, MeshStandardMaterial, Object3D, type Texture } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Point3 } from '../../src/scenes/solidBuilder.ts';

/** Zawartość jednego pliku GLB: drzewo nazwanych części i nagrane ruchy. */
export interface Model {
  root: Object3D;
  clips?: readonly AnimationClip[];
}

/**
 * Początek nazwy materiału mówi, jak ustawić go w innym silniku. `bez_oswietlenia` mają lampy, szyby i powierzchnie,
 * na których światło jest już namalowane.
 */
type Lighting = 'oswietlany' | 'bez_oswietlenia';

/** Materiał PBR bez rozszerzeń glTF. Kolor pochodzi z wierzchołków, a gdy jest rysunek, także z niego. */
export function createMaterial(lighting: Lighting, detail = '', map: Texture | null = null): MeshStandardMaterial {
  if (map) {
    map.userData.mimeType = 'image/jpeg';
  }
  const material = new MeshStandardMaterial({ map, vertexColors: true, roughness: 0.9, metalness: 0 });
  material.name = detail ? `${lighting}_${detail}` : lighting;
  return material;
}

/**
 * Bryła ze wspólnymi wierzchołkami i kolorami zapisanymi tak, jak wymaga glTF.
 * @param brightness ile razy rozjaśnić kolory wierzchołków
 */
export function part(name: string, source: BufferGeometry, material: MeshStandardMaterial, brightness = 1): Mesh {
  const shape = source.clone();
  if (!shape.hasAttribute('normal')) {
    shape.computeVertexNormals();
  }
  shape.normalizeNormals();
  shape.setAttribute('color', portableColors(shape, brightness));
  const mesh = new Mesh(mergeVertices(shape), material);
  mesh.name = name;
  return mesh;
}

/** Kolor w liczbach całkowitych, z kanałem przezroczystości. Bryła bez własnych kolorów jest biała. */
function portableColors(shape: BufferGeometry, brightness: number): BufferAttribute {
  const { count } = shape.getAttribute('position');
  const source = shape.hasAttribute('color') ? shape.getAttribute('color') : null;
  const rgba = new Uint16Array(count * 4).fill(65_535);
  for (let i = 0; source && i < count; i++) {
    for (let channel = 0; channel < 3; channel++) {
      rgba[i * 4 + channel] = Math.round(65_535 * Math.min(1, source.getComponent(i, channel) * brightness));
    }
  }
  return new BufferAttribute(rgba, 4, true);
}

export function group(name: string, children: readonly Object3D[], place: Point3 = [0, 0, 0]): Object3D {
  const node = new Object3D();
  node.name = name;
  node.position.set(...place);
  children.forEach((child) => node.add(child));
  return node;
}

/** Kopia całego drzewa brył z ich ustawieniem. Pomija części bez nazwy: to cienie i podpowiedzi rysowane przez aplikację. */
export function portableTree(source: Object3D, material: MeshStandardMaterial): Object3D {
  const copy = source instanceof Mesh ? part(source.name, source.geometry, material) : group(source.name, []);
  copy.position.copy(source.position);
  copy.quaternion.copy(source.quaternion);
  copy.scale.copy(source.scale);
  source.children.filter(({ name }) => name).forEach((child) => copy.add(portableTree(child, material)));
  return copy;
}
