import { type AddPart, bend, type Ring } from './figureBuilder.ts';

/** Głowa bez rysów twarzy, z szyją. */
export const head: AddPart = (figure) => {
  const { head: sides, limb } = figure.detail;
  figure.surface([{ y: 1.58, rx: 0.05, rz: 0.052, z: -0.008 }, { y: 1.47, rx: 0.054, rz: 0.056, z: -0.004 }], {
    sides: limb, dye: 'skin', bones: bend('head', 'chest', 1.51, 0.03), shade: () => 0.88,
  });
  figure.surface(HEAD_RINGS, { sides, dye: 'skin', bones: 'head', square: 2.1 });
  if (figure.detail.fine) {
    for (const side of [-1, 1]) {
      const ear = (y: number, rx: number, rz: number): Ring => ({ y, rx, rz, x: side * 0.078, z: -0.008 - (1.6 - y) * 0.15 });
      figure.surface([ear(1.63, 0, 0), ear(1.618, 0.009, 0.015), ear(1.592, 0.01, 0.014), ear(1.566, 0, 0)], { sides: 6, dye: 'skin', bones: 'head', shade: () => 0.9 });
    }
  }
};

const HEAD_RINGS: readonly Ring[] = [
  { y: 1.738, rx: 0, rz: 0, z: -0.012 },
  { y: 1.73, rx: 0.034, rz: 0.042, z: -0.011, fine: true },
  { y: 1.708, rx: 0.058, rz: 0.072, z: -0.009 },
  { y: 1.67, rx: 0.073, rz: 0.091, z: -0.005, fine: true },
  { y: 1.632, rx: 0.077, rz: 0.095, z: -0.002 },
  { y: 1.59, rx: 0.073, rz: 0.089, z: 0.003, fine: true },
  { y: 1.555, rx: 0.063, rz: 0.077, z: 0.011 },
  { y: 1.524, rx: 0.044, rz: 0.053, z: 0.023 },
  { y: 1.51, rx: 0, rz: 0, z: 0.026 },
];

/** Krótkie włosy omijają uszy i schodzą na kark: o tyle stopni dalej do tyłu zaczyna się ich dolna część. */
export const BEHIND_EARS_DEG = 38;

/** Włosy okrywają głowę z góry i z tyłu. `endM` to ich dolny brzeg, `volume` puszystość. */
export function hair(endM: number, volume: number, sideDeg: number, lowerDeg = 0): AddPart {
  const open = (deg: number) => [deg, 360 - deg] as const;
  const rings: Ring[] = [
    { y: 1.752 + volume * 0.8, rx: 0, rz: 0, z: -0.014, arc: open(0) },
    { y: 1.738 + volume * 0.6, rx: 0.042, rz: 0.05, z: -0.013, arc: open(0) },
    { y: 1.716, rx: 0.062 + volume, rz: 0.076 + volume, z: -0.013, arc: open(sideDeg * 0.42) },
    { y: 1.694, rx: 0.074 + volume, rz: 0.09 + volume, z: -0.012, arc: open(sideDeg * 0.8), fine: true },
    { y: 1.665, rx: 0.082 + volume, rz: 0.098 + volume, z: -0.012, arc: open(sideDeg * 0.95) },
    { y: 1.63, rx: 0.086 + volume, rz: 0.101 + volume, z: -0.012, arc: open(sideDeg) },
    { y: 1.585, rx: 0.084 + volume, rz: 0.098 + volume, z: -0.014, arc: open(sideDeg + 6 + lowerDeg) },
    { y: 1.54, rx: 0.074 + volume * 1.3, rz: 0.088 + volume, z: -0.018, arc: open(sideDeg + 14 + lowerDeg) },
    { y: 1.5, rx: 0.074 + volume * 1.4, rz: 0.084 + volume, z: -0.022, arc: open(sideDeg + 22), fine: true },
    { y: 1.43, rx: 0.08 + volume, rz: 0.07 + volume, z: -0.045, arc: open(sideDeg + 34) },
  ];
  return (figure) => {
    const options = { dye: 'hair', bones: 'head', square: 2.1 } as const;
    const { head: sides, fine } = figure.detail;
    figure.surface(rings.filter(({ y }) => y >= endM), { sides, tuck: 0.08 / (0.086 + volume), lined: fine ? 2 : 1, ...options });
    // Włosy nad czołem przylegają do głowy, bo z dołu byłoby widać szparę.
    const fringe = { arc: [-48, 48] } as const;
    figure.surface([{ ...rings[1], ...fringe }, { y: 1.719, rx: 0.053, rz: 0.066, z: -0.009, ...fringe }], { sides: fine ? 6 : 3, ...options });
  };
}

/** Kok z tyłu głowy. */
export const bun: AddPart = (figure) => {
  const at = (y: number, radius: number): Ring => ({ y, rx: radius, rz: radius * 0.9, z: -0.118 });
  figure.surface([at(1.712, 0), at(1.7, 0.03), at(1.67, 0.043), at(1.64, 0.03), at(1.628, 0)], {
    sides: Math.max(5, figure.detail.head / 2), dye: 'hair', bones: 'head',
  });
};

