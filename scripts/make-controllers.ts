/**
 * Buduje neutralne modele kontrolerów (bez znaków producenta) i zapisuje je jako GLB.
 * Układ odpowiada kontrolerom Quest 3 w przestrzeni uchwytu WebXR: metry, oś Y w górę,
 * rękojeść wzdłuż +Z, główka od strony −Z.
 *
 * Uruchomienie: npm run make:controllers
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Vector2,
} from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const OUTPUT_DIR = new URL('../public/assets/models/', import.meta.url);

const COLORS = {
  body: 0x3b4a54,
  face: 0x222b31,
  knob: 0x6f7f89,
  accent: 0xe8762d,
} as const;

/** Główka jest pochylona: jej tarcza patrzy w górę i do przodu. */
const FACE_TILT = -0.72;
const HEAD_CENTER: [number, number, number] = [-0.004, -0.004, -0.028];

function place(
  geometry: BufferGeometry,
  position: [number, number, number],
  rotation: [number, number, number] = [0, 0, 0],
): BufferGeometry {
  return geometry.rotateX(rotation[0]).rotateY(rotation[1]).rotateZ(rotation[2]).translate(...position);
}

/** Kształt o płaskim cieniowaniu i jednym kolorze zapisanym w wierzchołkach. */
function flatColored(geometry: BufferGeometry, color: number): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.deleteAttribute('uv');
  flat.computeVertexNormals();
  const rgba = [...new Color(color).toArray(), 1].map((channel) => Math.round(channel * 255));
  const count = flat.getAttribute('position').count;
  const colors = new Uint8Array(Array.from({ length: count }, () => rgba).flat());
  flat.setAttribute('color', new BufferAttribute(colors, 4, true));
  return flat;
}

function buildBody(): BufferGeometry {
  const onFace = (x: number, height: number, z: number): Matrix4 =>
    new Matrix4()
      .makeRotationX(FACE_TILT)
      .setPosition(...HEAD_CENTER)
      .multiply(new Matrix4().makeTranslation(x, height, z));

  const handle = place(new CapsuleGeometry(0.0185, 0.056, 3, 10), [0.006, 0.001, 0.029], [Math.PI / 2, 0, 0]);
  const headProfile = [
    [0, -0.013],
    [0.02, -0.013],
    [0.028, -0.004],
    [0.03, 0.006],
    [0.0285, 0.0095],
  ].map(([radius, height]) => new Vector2(radius, height));
  const head = new LatheGeometry(headProfile, 16).applyMatrix4(onFace(0, 0, 0));
  const face = new CylinderGeometry(0.0285, 0.0285, 0.001, 16).applyMatrix4(onFace(0, 0.0095, 0));
  const stickStem = new CylinderGeometry(0.004, 0.006, 0.006, 10).applyMatrix4(onFace(0.012, 0.0125, -0.006));
  const stickCap = new CylinderGeometry(0.0085, 0.0075, 0.003, 12).applyMatrix4(onFace(0.012, 0.017, -0.006));
  const lowerButton = new CylinderGeometry(0.0052, 0.0056, 0.003, 10).applyMatrix4(onFace(0.002, 0.0115, 0.014));
  const upperButton = new CylinderGeometry(0.0052, 0.0056, 0.003, 10).applyMatrix4(onFace(-0.0095, 0.0115, 0.002));

  return mergeGeometries([
    flatColored(handle, COLORS.body),
    flatColored(head, COLORS.body),
    flatColored(face, COLORS.face),
    flatColored(stickStem, COLORS.face),
    flatColored(stickCap, COLORS.knob),
    flatColored(lowerButton, COLORS.knob),
    flatColored(upperButton, COLORS.knob),
  ]);
}

/** Spust pod palcem wskazującym. Początek układu leży na osi obrotu. */
function buildTrigger(): Mesh {
  const geometry = mergeGeometries([
    flatColored(place(new RoundedBoxGeometry(0.02, 0.026, 0.011, 1, 0.004), [0, -0.012, -0.002], [0.35, 0, 0]), COLORS.accent),
    flatColored(place(new BoxGeometry(0.015, 0.008, 0.01), [0, 0.001, 0.001]), COLORS.face),
  ]);
  const mesh = new Mesh(geometry, createMaterial('spust'));
  mesh.name = 'spust';
  mesh.position.set(-0.007, -0.016, -0.019);
  return mesh;
}

/** Przycisk uchwytu pod palcem środkowym, na wewnętrznej ściance rękojeści. */
function buildGrip(): Mesh {
  const mesh = new Mesh(
    flatColored(new RoundedBoxGeometry(0.008, 0.02, 0.03, 1, 0.003), COLORS.knob),
    createMaterial('uchwyt'),
  );
  mesh.name = 'uchwyt';
  mesh.position.set(-0.0115, 0, 0.015);
  return mesh;
}

function createMaterial(name: string): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 });
  material.name = name;
  return material;
}

function buildController(mirrored: boolean): Group {
  const body = new Mesh(buildBody(), createMaterial('korpus'));
  body.name = 'korpus';
  const controller = new Group();
  controller.name = mirrored ? 'kontroler_lewy' : 'kontroler_prawy';
  controller.add(body, buildTrigger(), buildGrip());
  if (mirrored) {
    controller.children.forEach((child) => mirrorX(child as Mesh));
  }
  return controller;
}

/** Odbija bryłę względem płaszczyzny YZ i przywraca kierunek trójkątów. */
function mirrorX(mesh: Mesh): void {
  mesh.position.x *= -1;
  mesh.geometry.scale(-1, 1, 1);
  for (const name of ['position', 'normal']) {
    const attribute = mesh.geometry.getAttribute(name);
    for (let i = 0; i < attribute.count; i += 3) {
      const second = [attribute.getX(i + 1), attribute.getY(i + 1), attribute.getZ(i + 1)] as const;
      attribute.setXYZ(i + 1, attribute.getX(i + 2), attribute.getY(i + 2), attribute.getZ(i + 2));
      attribute.setXYZ(i + 2, ...second);
    }
  }
}

/** GLTFExporter składa plik przez FileReader, którego Node.js nie ma. */
class NodeFileReader {
  result: ArrayBuffer | null = null;
  onloadend: (() => void) | null = null;

  readAsArrayBuffer(blob: Blob): void {
    void blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
}
Object.assign(globalThis, { FileReader: NodeFileReader });

mkdirSync(OUTPUT_DIR, { recursive: true });
for (const [file, mirrored] of [['kontroler-prawy.glb', false], ['kontroler-lewy.glb', true]] as const) {
  const glb = (await new GLTFExporter().parseAsync(buildController(mirrored), { binary: true })) as ArrayBuffer;
  writeFileSync(new URL(file, OUTPUT_DIR), Buffer.from(glb));
  console.log(`${file}: ${(glb.byteLength / 1024).toFixed(1)} kB`);
}
