import { BufferAttribute, BufferGeometry, Color, Matrix4, type MeshStandardMaterial, Scene, type Skeleton, SkinnedMesh } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SeededRandom } from '../../src/random.ts';
import { SIGNALMAN } from '../../src/scenes/crane/people/workerCrowd.ts';
import { BROTHER, CAST } from '../../src/scenes/gate/people/cast.ts';
import type { Fabric, Outfit } from '../../src/scenes/people/crowd.ts';
import { DYES } from '../../src/scenes/people/figureBuilder.ts';
import { MOVES } from '../../src/scenes/people/moveLibrary.ts';
import { buildPiece, type PieceName } from '../../src/scenes/people/pieces.ts';
import { PROPS } from '../../src/scenes/people/props.ts';
import { dressWorker } from '../../src/scenes/people/wardrobe.ts';
import { drawFabric } from './fabric.ts';
import { createMaterial, type Model } from './portable.ts';
import { createSkeleton, jointIndex, recordClip } from './skeleton.ts';

interface Person {
  pieces: readonly PieceName[];
  outfit?: Outfit;
}

/** Zajęcia, do których potrzebne jest narzędzie albo ciężar. Ruch i rzecz nazywają się tak samo. */
const JOBS = (Object.keys(PROPS) as (keyof typeof PROPS)[]).filter((name) => name in MOVES);

/** Każda postać ma ten sam szkielet, więc ruchy z `ruchy.glb` pasują do wszystkich. */
export const PEOPLE_MODELS: Readonly<Record<string, () => Model>> = {
  ruchy: () => ({
    root: personModel('ruchy', dressWorker(new SeededRandom(4), 'near')),
    clips: Object.entries(MOVES).map(([name, move]) => recordClip(name, move)),
  }),
  ...Object.fromEntries(Object.entries({ ...CAST, brat: BROTHER, sygnalista: SIGNALMAN }).map(([name, person]) => [name, () => ({ root: personModel(name, person) })])),
  ...Object.fromEntries(
    JOBS.map((job, index) => [
      `robotnik_${job}`,
      () => {
        const { pieces, outfit } = dressWorker(new SeededRandom(100 + index), 'near', job === 'spawanie' ? 'fartuch' : undefined);
        return { root: personModel(`robotnik_${job}`, { pieces: [...pieces, job], outfit }) };
      },
    ]),
  ),
};

/**
 * Postać na szkielecie. Ubranie i głowa są jedną siatką, a każda noszona rzecz osobną, bo można ją odłożyć.
 * Siatki leżą na wierzchu drzewa, bo według glTF ustawia je wyłącznie szkielet.
 */
function personModel(name: string, { pieces: [body, head, ...carried], outfit = {} }: Person): Scene {
  const skeleton = createSkeleton();
  const scene = new Scene();
  scene.name = name;
  scene.add(
    skeleton.bones[0],
    skinned('postac', [body, head], outfit, skeleton),
    ...carried.map((piece) => skinned(piece, [piece], outfit, skeleton)),
  );
  return scene;
}

/** Tkaniny we wzór mają w siatce osobne materiały, bo kolor bierze się tam z rysunku. */
function skinned(name: string, pieces: readonly PieceName[], outfit: Outfit, skeleton: Skeleton): SkinnedMesh {
  const source = mergeGeometries(pieces.map((piece) => buildPiece(piece, 'near')));
  const [paint, skin, cloth] = ['paint', 'skin', 'cloth'].map((key) => source.getAttribute(key));
  const { count } = paint;
  const [colors, joints, weights] = [new Uint16Array(count * 4).fill(65_535), new Uint8Array(count * 4), new Uint8Array(count * 4)];
  const uvs = new Float32Array(count * 2);
  const fabrics = DYES.map((dye) => (dye !== 'own' && Array.isArray(outfit[dye]) ? drawFabric(outfit[dye] as Fabric) : null));
  const plain = DYES.map((dye, index) => new Color(fabrics[index] ? '#ffffff' : ((outfit[dye] as string | undefined) ?? '#ffffff')).toArray());
  for (let i = 0; i < count; i++) {
    const dye = paint.getW(i);
    for (let channel = 0; channel < 3; channel++) {
      colors[i * 4 + channel] = Math.round(65_535 * (paint.getComponent(i, channel) / 255) ** 2 * plain[dye][channel]);
    }
    const share = skin.getZ(i);
    joints.set([jointIndex(skin.getX(i)), share > 0 ? jointIndex(skin.getY(i)) : 0], i * 4);
    weights.set([255 - share, share], i * 4);
    uvs.set([cloth.getX(i) / (fabrics[dye]?.tileM ?? 1), cloth.getY(i) / (fabrics[dye]?.tileM ?? 1)], i * 2);
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', source.getAttribute('position'));
  shape.setAttribute('normal', source.getAttribute('normal'));
  shape.setAttribute('color', new BufferAttribute(colors, 4, true));
  shape.setAttribute('skinIndex', new BufferAttribute(joints, 4));
  shape.setAttribute('skinWeight', new BufferAttribute(weights, 4, true));
  const materials = [createMaterial('oswietlany')];
  const faces = trianglesByDye(source);
  const isPatterned = (dye: number) => fabrics[dye] !== null;
  const groups = [faces.filter((_, dye) => !isPatterned(dye)).flat()];
  fabrics.forEach((fabric, dye) => {
    if (fabric && faces[dye].length > 0) {
      groups.push(faces[dye]);
      materials.push(patterned(DYES[dye], fabric.map));
    }
  });
  if (groups.length > 1) {
    shape.setAttribute('uv', new BufferAttribute(uvs, 2));
  }
  shape.setIndex(groups.flat());
  let start = 0;
  groups.forEach((triangles, index) => {
    shape.addGroup(start, triangles.length, index);
    start += triangles.length;
  });
  const mesh = new SkinnedMesh(shape, materials);
  mesh.name = name;
  mesh.bind(skeleton, new Matrix4());
  return mesh;
}

/** Drobny wzór ma ostre brzegi, więc zostaje w bezstratnym zapisie. */
function patterned(dye: string, map: Parameters<typeof createMaterial>[2]): MeshStandardMaterial {
  const material = createMaterial('oswietlany', dye, map);
  material.map!.userData.mimeType = 'image/png';
  return material;
}

/** Trójkąty rozdzielone według barwy stroju. Każda powierzchnia ma w całości jedną barwę. */
function trianglesByDye(shape: BufferGeometry): number[][] {
  const paint = shape.getAttribute('paint');
  const triangles: number[][] = DYES.map(() => []);
  const corners = shape.index!.array;
  for (let i = 0; i < corners.length; i += 3) {
    triangles[paint.getW(corners[i])].push(corners[i], corners[i + 1], corners[i + 2]);
  }
  return triangles;
}
