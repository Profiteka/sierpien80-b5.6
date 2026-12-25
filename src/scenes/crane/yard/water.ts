import { BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial } from '@iwsdk/core';
import { SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';
import { FAR_M } from './shore.ts';
import { EYES_ABOVE_GROUND_M } from './sun.ts';

const LEVEL_M = -2;
const { slonce: SUN, nabrzeze: QUAY } = SPACE;

/** Kąty widoczne z kabiny ponad nabrzeżem. */
const ANGLES = { from: 20, to: -150, steps: 68 } as const;
const RINGS = 26;

/** Woda odbija niebo i słońce. Gracz nie zmienia miejsca, więc odbicia można policzyć raz, dla jego oczu. */
export function createWater(): Mesh {
  const vertices: number[] = [];
  const colors: number[] = [];
  const corner = (ring: number, step: number): void => {
    const distance = 40 * (FAR_M / 40) ** (ring / RINGS);
    const angle = ANGLES.from + ((ANGLES.to - ANGLES.from) * step) / ANGLES.steps;
    vertices.push(...around(distance, angle, LEVEL_M));
    waterColor(distance, angle).toArray(colors, colors.length);
  };
  for (let ring = 0; ring < RINGS; ring++) {
    for (let step = 0; step < ANGLES.steps; step++) {
      for (const [far, side] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) {
        corner(ring + far, step + side);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  return new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
}

/** Bliżej widać głębię, a dalej odbicie nieba znad horyzontu. Pod słońcem woda się złoci. */
function waterColor(distanceM: number, angleDeg: number): Color {
  const flatness = Math.min(1, distanceM / (14 * EYES_ABOVE_GROUND_M));
  const color = new Color(COLORS.waterDeep).lerp(new Color(COLORS.haze), 0.15 + 0.75 * flatness);
  const glow = Math.exp(-(((angleDeg - SUN.kat_deg) / 9) ** 2)) * (0.25 + 0.55 * flatness);
  return color.lerp(new Color(COLORS.glitter), glow);
}

/** Odblask słońca na falach: jasne pasy, coraz szersze w stronę horyzontu, jak na R2. */
export function createGlitter(): Mesh {
  const solid = new SolidBuilder();
  for (let i = 0; i < 44; i++) {
    const distance = QUAY.od_osi_m + 8 + i * 4 + i * i * 0.28;
    // Im dalej, tym mniej dokładna jest głębia obrazu. Bez odstępu od wody odległe pasy by migotały.
    const lift = 0.06 + distance ** 2 / 400_000;
    const wobble = Math.sin(i * 2.4) + 0.5 * Math.sin(i * 5.1);
    const width = (6 + 4 * Math.sin(i * 1.7)) * (0.8 + i * 0.045);
    const [x, , z] = around(distance, SUN.kat_deg + wobble * (150 / distance));
    solid.box([width, 0.05, 0.5 + i * 0.09], [x, LEVEL_M + lift, z], COLORS.glitter, SUN.kat_deg);
  }
  return new Mesh(solid.buildGeometry(), new MeshBasicMaterial({ color: COLORS.glitter, toneMapped: false }));
}
