import type { Group } from 'three';
import { SeededRandom } from '../../../random.ts';
import { type GroundArea, GroundMap } from '../../groundMap.ts';
import type { Point2, Point3, SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';
import { SUNLIGHT } from './sun.ts';

/** Bliżej gracza rysunek jest dokładniejszy. Dalej i tak widać mniej. */
const AREAS: readonly GroundArea[] = [
  { x: [-85, 17], z: [-98, 4], pixelsPerMeter: 20 },
  { x: [17, 102], z: [-98, 4], pixelsPerMeter: 20 },
  { x: [-110, 76], z: [-252, -98], pixelsPerMeter: 9 },
];

const { droga: ROAD, plac_przy_bramie: SQUARE, plac: YARD, podpory: SUPPORTS, nabrzeze: QUAY } = SPACE;
const DOWN: Point3 = [0, -1, 0];
const TURN = Math.PI / 180;

/** Maluje ziemię wokół żurawia: beton, drogę, pochylnię, kałuże i cienie podanych brył. */
export function paintGround(standing: SolidBuilder): Group['children'] {
  const contacts = standing.castShadows(DOWN);
  const shadows = standing.castShadows(SUNLIGHT);
  return AREAS.map((area) => {
    const map = new GroundMap(area);
    const { brush } = map;
    paintConcrete(brush, area);
    paintSlipway(brush);
    paintStorage(brush);
    paintRoad(brush);
    paintSquare(brush);
    paintWear(brush);
    fadeEdges(brush);
    paintSunSheen(brush, area);
    map.shade(contacts, COLORS.contactShade, 1.1);
    map.shade(shadows, COLORS.sunShade, 0.1);
    paintPuddles(brush);
    return map.build();
  });
}

/** Płyty betonowe o różnych odcieniach. */
function paintConcrete(brush: CanvasRenderingContext2D, { x, z }: GroundArea): void {
  brush.fillStyle = COLORS.ground;
  brush.fillRect(x[0], z[0], x[1] - x[0], z[1] - z[0]);
  paintSlabs(brush, [-114, 104], [-252, 6], 6, 4);
}

function paintSlabs(brush: CanvasRenderingContext2D, x: Point2, z: Point2, widthM: number, lengthM: number): void {
  const random = new SeededRandom(Math.round(x[0] * 7 + z[0] * 3 + widthM));
  for (let left = x[0]; left < x[1]; left += widthM) {
    for (let far = z[0]; far < z[1]; far += lengthM) {
      const shade = random.between(-1, 1);
      brush.fillStyle = shade > 0 ? `rgba(255, 226, 205, ${shade * 0.16})` : `rgba(96, 62, 78, ${-shade * 0.13})`;
      brush.fillRect(left, far, widthM, lengthM);
    }
  }
  brush.fillStyle = COLORS.joint;
  for (let left = x[0]; left <= x[1]; left += widthM) {
    brush.fillRect(left - 0.06, z[0], 0.12, z[1] - z[0]);
  }
  for (let far = z[0]; far <= z[1]; far += lengthM) {
    brush.fillRect(x[0], far - 0.06, x[1] - x[0], 0.12);
  }
}

function paintRoad(brush: CanvasRenderingContext2D): void {
  const half = ROAD.szerokosc_m / 2;
  const [far, near] = [ROAD.do_z_m, 30];
  brush.fillStyle = COLORS.curb;
  brush.fillRect(-half - 0.5, far, 2 * half + 1, near - far);
  brush.fillStyle = COLORS.road;
  brush.fillRect(-half, far, 2 * half, near - far);
  const random = new SeededRandom(5);
  for (let i = 0; i < 260; i++) {
    const [x, z] = [random.between(-half, half - 1), random.between(far, near)];
    brush.fillStyle = random.between(0, 1) > 0.5 ? 'rgba(255, 224, 208, 0.10)' : 'rgba(78, 52, 74, 0.10)';
    brush.fillRect(x, z, random.between(1, 4), random.between(3, 12));
  }
  // Wyjeżdżone koleiny i łączenia.
  for (const x of [-4.4, -2.4, 2.4, 4.4]) {
    brush.fillStyle = 'rgba(74, 50, 70, 0.16)';
    brush.fillRect(x - 0.35, far, 0.7, near - far);
  }
  brush.fillStyle = COLORS.joint;
  brush.fillRect(-0.07, far, 0.14, near - far);
  for (let z = far; z < near; z += 8) {
    brush.fillRect(-half, z - 0.06, 2 * half, 0.12);
  }
}

function paintSquare(brush: CanvasRenderingContext2D): void {
  const half = SQUARE.szerokosc_m / 2;
  brush.fillStyle = COLORS.yard;
  brush.fillRect(-half, SQUARE.do_z_m, 2 * half, SQUARE.od_z_m - SQUARE.do_z_m);
  paintSlabs(brush, [-half, half], [SQUARE.do_z_m, SQUARE.od_z_m], 9, 5);
}

/** Pochylnia biegnie od podpór do wody. */
function paintSlipway(brush: CanvasRenderingContext2D): void {
  inFrame(brush, around(SUPPORTS.promien_m, SUPPORTS.kat_deg), SUPPORTS.kat_deg, () => {
    const end = SUPPORTS.promien_m - QUAY.od_osi_m;
    brush.fillStyle = COLORS.yard;
    brush.fillRect(-13, end, 48, 12 - end);
    paintSlabs(brush, [-13, 35], [end, 12], 6, 6);
    brush.fillStyle = 'rgba(120, 58, 44, 0.16)';
    brush.fillRect(12, end + 6, 18, 88);
  });
}

function paintStorage(brush: CanvasRenderingContext2D): void {
  inFrame(brush, around(YARD.promien_m, YARD.kat_deg), YARD.kat_deg, () => {
    brush.fillStyle = COLORS.yard;
    brush.fillRect(-19, -20, 38, 30);
    paintSlabs(brush, [-19, 19], [-20, 10], 4.75, 5);
    // Pole odkładcze pod ładunkiem.
    brush.strokeStyle = 'rgba(245, 212, 120, 0.75)';
    brush.lineWidth = 0.3;
    brush.strokeRect(-6.5, -4.5, 13, 9);
  });
}

/** Plamy oleju, rdzy i pyłu. */
function paintWear(brush: CanvasRenderingContext2D): void {
  const random = new SeededRandom(11);
  for (let i = 0; i < 420; i++) {
    const [x, z] = [random.between(-110, 100), random.between(-250, 4)];
    const size = random.between(0.5, 4.5);
    const tone = random.pick(['96, 58, 48', '70, 48, 66', '255, 225, 200']);
    const stain = brush.createRadialGradient(0, 0, 0, 0, 0, size);
    stain.addColorStop(0, `rgba(${tone}, ${random.between(0.06, 0.2)})`);
    stain.addColorStop(1, `rgba(${tone}, 0)`);
    brush.save();
    brush.translate(x, z);
    brush.rotate(random.between(0, Math.PI));
    brush.scale(1, random.between(0.3, 0.9));
    brush.fillStyle = stain;
    brush.fillRect(-size, -size, 2 * size, 2 * size);
    brush.restore();
  }
}

/** Przy brzegach rysunku płyty bledną, żeby nie było widać, gdzie zaczyna się jednolity ląd. */
function fadeEdges(brush: CanvasRenderingContext2D): void {
  const [left, right, far] = [AREAS[2].x[0], AREAS[1].x[1], AREAS[2].z[0]];
  const depthM = 26;
  const strips = [
    [left, far, left + depthM, far],
    [right, far, right - depthM, far],
    [left, far, left, far + depthM],
  ] as const;
  for (const [fromX, fromZ, toX, toZ] of strips) {
    const fade = brush.createLinearGradient(fromX, fromZ, toX, toZ);
    fade.addColorStop(0, COLORS.ground);
    fade.addColorStop(1, `${COLORS.ground}00`);
    brush.fillStyle = fade;
    brush.fillRect(left, far, right - left, -far + 10);
  }
}

/** Ziemia w stronę słońca jest jaśniejsza i cieplejsza, bo gracz patrzy pod światło. */
function paintSunSheen(brush: CanvasRenderingContext2D, { x, z }: GroundArea): void {
  const [sunX, , sunZ] = around(250, SPACE.slonce.kat_deg);
  const sheen = brush.createRadialGradient(sunX, sunZ, 20, sunX, sunZ, 330);
  sheen.addColorStop(0, 'rgba(255, 190, 130, 0.5)');
  sheen.addColorStop(0.55, 'rgba(255, 190, 140, 0.16)');
  sheen.addColorStop(1, 'rgba(255, 190, 140, 0)');
  brush.fillStyle = sheen;
  brush.fillRect(x[0], z[0], x[1] - x[0], z[1] - z[0]);
}

/** Kałuże odbijają niebo: blisko gracza wyższe i fioletowe, dalej niższe i różowe. */
function paintPuddles(brush: CanvasRenderingContext2D): void {
  const random = new SeededRandom(23);
  for (let i = 0; i < 46; i++) {
    const [x, z] = [random.between(-60, 66), random.between(-185, -20)];
    const isClose = z > -80;
    brush.save();
    brush.translate(x, z);
    brush.rotate(random.between(-0.4, 0.4));
    brush.beginPath();
    const [width, length] = [random.between(0.7, 2.6), random.between(0.4, 1.3)];
    for (let step = 0; step <= 14; step++) {
      const angle = (step / 14) * 2 * Math.PI;
      const reach = 1 + 0.22 * Math.sin(angle * 3 + i) + 0.1 * Math.sin(angle * 5 + 2 * i);
      brush.lineTo(Math.cos(angle) * width * reach, Math.sin(angle) * length * reach);
    }
    brush.fillStyle = isClose ? COLORS.puddleNear : COLORS.puddleFar;
    brush.globalAlpha = 0.75;
    brush.fill();
    brush.restore();
  }
}

/** Rysuje w układzie przesuniętym i obróconym tak samo jak bryły w `SolidBuilder.group`. */
function inFrame(brush: CanvasRenderingContext2D, [x, , z]: Point3, yawDeg: number, draw: () => void): void {
  brush.save();
  brush.translate(x, z);
  brush.rotate(-yawDeg * TURN);
  draw();
  brush.restore();
}
