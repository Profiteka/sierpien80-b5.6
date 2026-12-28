import type { AddPart, FigureBuilder, Ring, SurfaceOptions } from './figureBuilder.ts';

/**
 * Narzędzia i rzeczy noszone. Kość `prop` trzyma je w punkcie zero, a trzonek biegnie wzdłuż osi Y.
 * To, co zwisa z dłoni, jest przywiązane do przedramienia.
 */
const WOOD = '#a5794f';
const IRON = '#565d63';
const DARK = '#33383b';

type Look = Pick<SurfaceOptions, 'bones' | 'tint'>;

/** Pionowy walec od `topM` do `bottomM`. */
function tube(figure: FigureBuilder, topM: number, bottomM: number, radiusM: number, { bones, tint }: Look, x = 0, z = 0): void {
  const ring = (y: number, radius = radiusM): Ring => ({ y, rx: radius, rz: radius, x, z });
  figure.surface([ring(topM, 0), ring(topM), ring(bottomM), ring(bottomM, 0)], {
    sides: figure.detail.fine ? 8 : 4,
    dye: 'own',
    bones,
    ...(tint && { tint }),
  });
}

function block(tint: string, size: [number, number, number], center: [number, number, number], bones: SurfaceOptions['bones'] = 'prop'): AddPart {
  return (figure) => figure.box(size, center, { dye: 'own', tint, bones });
}

function shaft(topM: number, bottomM: number, radiusM: number, tint: string): AddPart {
  return (figure) => tube(figure, topM, bottomM, radiusM, { bones: 'prop', tint });
}

const CHISEL: AddPart = (figure) => tube(figure, 0.86, 0.62, 0.012, { bones: 'forearmL', tint: IRON }, 0.17, 0.03);

/** Siatka na zakupy: w środku widać zawiniątko i bochenek. */
const NET_BAG: AddPart = (figure) => {
  const [x, z] = [-0.205, 0.02];
  tube(figure, 0.8, 0.66, 0.006, { bones: 'forearmR', tint: '#c9b48c' }, x, z);
  const at = (y: number, radius: number): Ring => ({ y, rx: radius * 0.72, rz: radius, x, z });
  figure.surface([at(0.68, 0.012), at(0.61, 0.07), at(0.52, 0.12), at(0.43, 0.115), at(0.385, 0.05), at(0.38, 0)], {
    sides: figure.detail.limb + 1,
    dye: 'own',
    tint: '#b9a074',
    bones: 'forearmR',
  });
};

const HANDBAG: AddPart = (figure) => {
  figure
    .box([0.075, 0.2, 0.28], [-0.205, 0.55, 0.02], { dye: 'accent', bones: 'forearmR' })
    .box([0.012, 0.14, 0.012], [-0.205, 0.71, 0.1], { dye: 'accent', bones: 'forearmR' })
    .box([0.012, 0.14, 0.012], [-0.205, 0.71, -0.06], { dye: 'accent', bones: 'forearmR' });
};

const BOUQUET: AddPart = (figure) => {
  const paper = (y: number, radius: number): Ring => ({ y, rx: radius, rz: radius });
  const sides = figure.detail.fine ? 9 : 5;
  figure.surface([paper(0.24, 0.105), paper(0, 0.03), paper(-0.1, 0.022)], { sides, dye: 'own', tint: '#e9e4d6', bones: 'prop' });
  for (const [index, tint] of ['#c23a34', '#f1ece0', '#e3a53a', '#c94f6d', '#f1ece0', '#c23a34', '#e0b23f'].entries()) {
    const [angle, reach] = [index * 1.05, index === 6 ? 0 : 0.066];
    const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    const at = (y: number, radius: number): Ring => ({ y, rx: radius, rz: radius, x, z });
    figure.surface([at(0.315, 0), at(0.295, 0.036), at(0.255, 0.042), at(0.225, 0)], { sides: 5, dye: 'own', tint, bones: 'prop' });
  }
};

/** Kartka z odezwą. Szerokość mieści się między prętami bramy, a dłuższy bok wskazuje osobę, która po nią sięga. */
const SHEET = { width: 0.132, length: 0.2, thickness: 0.0015 } as const;
const PAPER = '#f6f2e8';

/** Szare kreski w miejscu tekstu: z żadnej odległości nie da się ich przeczytać. */
const UNREADABLE_LINES: AddPart = (figure) => {
  for (let row = 0; row < 6; row++) {
    const z = (row - 2.5) * 0.028;
    figure.box([SHEET.width * 0.74, 0.001, 0.007], [0, SHEET.thickness, z], { dye: 'own', tint: '#a9a4ad', bones: 'prop' });
  }
};

