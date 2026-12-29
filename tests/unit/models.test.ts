import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { before, test } from 'node:test';
import { AnimationMixer, Matrix4, Mesh, type Object3D, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MODELS } from '../../scripts/models/catalog.ts';
import { MOVES } from '../../src/scenes/people/moveLibrary.ts';
import { type Bone, FLOATS_PER_POSE, JOINTS, pointOn, writePose } from '../../src/scenes/people/skeleton.ts';
import { installBlankCanvas } from './blankCanvas.ts';

/** Potrzebna tutaj część opisu z pliku GLB. */
interface GlbDescription {
  asset: { version: string };
  extensionsUsed?: string[];
  nodes: { name?: string; mesh?: number }[];
  meshes: { primitives: { indices: number; attributes: { POSITION: number } }[] }[];
  accessors: { count: number; min?: number[]; max?: number[] }[];
  materials: { name?: string; pbrMetallicRoughness?: object }[];
}

const FOLDER = new URL('../../public/assets/models/', import.meta.url);
/** Dokładność porównania brył, w metrach. */
const PRECISION_M = 0.01;

before(installBlankCanvas);

for (const [file, build] of Object.entries(MODELS)) {
  test(`${file} przyjmie każdy silnik, a bryły są takie same jak w aplikacji`, () => {
    const glb = describe(readFileSync(new URL(file, FOLDER)));
    assert.equal(glb.asset.version, '2.0');
    assert.deepEqual(glb.extensionsUsed ?? [], [], 'plik nie używa rozszerzeń');
    for (const { name, pbrMetallicRoughness } of glb.materials) {
      assert.ok(pbrMetallicRoughness, `materiał ${name} jest PBR`);
      assert.match(name ?? '', /^(oswietlany|bez_oswietlenia)/);
    }
    assert.deepEqual(shapesInFile(glb), shapesInCode(build().root), 'bryły się zmieniły: uruchom npm run make:models');
  });
}

test('ruchy.glb porusza kości tak samo jak aplikacja', async () => {
  const bytes = readFileSync(new URL('ludzie/ruchy.glb', FOLDER));
  // Bez rysunków tkanin, bo Node.js nie potrafi ich otworzyć, a tu liczą się tylko kości.
  const { scene, animations } = await new GLTFLoader().parseAsync(withoutTextures(bytes), '');
  const mixer = new AnimationMixer(scene);
  const [pose, place] = [new Float32Array(FLOATS_PER_POSE), new Vector3()];
  assert.deepEqual(animations.map(({ name }) => name).sort(), Object.keys(MOVES).sort());
  for (const clip of animations) {
    const move = MOVES[clip.name as keyof typeof MOVES];
    assert.ok(Math.abs(clip.duration - move.loop) < 1e-4, `${clip.name} trwa tyle, co pętla`);
    mixer.stopAllAction();
    mixer.clipAction(clip).play();
    for (const phase of [0, 0.25, 0.625]) {
      mixer.setTime(phase * clip.duration);
      scene.updateMatrixWorld(true);
      writePose(move.pose(phase), pose);
      for (const bone of ['head', 'handL', 'handR', 'fingertipsR', 'footL', 'footR'] satisfies Bone[]) {
        const expected = new Vector3(...pointOn(pose, bone, JOINTS[bone]));
        const distanceM = place.setFromMatrixPosition(boneMatrix(scene, bone)).distanceTo(expected);
        assert.ok(distanceM < 0.002, `${clip.name}, ${bone}: różnica ${(distanceM * 1000).toFixed(1)} mm`);
      }
    }
  }
});

function boneMatrix(scene: Object3D, bone: Bone): Matrix4 {
  return scene.getObjectByName(bone)!.matrixWorld;
}

/** Nazwa bryły, liczba trójkątów i wymiary. */
type Shapes = Record<string, { triangles: number; from: number[]; to: number[] }>;

function shapesInCode(root: Object3D): Shapes {
  const shapes: Shapes = {};
  root.traverse((node) => {
    if (node instanceof Mesh) {
      const { geometry } = node;
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      const corners = geometry.index?.count ?? geometry.getAttribute('position').count;
      shapes[node.name] = { triangles: corners / 3, from: rounded(min.toArray()), to: rounded(max.toArray()) };
    }
  });
  return shapes;
}

function shapesInFile({ nodes, meshes, accessors }: GlbDescription): Shapes {
  const shapes: Shapes = {};
  for (const { name, mesh } of nodes) {
    if (mesh !== undefined) {
      const { primitives } = meshes[mesh];
      const { min, max } = accessors[primitives[0].attributes.POSITION];
      const corners = primitives.reduce((sum, { indices }) => sum + accessors[indices].count, 0);
      shapes[name!] = { triangles: corners / 3, from: rounded(min!), to: rounded(max!) };
    }
  }
  return shapes;
}

/** Dodanie zera zamienia −0 na 0. */
function rounded(point: readonly number[]): number[] {
  return point.map((value) => Math.round(value / PRECISION_M) + 0);
}

/** Pierwszy blok pliku GLB to opis w JSON. */
function describe(bytes: Buffer): GlbDescription {
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  return JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
}

/** Ten sam plik, w którym materiały nie wskazują rysunków. */
function withoutTextures(bytes: Buffer): ArrayBuffer {
  const length = bytes.readUInt32LE(12);
  const description = describe(bytes);
  description.materials.forEach(({ pbrMetallicRoughness }) => delete (pbrMetallicRoughness as { baseColorTexture?: unknown }).baseColorTexture);
  const json = Buffer.from(JSON.stringify(description).padEnd(length, ' '));
  const copy = Buffer.concat([bytes.subarray(0, 20), json, bytes.subarray(20 + length)]);
  return copy.buffer.slice(copy.byteOffset, copy.byteOffset + copy.byteLength) as ArrayBuffer;
}
