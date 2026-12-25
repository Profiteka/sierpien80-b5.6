import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
} from '@iwsdk/core';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Point3 } from '../../solidBuilder.ts';

/** Ruchome części postaci. Numery odczytuje program cieniujący w `crowdMaterial.ts`. */
export const LIMB = { body: 0, leftLeg: 1, rightLeg: 2, leftArm: 3, rightArm: 4, tool: 5 } as const;
/** Skąd część bierze kolor: własny, kombinezonu albo kasku danej osoby. */
const DYE = { own: 0, suit: 1, helmet: 2 } as const;

/** Wysokości stawów w metrach. Postać ma 1,75 m i patrzy w stronę +Z. */
export const HIP_M = 0.88;
export const SHOULDER_M = 1.4;

const SKIN = '#d9a889';

/**
 * Stoczniowiec według R6 i R9: kombinezon, kask i gładka głowa bez rysów twarzy.
 * Kask i barki są trochę za duże, bo gracz ogląda ludzi z wysokości trzydziestu metrów.
 */
export function createFigure(): BufferGeometry {
  const parts = [
    part(new BoxGeometry(0.44, 0.64, 0.28), [0, 1.13, 0], LIMB.body, DYE.suit, '#d9d9d9', '#ffffff'),
    part(new BoxGeometry(0.2, 0.2, 0.2), [0, 1.55, 0.01], LIMB.body, DYE.own, SKIN),
    part(new CylinderGeometry(0.09, 0.18, 0.15, 7, 1, true), [0, 1.71, 0], LIMB.body, DYE.helmet, '#ffffff'),
    part(new CircleGeometry(0.09, 7).rotateX(-Math.PI / 2), [0, 1.785, 0], LIMB.body, DYE.helmet, '#ffffff'),
    part(new CircleGeometry(0.22, 7).rotateX(-Math.PI / 2), [0, 1.65, 0.03], LIMB.body, DYE.helmet, '#cfcfcf'),
    part(new BoxGeometry(0.06, 0.8, 0.06), [0.29, 0.5, 0.05], LIMB.tool, DYE.own, '#8a6a48'),
    part(new BoxGeometry(0.3, 0.14, 0.14), [0.29, 0.12, 0.05], LIMB.tool, DYE.own, '#4a4f55'),
  ];
  for (const side of [-1, 1]) {
    const [leg, arm] = side < 0 ? [LIMB.leftLeg, LIMB.leftArm] : [LIMB.rightLeg, LIMB.rightArm];
    parts.push(
      part(new BoxGeometry(0.17, 0.86, 0.2), [side * 0.11, 0.43, 0], leg, DYE.suit, '#6f6a68', '#dedede'),
      part(new BoxGeometry(0.13, 0.56, 0.16), [side * 0.29, 1.15, 0], arm, DYE.suit, '#dcdcdc', '#f4f4f4'),
      part(new BoxGeometry(0.12, 0.12, 0.13), [side * 0.29, 0.83, 0], arm, DYE.own, SKIN),
    );
  }
  return mergeGeometries(parts);
}

/** Uproszczona postać do tłumu na placu przy bramie: z ponad 180 m widać tylko sylwetkę i kask. */
export function createDistantFigure(): BufferGeometry {
  return mergeGeometries([
    part(new CylinderGeometry(0.27, 0.2, 1.5, 4, 1, true), [0, 0.75, 0], LIMB.body, DYE.suit, '#8f8a8c', '#ffffff'),
    part(new ConeGeometry(0.24, 0.34, 4), [0, 1.62, 0], LIMB.body, DYE.helmet, '#ffffff'),
  ]);
}

/**
 * Sylwetka cienia na ziemi: X w poprzek, Z wzdłuż cienia, liczone we wzroście postaci.
 * Nogi rozszerzają się w kroku, na końcu jest głowa w kasku.
 */
export function createShadowFigure(): BufferGeometry {
  const outline = [
    [-0.16, 0], [0.16, 0],
    [-0.2, 0.5], [0.2, 0.5],
    [-0.3, 0.6], [0.3, 0.6],
    [-0.27, 0.8], [0.27, 0.8],
    [-0.14, 0.86], [0.14, 0.86],
    [-0.17, 0.93], [0.17, 0.93],
    [-0.06, 1], [0.06, 1],
  ];
  const vertices: number[] = [];
  for (let i = 0; i + 3 < outline.length; i += 2) {
    for (const corner of [i, i + 2, i + 1, i + 1, i + 2, i + 3]) {
      vertices.push(outline[corner][0], 0, outline[corner][1]);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3));
  return geometry;
}

/** Część postaci. Przy podanych dwóch kolorach dół ma pierwszy, a góra drugi. */
function part(
  shape: BufferGeometry,
  center: Point3,
  limb: number,
  dye: number,
  lowColor: string,
  highColor = lowColor,
): BufferGeometry {
  const geometry = shape.translate(...center);
  geometry.deleteAttribute('uv');
  const position = geometry.getAttribute('position');
  const [low, high] = [new Color(lowColor), new Color(highColor)];
  const colors = new Float32Array(position.count * 3);
  const kinds = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    (position.getY(i) > center[1] ? high : low).toArray(colors, i * 3);
    kinds.set([limb, dye], i * 2);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setAttribute('kind', new BufferAttribute(kinds, 2));
  return geometry;
}
