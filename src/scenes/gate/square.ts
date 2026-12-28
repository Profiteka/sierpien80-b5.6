import type { Mesh } from '@iwsdk/core';
import { SeededRandom } from '../../random.ts';
import { GroundMap } from '../groundMap.ts';
import type { Point2 } from '../solidBuilder.ts';
import { createLitMaterial } from './dusk.ts';
import { barsOfWing, SPACE } from './gateSpace.ts';
import { COLORS } from './palette.ts';
import { STREET_LAMPS } from './structures.ts';

const { brama: GATE } = SPACE;
const AREA = { x: [-20, 20], z: [-28, 18], pixelsPerMeter: 44 } as const;
const [WIDTH_M, LENGTH_M] = [AREA.x[1] - AREA.x[0], AREA.z[1] - AREA.z[0]];
/** Bok pola siatki, w którego rogach liczy się światło lamp. */
const CELL_M = 0.6;

/** Plac przed bramą i kawałek drogi za nią: płyty, ślady i cienie prętów w świetle lamp ze stoczni. */
export function createSquare(): Mesh {
  const map = new GroundMap(AREA);
  const { brush } = map;
  brush.fillStyle = COLORS.ground;
  brush.fillRect(AREA.x[0], AREA.z[0], WIDTH_M, LENGTH_M);
  paintSlabs(brush);
  paintWear(brush);
  paintYardLight(brush);
  map.shade(barShadows(), fadingShadow(brush), 0.022);
  map.shade(wallFeet(), 'rgba(48, 38, 78, 0.65)', 0.22);
  return map.build(createLitMaterial, CELL_M);
}

function paintSlabs(brush: CanvasRenderingContext2D): void {
  const random = new SeededRandom(8);
  for (let x = AREA.x[0]; x < AREA.x[1]; x += 2) {
    for (let z = AREA.z[0]; z < AREA.z[1]; z += 2) {
      const shade = random.between(-1, 1);
      brush.fillStyle = shade > 0 ? `rgba(255, 236, 226, ${shade * 0.13})` : `rgba(52, 40, 74, ${-shade * 0.16})`;
      brush.fillRect(x, z, 2, 2);
    }
  }
  brush.fillStyle = COLORS.joint;
  for (let x = AREA.x[0]; x <= AREA.x[1]; x += 2) {
    brush.fillRect(x - 0.018, AREA.z[0], 0.036, LENGTH_M);
  }
  for (let z = AREA.z[0]; z <= AREA.z[1]; z += 2) {
    brush.fillRect(AREA.x[0], z - 0.018, WIDTH_M, 0.036);
  }
}

/** Plamy i przetarcia, żeby płyty nie wyglądały jak nowe. */
function paintWear(brush: CanvasRenderingContext2D): void {
  const random = new SeededRandom(9);
  for (let i = 0; i < 240; i++) {
    const [x, z, size] = [random.between(...AREA.x), random.between(...AREA.z), random.between(0.15, 1.6)];
    const tone = random.pick(['60, 46, 82', '60, 46, 82', '255, 232, 214']);
    const stain = brush.createRadialGradient(0, 0, 0, 0, 0, size);
    stain.addColorStop(0, `rgba(${tone}, ${random.between(0.05, 0.2)})`);
    stain.addColorStop(1, `rgba(${tone}, 0)`);
    brush.save();
    brush.translate(x, z);
    brush.rotate(random.between(0, Math.PI));
    brush.scale(1, random.between(0.35, 1));
    brush.fillStyle = stain;
    brush.fillRect(-size, -size, 2 * size, 2 * size);
    brush.restore();
  }
}

/** Ciepłe światło lampy ze stoczni, które wpada przez kratę. Najjaśniej jest tuż przy bramie, jak na R5. */
function paintYardLight(brush: CanvasRenderingContext2D): void {
  const halfM = GATE.szerokosc_m / 2;
  const light = brush.createLinearGradient(0, GATE.z_m - 3, 0, GATE.z_m + 4.6);
  light.addColorStop(0, 'rgba(255, 196, 128, 0)');
  light.addColorStop(0.38, 'rgba(255, 196, 128, 0.72)');
  light.addColorStop(0.55, 'rgba(255, 190, 126, 0.42)');
  light.addColorStop(1, 'rgba(255, 184, 122, 0)');
  brush.fillStyle = light;
  brush.fillRect(-halfM, GATE.z_m - 3, 2 * halfM, 7.6);
}

/** Cień prętów blednie z odległością od bramy, bo tam lampa ze stoczni świeci słabiej niż uliczne. */
function fadingShadow(brush: CanvasRenderingContext2D): CanvasGradient {
  const fade = brush.createLinearGradient(0, GATE.z_m, 0, GATE.z_m + 4.6);
  fade.addColorStop(0, 'rgba(46, 34, 78, 0.7)');
  fade.addColorStop(0.45, 'rgba(46, 34, 78, 0.4)');
  fade.addColorStop(1, 'rgba(46, 34, 78, 0)');
  return fade;
}

/** Smugi cienia za prętami, rozchodzące się od lampy, która stoi za bramą. */
function barShadows(): Point2[][] {
  const [lampX, lampY, lampZ] = STREET_LAMPS.filter(([, , z]) => z < GATE.z_m).reduce((a, b) => (Math.abs(a[2]) < Math.abs(b[2]) ? a : b));
  const reach = (heightM: number) => lampY / (lampY - heightM);
  const at = (x: number, heightM: number): Point2 => [
    lampX + (x - lampX) * reach(heightM),
    lampZ + (GATE.z_m - lampZ) * reach(heightM),
  ];
  const bar = (x: number, halfM: number): Point2[] => [at(x - halfM, 0), at(x + halfM, 0), at(x + halfM, 2.6), at(x - halfM, 2.6)];
  return [-1, 1].flatMap((side) => [...barsOfWing().map((x) => bar(side * x, 0.026)), bar(side * 0.055, 0.05)]);
}

/** Przyciemnienie ziemi przy murze, słupach bramy i biurze. */
function wallFeet(): Point2[][] {
  const { biuro_przepustek: office } = SPACE;
  const strip = (from: number, to: number, back: number, front: number): Point2[] => [[from, back], [to, back], [to, front], [from, front]];
  const gateEnd = GATE.szerokosc_m / 2;
  return [
    strip(AREA.x[0], -gateEnd, GATE.z_m - 0.6, GATE.z_m + 0.55),
    strip(gateEnd, office.x_m - office.szerokosc_m / 2, GATE.z_m - 0.6, GATE.z_m + 0.55),
    strip(office.x_m - office.szerokosc_m / 2, office.x_m + office.szerokosc_m / 2, office.z_m, office.z_m + office.glebokosc_m / 2 + 0.35),
    strip(office.x_m + office.szerokosc_m / 2, AREA.x[1], GATE.z_m - 0.6, GATE.z_m + 0.4),
  ];
}
