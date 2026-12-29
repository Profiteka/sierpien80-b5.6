import {
  AdditiveBlending,
  type BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, createCanvas } from '../../ui/canvas.ts';
import { createGlowTexture } from '../../ui/glow.ts';
import { SeededRandom } from '../../random.ts';
import { type Point3, SolidBuilder } from '../solidBuilder.ts';
import { StillGroup } from '../stillGroup.ts';
import { keepFacing, subdivide } from '../triangles.ts';
import { addDecorations } from './decorations.ts';
import { createDuskSky, createLitMaterial } from './dusk.ts';
import { SPACE } from './gateSpace.ts';
import { COLORS } from './palette.ts';
import { addShipyard, addTown } from './skyline.ts';
import { createSquare } from './square.ts';
import { addBushes, addGate, addLoudspeakers, addPassOffice, addStreetLamps, addWalls, LANTERNS, type Solids, STREET_LAMPS } from './structures.ts';

/** Największy bok trójkąta na bryłach blisko lamp. */
const NEAR_EDGE_M = 0.8;
/** Skąd gracz może patrzeć we wszystkich etapach. Ścian widocznych stamtąd tylko od tyłu nie rysujemy. */
const EYES = { x: [-2.5, 2.6], y: [0.6, 2.2], z: [-5.6, 1.6] } as const;

/** Wszystko, co pod bramą stoi nieruchomo. Każda grupa brył to jedno wywołanie rysowania. */
export function createSurroundings(): StillGroup {
  const near: Solids = { lit: new SolidBuilder(), bright: new SolidBuilder() };
  const far: Solids = { lit: new SolidBuilder(), bright: near.bright };
  addGate(near);
  addWalls(near, far);
  addPassOffice(near);
  addLoudspeakers(near);
  addStreetLamps(near);
  addBushes(near);
  const bulbs = addDecorations(near);
  addShipyard(far);
  addTown(far);

  const root = new StillGroup();
  root.add(
    createDuskSky(),
    createOuterGround(),
    createSquare(),
    new Mesh(subdivide(keepFacing(near.lit.buildGeometry(), EYES), NEAR_EDGE_M), createLitMaterial()),
    new Mesh(keepFacing(far.lit.buildGeometry(), EYES), createLitMaterial()),
    new Mesh(keepFacing(near.bright.buildGeometry(), EYES), new MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
    createBoards(),
    createHalos([
      ...LANTERNS.map((place): Halo => ({ place, color: '#ffb65e', sizeM: 1.9 })),
      ...STREET_LAMPS.map((place): Halo => ({ place, color: '#ffb65e', sizeM: 3.4 })),
      ...bulbs.map(({ place, color }): Halo => ({ place, color, sizeM: 0.42 })),
    ]),
  );
  return root;
}

/** Ziemia poza malowanym placem. */
export function createOuterGround(): Mesh {
  const shape = new PlaneGeometry(420, 420, 24, 24).rotateX(-Math.PI / 2).translate(0, -0.06, -40);
  return new Mesh(shape, createLitMaterial(plainTexture(COLORS.ground)));
}

function plainTexture(color: string) {
  const brush = createCanvas(4, 4);
  brush.fillStyle = color;
  brush.fillRect(0, 0, 4, 4);
  return canvasTexture(brush);
}

/** Dwie jasne tablice oparte o ścianę biura. Zamiast tekstu mają nieczytelne linie (F2-10). */
export function createBoards(): Mesh {
  const [width, height, leanDeg] = [1.22, 1.98, 11];
  const boards = SPACE.tablice.map(({ x_m, z_m }, index) =>
    new PlaneGeometry(width, height, 4, 6)
      .translate(0, height / 2, 0)
      .rotateX((-leanDeg * Math.PI) / 180)
      .rotateY(index === 0 ? 0.04 : -0.03)
      .translate(x_m, 0.02, z_m),
  );
  return new Mesh(mergeGeometries(boards), createLitMaterial(boardTexture()));
}

function boardTexture() {
  const brush = createCanvas(512, 832);
  const random = new SeededRandom(21);
  brush.fillStyle = COLORS.board;
  brush.fillRect(0, 0, 512, 832);
  for (let i = 0; i < 26; i++) {
    brush.fillStyle = `rgba(150, 104, 62, ${random.between(0.03, 0.12)})`;
    brush.fillRect(random.between(0, 512), 0, random.between(3, 22), 832);
  }
  brush.strokeStyle = COLORS.boardLine;
  brush.lineWidth = 5;
  brush.lineCap = 'round';
  for (let y = 84; y < 780; y += 44) {
    // Falista kreska udaje pismo z daleka, ale z bliska nie ma w niej liter.
    const [from, to] = [random.between(48, 90), random.between(300, 462)];
    brush.beginPath();
    for (let x = from; x <= to; x += 7) {
      brush.lineTo(x, y + 6 * Math.sin(x * 0.21 + y) * Math.sin(x * 0.037));
    }
    brush.stroke();
  }
  return canvasTexture(brush);
}

interface Halo {
  place: Point3;
  color: string;
  sizeM: number;
}

/** Poświaty lamp i żarówek: płaskie plamy zwrócone do placu, z którego gracz na nie patrzy. */
function createHalos(halos: readonly Halo[]): Mesh {
  const planes = halos.map(({ place: [x, y, z], color, sizeM }): BufferGeometry => {
    // Lampy za plecami gracza widać z drugiej strony.
    const plane = new PlaneGeometry(sizeM, sizeM).rotateY(Math.atan2(-x, -z)).translate(x, y, z);
    const tint = new Color(color).toArray();
    plane.setAttribute('color', new Float32BufferAttribute([...tint, ...tint, ...tint, ...tint], 3));
    return plane;
  });
  const glow = new Mesh(
    mergeGeometries(planes),
    new MeshBasicMaterial({
      map: createGlowTexture('255, 255, 255', [0.85, 0.34, 0.13, 0.04, 0]),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
      toneMapped: false,
    }),
  );
  glow.renderOrder = 4;
  return glow;
}
