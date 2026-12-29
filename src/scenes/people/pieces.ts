import type { BufferGeometry } from 'three';
import {
  apron,
  arms,
  bareLegs,
  belt,
  bib,
  coat,
  jacketTrim,
  MAN,
  MAN_IN_COAT,
  shoes,
  skirt,
  torso,
  trousers,
  TUCKED_M,
  WOMAN,
  WOMAN_IN_COAT,
} from './clothes.ts';
import { farBody, plainBody, shadowBody } from './distantBodies.ts';
import { type AddPart, DETAILS, FigureBuilder } from './figureBuilder.ts';
import { BEHIND_EARS_DEG, beret, bun, flatCap, hair, head, headscarf, helmet, weldingMask } from './heads.ts';
import { PROPS } from './props.ts';

/** Części, z których składa się człowiek: ubranie na tułów i nogi, głowa z tym, co na niej, i trzymane rzeczy. */
const PIECES = {
  ...PROPS,

  /** Ogrodniczki na koszuli z podwiniętymi rękawami, jak na R6. */
  ogrodniczki: [torso('top', MAN, TUCKED_M), arms('top', MAN, 1.12, 0.006), trousers('bottom', MAN, 0.008, 1.06), bib('bottom'), shoes(1.08)],
  bluza_robocza: [torso('top', MAN_IN_COAT, 1.3), coat('outer', MAN, 0.82, 12, 1.4), jacketTrim, arms('outer', MAN, 0.86, 0.01), trousers('bottom', MAN, 0.008), shoes(1.08)],
  koszula_robocza: [torso('top', MAN, TUCKED_M, 0.008), arms('top', MAN, 1.16, 0.01), trousers('bottom', MAN, 0.006, 1.04), belt(0.186, 0.13), shoes(1.08)],
  fartuch: [torso('top', MAN, TUCKED_M), arms('top', MAN, 0.86, 0.01), trousers('bottom', MAN, 0.008), apron, shoes(1.08)],

  marynarka: [torso('top', MAN_IN_COAT, TUCKED_M), coat('outer', MAN, 0.79, 11), arms('outer', MAN, 0.88, 0.009), trousers('bottom', MAN), shoes()],
  koszula: [torso('top', MAN, TUCKED_M, 0.004), arms('top', MAN, 1.14, 0.006), trousers('bottom', MAN, 0, 1.04), belt(0.18, 0.125), shoes()],
  sweter: [torso('top', MAN, 0.86, 0.012), arms('top', MAN, 0.87, 0.012), trousers('bottom', MAN), shoes()],
  kamizelka: [torso('top', MAN_IN_COAT, TUCKED_M), coat('outer', MAN, 0.92, 13), arms('top', MAN, 0.87, 0.006), trousers('bottom', MAN), shoes()],

  sukienka: [torso('top', WOMAN, 1.03), arms('top', WOMAN, 1.24, 0.01), skirt('top', WOMAN, 0.5, 0.075), belt(0.152, 0.108), bareLegs(), shoes(0.88)],
  spodnica: [torso('top', WOMAN, 0.94, 0.004), arms('top', WOMAN, 1.17, 0.008), skirt('bottom', WOMAN, 0.52, 0.05), bareLegs(), shoes(0.88)],
  kardigan: [torso('top', WOMAN_IN_COAT), coat('outer', WOMAN, 0.8, 16), arms('outer', WOMAN, 0.88, 0.008), skirt('bottom', WOMAN, 0.42, 0.05), bareLegs(), shoes(0.9)],
  plaszcz: [torso('top', WOMAN_IN_COAT), coat('outer', WOMAN, 0.5, 5), arms('outer', WOMAN, 0.88, 0.01), belt(0.176, 0.14, 1.08), bareLegs(), shoes(0.9)],

  kask: [head, hair(1.54, -0.002, 78, BEHIND_EARS_DEG), helmet],
  maska: [head, helmet, weldingMask],
  beret: [head, hair(1.54, 0.002, 76, BEHIND_EARS_DEG), beret],
  kaszkiet: [head, hair(1.54, 0.001, 76, BEHIND_EARS_DEG), flatCap],
  chustka: [head, headscarf],
  wlosy_krotkie: [head, hair(1.53, 0.004, 74, BEHIND_EARS_DEG)],
  wlosy_dluzsze: [head, hair(1.49, 0.013, 70)],
  wlosy_bob: [head, hair(1.49, 0.02, 60)],
  wlosy_dlugie: [head, hair(1.4, 0.016, 58)],
  kok: [head, hair(1.53, 0.008, 72, BEHIND_EARS_DEG), bun],

  cien: [shadowBody],
  z_daleka: [plainBody(false)],
  z_daleka_spodnica: [plainBody(true)],
  z_bardzo_daleka: [farBody],
} as const satisfies Record<string, readonly AddPart[]>;

export type PieceName = keyof typeof PIECES;

export function buildPiece(name: PieceName, detail: keyof typeof DETAILS): BufferGeometry {
  const figure = new FigureBuilder(DETAILS[detail]);
  PIECES[name].forEach((add) => add(figure));
  return figure.build();
}