/** Plik kilku kartek ułożonych niedbale. Po obrocie o pół koła wygląda tak samo, więc może zmieniać właściciela. */
const LEAFLETS: AddPart = (figure) => {
  for (const [layer, yawDeg] of [6, -4, 9, -7, 1].entries()) {
    figure.box([SHEET.width, 0.0026, SHEET.length], [0, (layer - 2) * 0.0032, 0], { dye: 'own', tint: PAPER, bones: 'prop' }, yawDeg);
  }
};

export const PROPS = {
  mlot_duzy: [shaft(0.93, -0.06, 0.017, WOOD), block(IRON, [0.08, 0.08, 0.22], [0, 0.9, 0])],
  mlot: [shaft(0.33, -0.05, 0.014, WOOD), block(IRON, [0.045, 0.045, 0.14], [0, 0.31, 0])],
  przecinak: [shaft(0.24, -0.05, 0.013, WOOD), block(IRON, [0.05, 0.045, 0.11], [0, 0.23, 0]), CHISEL],
  spawanie: [shaft(0.13, -0.08, 0.022, DARK), shaft(0.42, 0.13, 0.006, '#d8d2c4')],
  szlifowanie: [
    block('#3f6b86', [0.11, 0.1, 0.34], [0, 0.04, 0.02]),
    (figure) => {
      const disc = (y: number, radius: number): Ring => ({ y, rx: radius, rz: radius, z: 0.16 });
      figure.surface([disc(0, 0), disc(0, 0.11), disc(-0.02, 0.11), disc(-0.02, 0)], { sides: figure.detail.limb + 2, dye: 'own', tint: DARK, bones: 'prop' });
    },
  ],
  zamiatanie: [shaft(1.32, -0.08, 0.014, WOOD), block('#8a6a3c', [0.42, 0.15, 0.07], [0, 1.36, 0])],
  plan: [block('#dfe7ee', [0.66, 0.008, 0.46], [0, 0, 0])],
  belka: [
    block('#a5503a', [0.12, 2.7, 0.018], [0, -0.1, -0.055]),
    block('#a5503a', [0.12, 2.7, 0.018], [0, -0.1, 0.055]),
    block('#8f3d2c', [0.018, 2.7, 0.11], [0, -0.1, 0]),
  ],
  skrzynka: [block('#9a7552', [0.5, 0.28, 0.34], [0, 0.1, 0]), block('#7d5c3e', [0.52, 0.05, 0.36], [0, 0.18, 0])],
  wozek: [
    block('#d39a35', [0.8, 0.07, 1.25], [0, 0.42, 1.25]),
    block('#4f6076', [0.66, 0.4, 0.8], [0, 0.66, 1.3]),
    block(IRON, [0.035, 0.6, 0.035], [0.24, 0.68, 0.6]),
    block(IRON, [0.035, 0.6, 0.035], [-0.24, 0.68, 0.6]),
    block(IRON, [0.56, 0.035, 0.035], [0, 0.95, 0.52]),
    ...[-0.43, 0.43].flatMap((x) => [0.85, 1.65].map((z) => block(DARK, [0.08, 0.36, 0.36], [x, 0.18, z]))),
  ],
  /** Białe rękawice sygnalisty. */
  rekawice: [
    (figure) => {
      for (const side of [-1, 1]) {
        const at = (y: number, rx: number, rz: number): Ring => ({ y, rx, rz, x: side * 0.185 });
        figure.surface([at(1, 0.055, 0.06), at(0.9, 0.05, 0.056), at(0.8, 0.045, 0.066), at(0.7, 0.03, 0.05), at(0.68, 0, 0)], {
          sides: figure.detail.limb + 1, dye: 'own', tint: '#f6f2e8', bones: side > 0 ? 'forearmL' : 'forearmR',
        });
      }
    },
  ],
  kartka: [block(PAPER, [SHEET.width, SHEET.thickness, SHEET.length], [0, 0, 0]), UNREADABLE_LINES],
  kartki: [LEAFLETS],
  siatka: [NET_BAG],
  torebka: [HANDBAG],
  bukiet: [BOUQUET],
  /** Paczka z jedzeniem: papier i sznurek. Szerokość mieści się między prętami bramy. */
  paczka: [
    block('#b98d5c', [0.15, 0.11, 0.21], [0, 0, 0]),
    block('#e6d3ae', [0.154, 0.114, 0.012], [0, 0, 0]),
    block('#e6d3ae', [0.012, 0.114, 0.214], [0, 0, 0]),
  ],
} as const satisfies Record<string, readonly AddPart[]>;
