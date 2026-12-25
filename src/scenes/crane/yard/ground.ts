import { Mesh, MeshBasicMaterial } from '@iwsdk/core';
import { SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';
import { FAR_M, SHORE_CORNER, SHORE_END } from './shore.ts';

/** Ląd poza malowanym środkiem leży odrobinę niżej, żeby obie powierzchnie nie migotały. */
const OUTER_GROUND_M = -0.12;

/** Ląd z nabrzeżem i drugi brzeg. Kolory są gotowe, bez światła, tak jak na malowanej ziemi. */
export function createOuterGround(): Mesh {
  const { ground, quay, farShore } = COLORS;
  const { nabrzeze } = SPACE;
  const solid = new SolidBuilder();
  solid.slab(
    [[-FAR_M, FAR_M], SHORE_END, SHORE_CORNER, [nabrzeze.bok_x_m, -FAR_M], [-FAR_M, -FAR_M]],
    OUTER_GROUND_M,
    3,
    ground,
  );
  const [cornerX, cornerZ] = SHORE_CORNER;
  for (const [x, z] of [SHORE_END, [nabrzeze.bok_x_m, -FAR_M]] as const) {
    solid.beam([cornerX, 0, cornerZ], [x, 0, z], 1.5, quay);
  }
  // Płaski drugi brzeg z kominami i zbiornikami, prawie w kolorze mgły.
  for (const [angle, width, height] of [
    [-22, 260, 12], [-34, 120, 20], [-41, 60, 34], [-52, 200, 13], [-63, 90, 24], [-74, 240, 12], [-90, 300, 14],
  ]) {
    const [x, , z] = around(760, angle);
    solid.box([width, height, 20], [x, height / 2 - 2, z], farShore, angle);
  }
  for (const [angle, height] of [[-37, 62], [-38.2, 54], [-57, 66], [-68, 58]]) {
    const [x, , z] = around(758, angle);
    solid.rod([x, 0, z], [x, height, z], 4, farShore, 8);
  }
  return new Mesh(solid.buildGeometry(), new MeshBasicMaterial({ vertexColors: true }));
}

/** Tory żurawia gracza i żurawia przy hali. */
export function addRails(solid: SolidBuilder): void {
  const { rail } = COLORS;
  const { drugi_zuraw: other } = SPACE;
  for (const x of [-7.5, 7.5]) {
    solid.box([0.2, 0.26, 86], [x, 0.13, 8], rail);
  }
  solid.group(around(other.promien_m, other.kat_deg), other.obrot_deg, () => {
    for (const x of [-7, 7]) {
      solid.box([0.2, 0.26, 34], [x, 0.13, 0], rail);
    }
  });
}
