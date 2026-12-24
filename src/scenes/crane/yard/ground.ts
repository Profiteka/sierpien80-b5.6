import type { Point2, SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';

const FAR_M = 900;

/** Ląd z ukośnym nabrzeżem, woda, droga do bramy, szyny żurawia i drugi brzeg. */
export function addGround(solid: SolidBuilder): void {
  const { ground, yard, road, rail, water, farShore } = COLORS;
  const { nabrzeze: quay, brama: gate, plac: yardPlace } = SPACE;

  // Nabrzeże jest prostopadłe do pochylni, a za halami skręca i biegnie w stronę bramy.
  const shore = (alongM: number): Point2 => {
    const [x, , z] = around(quay.od_osi_m, quay.kat_deg);
    const [dx, , dz] = around(1, quay.kat_deg - 90);
    return [x + dx * alongM, z + dz * alongM];
  };
  const [startX] = shore(0);
  const cornerAlongM = (quay.bok_x_m - startX) / (shore(1)[0] - startX);
  const corner = shore(cornerAlongM);
  const end = shore(FAR_M);

  solid
    .slab([[-FAR_M, FAR_M], end, corner, [quay.bok_x_m, -FAR_M], [-FAR_M, -FAR_M]], 0, 3, ground)
    .box([3 * FAR_M, 1, 3 * FAR_M], [0, -2.5, 0], water)
    .beam([corner[0], 0.2, corner[1]], [end[0], 0.2, end[1]], 1.4, yard)
    .beam([corner[0], 0.2, corner[1]], [quay.bok_x_m, 0.2, -FAR_M], 1.4, yard);

  solid
    .box([15, 0.2, -gate.z_m - 62], [0, 0.02, (gate.z_m - 26) / 2], road)
    .box([92, 0.4, 46], [0, 0.2, gate.z_m + 24], yard);
  for (const x of [-7.5, 7.5]) {
    solid.box([0.5, 0.3, 150], [x, 0.12, 0], rail);
  }
  solid.group(around(yardPlace.promien_m, yardPlace.kat_deg), yardPlace.kat_deg, () => {
    solid.box([34, 0.2, 30], [0, 0.01, -4], yard);
  });

  // Płaski drugi brzeg, prawie w kolorze mgły.
  for (const [angle, width, height] of [[-24, 260, 12], [-34, 120, 22], [-41, 60, 40], [-52, 200, 14], [-63, 90, 26], [-74, 240, 12]]) {
    const [x, , z] = around(760, angle);
    solid.box([width, height, 20], [x, height / 2 - 2, z], farShore, angle);
  }
}

/** Odblask słońca na wodzie: jasne pasy, coraz szersze w stronę horyzontu, jak na R2. */
export function addGlitter(solid: SolidBuilder): void {
  const { slonce: sun, nabrzeze: quay } = SPACE;
  for (let i = 0; i < 26; i++) {
    const distance = quay.od_osi_m + 14 + i * i * 0.95;
    // Im dalej, tym mniej dokładna jest głębia obrazu. Bez odstępu od wody odległe pasy by migotały.
    const lift = 0.05 + distance ** 2 / 400_000;
    const wobble = Math.sin(i * 2.4);
    const width = (7 + 5 * wobble) * (1 + i * 0.05);
    const [x, , z] = around(distance, sun.kat_deg + wobble * (120 / distance));
    solid.box([width, 0.06, 0.8 + i * 0.12], [x, -2 + lift, z], COLORS.glitter, sun.kat_deg);
  }
}