/** Chustka zawiązana pod brodą. */
export const headscarf: AddPart = (figure) => {
  const open = (deg: number) => [deg, 360 - deg] as const;
  figure.surface(
    [
      { y: 1.76, rx: 0, rz: 0, z: -0.014, arc: open(0) },
      { y: 1.742, rx: 0.048, rz: 0.058, z: -0.013, arc: open(0) },
      { y: 1.705, rx: 0.076, rz: 0.094, z: -0.012, arc: open(20) },
      { y: 1.65, rx: 0.092, rz: 0.11, z: -0.011, arc: open(40) },
      { y: 1.59, rx: 0.09, rz: 0.108, z: -0.01, arc: open(44) },
      { y: 1.54, rx: 0.076, rz: 0.094, z: 0, arc: open(34) },
      { y: 1.5, rx: 0.068, rz: 0.08, z: 0.004, arc: open(8) },
      { y: 1.47, rx: 0.1, rz: 0.088, z: -0.012, arc: open(6), fine: true },
    ],
    { sides: figure.detail.head, dye: 'hat', bones: 'head', square: 2.1 },
  );
};

export const flatCap: AddPart = (figure) => {
  const { head: sides } = figure.detail;
  figure.surface(
    [
      { y: 1.772, rx: 0, rz: 0, z: 0 },
      { y: 1.766, rx: 0.062, rz: 0.075, z: 0.004 },
      { y: 1.738, rx: 0.1, rz: 0.12, z: 0.008 },
      { y: 1.7, rx: 0.092, rz: 0.112, z: -0.002 },
    ],
    { sides, dye: 'hat', bones: 'head' },
  );
  const peak = { sides: Math.round(sides / 2), dye: 'hat', bones: 'head' } as const;
  const edge: Ring = { y: 1.696, rx: 0.09, rz: 0.165, z: 0.012, arc: [-52, 52] };
  figure.surface([{ y: 1.716, rx: 0.08, rz: 0.1, z: 0.012, arc: [-60, 60] }, edge], { ...peak, shade: () => 0.8 });
  if (figure.detail.fine) {
    // Spód daszka i czapki, bo siedzący gracz patrzy na nie z dołu.
    figure.surface([edge, { y: 1.702, rx: 0.07, rz: 0.085, z: -0.004, arc: [-60, 60] }], { ...peak, shade: () => 0.55 });
    figure.surface([{ y: 1.7, rx: 0.092, rz: 0.112, z: -0.002 }, { y: 1.703, rx: 0.06, rz: 0.075, z: -0.009 }], { ...peak, sides, shade: () => 0.55 });
  }
};

export const beret: AddPart = (figure) => {
  const lean = (y: number, rx: number, z: number, x: number): Ring => ({ y, rx, rz: rx * 1.08, z, x });
  figure.surface([lean(1.782, 0, -0.01, 0.024), lean(1.775, 0.065, -0.01, 0.022), lean(1.75, 0.112, -0.012, 0.016), lean(1.72, 0.108, -0.01, 0.006), lean(1.69, 0.08, -0.006, 0)], {
    sides: figure.detail.head, dye: 'hat', bones: 'head',
  });
};

/** Kask z daszkiem dookoła. */
export const helmet: AddPart = (figure) => {
  const { head: sides } = figure.detail;
  figure.surface(
    [
      { y: 1.822, rx: 0, rz: 0, z: -0.004 },
      { y: 1.815, rx: 0.05, rz: 0.06, z: -0.004, fine: true },
      { y: 1.79, rx: 0.088, rz: 0.105, z: -0.004 },
      { y: 1.75, rx: 0.108, rz: 0.13, z: -0.004 },
      { y: 1.705, rx: 0.112, rz: 0.136, z: -0.002 },
    ],
    { sides, dye: 'hat', bones: 'head' },
  );
  const brim: Ring = { y: 1.694, rx: 0.13, rz: 0.17, z: 0.012 };
  figure.surface([{ y: 1.71, rx: 0.111, rz: 0.134, z: 0 }, brim], { sides, dye: 'hat', bones: 'head', shade: () => 0.86 });
  if (figure.detail.fine) {
    // Spód daszka, bo siedzący gracz patrzy na kask z dołu.
    figure.surface([brim, { y: 1.701, rx: 0.052, rz: 0.066, z: -0.006 }], { sides, dye: 'hat', bones: 'head', shade: () => 0.55 });
    // Podłużne przetłoczenie od czoła do karku.
    const ridge = (y: number, rx: number, rz: number): Ring => ({ y, rx, rz, z: -0.004 });
    figure.surface([ridge(1.831, 0.008, 0.045), ridge(1.822, 0.017, 0.08), ridge(1.796, 0.02, 0.112), ridge(1.755, 0.018, 0.133), ridge(1.725, 0.012, 0.135)], {
      sides: 8, dye: 'hat', bones: 'head',
    });
  }
};

/** Maska spawalnicza zasłania twarz. */
export const weldingMask: AddPart = (figure) => {
  const plate = (y: number, rx: number, rz: number): Ring => ({ y, rx, rz, z: 0.012, arc: [-88, 88] });
  figure.surface([plate(1.77, 0.09, 0.098), plate(1.72, 0.116, 0.128), plate(1.58, 0.112, 0.132), plate(1.48, 0.07, 0.112)], {
    sides: Math.round(figure.detail.head / 2) + 1, dye: 'own', tint: '#4a4540', bones: 'head',
  });
  figure.box([0.1, 0.045, 0.01], [0, 1.65, 0.142], { dye: 'own', tint: '#1c2320', bones: 'head' });
};
