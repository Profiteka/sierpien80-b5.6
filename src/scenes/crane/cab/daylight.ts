import { type BufferGeometry, Color, Vector3 } from 'three';
import { mix, smooth } from '../../../curves.ts';
import type { Point2 } from '../../solidBuilder.ts';
import { TOWARDS_SUN } from '../yard/sun.ts';
import { type Pane, ROOF_PANE, WALL_PANES } from './plan.ts';

/** Barwa tego, co widać za szybą: niebo w górze, różowy horyzont i ziemia w dole. */
const OUTSIDE = { up: new Color('#a9a3cf'), level: new Color('#f3bda6'), down: new Color('#b2938f') } as const;
const SUN = new Color('#ffb878').multiplyScalar(1.15);
/** Światło odbite od ścian kabiny. Przy podłodze jest go mniej. */
const BOUNCED = new Color('#b9a3a6').multiplyScalar(0.3);
const FLOOR_SHADE = 0.45;
/** Oczy przyzwyczajają się do półmroku, więc wnętrze jest jaśniejsze, niż wynika z samego rachunku. */
const EXPOSURE = 1.8;

/** Kawałek szyby: środek, kierunek do wnętrza kabiny i pole. */
interface Opening {
  middle: Vector3;
  inwards: Vector3;
  areaM2: number;
}

const PANES = [...WALL_PANES, ROOF_PANE];
const OPENINGS = PANES.flatMap(splitPane);

/** Osie płaszczyzny prostopadłej do promieni słońca. Szyby i punkty rzutujemy na nią, żeby sprawdzić, co się zasłania. */
const TOWARDS = new Vector3(...TOWARDS_SUN).normalize();
const ACROSS = new Vector3(0, 1, 0).cross(TOWARDS).normalize();
const ALONG = TOWARDS.clone().cross(ACROSS);
const SUNNY_OUTLINES = PANES.map((pane) => pane.map((corner) => seenFromSun(new Vector3(...corner))));
/** Brzeg plamy słońca jest rozmyty na tyle, żeby nie było widać trójkątów. */
const SUN_BLUR_M = 0.07;
const NEARBY = [-SUN_BLUR_M, 0, SUN_BLUR_M].flatMap((x) => [-SUN_BLUR_M, 0, SUN_BLUR_M].map((y): Point2 => [x, y]));

/**
 * Mnoży kolory wierzchołków przez światło świtu, które wpada przez szyby: przez okna widać kawałek nieba,
 * a słońce kładzie na ścianach ciepłe plamy. Kabina i słońce stoją w miejscu, więc wystarczy policzyć to raz.
 */
export function bakeDaylight(shape: BufferGeometry): void {
  const [position, normal, color] = ['position', 'normal', 'color'].map((name) => shape.getAttribute(name));
  const known = new Map<string, Color>();
  const [place, facing] = [new Vector3(), new Vector3()];
  for (let i = 0; i < position.count; i++) {
    place.fromBufferAttribute(position, i);
    facing.fromBufferAttribute(normal, i);
    // Sąsiednie trójkąty mają wspólne narożniki.
    const key = [place.x, place.y, place.z, facing.x, facing.y, facing.z].map((value) => Math.round(value * 500)).join();
    let light = known.get(key);
    if (!light) {
      light = lightOn(place, facing);
      known.set(key, light);
    }
    color.setXYZ(i, color.getX(i) * light.r, color.getY(i) * light.g, color.getZ(i) * light.b);
  }
}

function lightOn(place: Vector3, facing: Vector3): Color {
  const light = BOUNCED.clone();
  const [away, view] = [new Vector3(), new Color()];
  for (const { middle, inwards, areaM2 } of OPENINGS) {
    away.subVectors(middle, place);
    const facingIt = facing.dot(away);
    const crossingIt = -inwards.dot(away);
    if (facingIt > 0 && crossingIt > 0) {
      // Bez dodatku punkt tuż przy szybie dostałby nieskończenie dużo światła.
      const distance2 = away.lengthSq() + 0.03;
      const share = (facingIt * crossingIt * areaM2) / (Math.PI * distance2 * distance2);
      light.add(colorOutside(away.divideScalar(Math.sqrt(distance2)), view).multiplyScalar(share));
    }
  }
  light.multiplyScalar(mix(FLOOR_SHADE, 1, smooth(0, 0.75, place.y)));
  const sunny = facing.dot(TOWARDS);
  if (sunny > 0) {
    light.add(view.copy(SUN).multiplyScalar(sunny * sunShare(place)));
  }
  return light.multiplyScalar(EXPOSURE);
}

function colorOutside(direction: Vector3, target: Color): Color {
  const { up, level, down } = OUTSIDE;
  return direction.y > 0
    ? target.lerpColors(level, up, Math.min(1, direction.y * 2))
    : target.lerpColors(level, down, Math.min(1, -direction.y * 4));
}

/** Jaka część okolicy punktu widzi słońce przez którąś szybę. */
function sunShare(place: Vector3): number {
  const [x, y] = seenFromSun(place);
  const lit = NEARBY.filter(([dx, dy]) => SUNNY_OUTLINES.some((outline) => isInside(outline, x + dx, y + dy)));
  return lit.length / NEARBY.length;
}

function seenFromSun(place: Vector3): Point2 {
  return [place.dot(ACROSS), place.dot(ALONG)];
}

/** Czy punkt leży w wypukłym wielokącie: po tej samej stronie każdej krawędzi. */
function isInside(outline: readonly Point2[], x: number, y: number): boolean {
  let side = 0;
  return outline.every(([fromX, fromY], i) => {
    const [toX, toY] = outline[(i + 1) % outline.length];
    const turn = Math.sign((toX - fromX) * (y - fromY) - (toY - fromY) * (x - fromX));
    side ||= turn;
    return turn === side;
  });
}

function splitPane(pane: Pane): Opening[] {
  const corners = pane.map((corner) => new Vector3(...corner));
  const middle = corners.reduce((sum, corner) => sum.add(corner), new Vector3()).divideScalar(corners.length);
  return corners.flatMap((corner, i) => splitTriangle([middle, corner, corners[(i + 1) % corners.length]]));
}

/** Cztery mniejsze trójkąty z jednego. */
function splitTriangle([a, b, c]: readonly [Vector3, Vector3, Vector3]): Opening[] {
  const half = (from: Vector3, to: Vector3) => from.clone().add(to).multiplyScalar(0.5);
  const [ab, bc, ca] = [half(a, b), half(b, c), half(c, a)];
  return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]].map(([p, q, r]) => {
    const inwards = q.clone().sub(p).cross(r.clone().sub(p));
    const areaM2 = inwards.length() / 2;
    return { middle: p.clone().add(q).add(r).divideScalar(3), inwards: inwards.normalize(), areaM2 };
  });
}
