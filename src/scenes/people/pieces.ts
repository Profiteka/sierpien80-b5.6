import type { BufferGeometry } from 'three';
import { type AddPart, bend, DETAILS, type Dye, FigureBuilder, type Ring } from './figureBuilder.ts';
import { PROPS } from './props.ts';
import type { Bone } from './skeleton.ts';

/** Budowa ciała: szerokość barków, talii i bioder względem przeciętnego mężczyzny. */
interface Build {
  shoulders: number;
  waist: number;
  hips: number;
}

const MAN: Build = { shoulders: 1, waist: 1, hips: 1 };
const WOMAN: Build = { shoulders: 0.88, waist: 0.83, hips: 1.05 };
/** Koszula pod marynarką jest węższa w barkach, żeby nie przebijała przez rękawy. */
const MAN_IN_COAT: Build = { ...MAN, shoulders: 0.92 };
const WOMAN_IN_COAT: Build = { ...WOMAN, shoulders: 0.81 };

const TORSO_BONES = bend('chest', 'pelvis', 1.07, 0.09);
/** Pod ubraniem i między nogami jest ciemniej. */
const LEG_SHADE = (_x: number, y: number) => 0.72 + 0.28 * Math.min(1, y / 0.9);

/** Tułów w koszuli, swetrze albo bluzce, od szyi do `hemM`. `loose` to luz ubrania w metrach. */
function torso(dye: Dye, { shoulders, waist, hips }: Build, hemM = 0.86, loose = 0): AddPart {
  const rings: Ring[] = [
    { y: 1.5, rx: 0.056, rz: 0.058, z: -0.004 },
    { y: 1.475, rx: 0.1 * shoulders, rz: 0.076, z: -0.006, fine: true },
    { y: 1.45, rx: 0.15 * shoulders, rz: 0.088, z: -0.006 },
    { y: 1.41, rx: 0.187 * shoulders, rz: 0.1, z: -0.002 },
    { y: 1.33, rx: 0.194 * shoulders, rz: 0.118, z: 0.008 },
    { y: 1.24, rx: 0.183 * shoulders, rz: 0.119, z: 0.01, fine: true },
    { y: 1.12, rx: 0.162 * waist, rz: 0.108 * waist, z: 0.004 },
    { y: 1.03, rx: 0.168 * ((waist + hips) / 2), rz: 0.112, z: 0 },
    { y: 0.94, rx: 0.178 * hips, rz: 0.122 * hips, z: -0.004 },
    { y: 0.86, rx: 0.172 * hips, rz: 0.12 * hips, z: -0.006 },
  ];
  return (figure) =>
    figure.surface(widen(rings, loose).filter(({ y }) => y >= hemM - 0.001), {
      sides: figure.detail.torso,
      dye,
      bones: TORSO_BONES,
      square: 2.5,
      shade: (_x, y) => 0.86 + 0.14 * Math.min(1, Math.max(0, (y - 0.86) / 0.4)),
    });
}

function widen(rings: readonly Ring[], byM: number): Ring[] {
  return rings.map((ring) => ({ ...ring, rx: ring.rx + byM, rz: ring.rz + byM }));
}

/**
 * Wierzchnie ubranie: marynarka, sweter na guziki albo płaszcz do `hemM`.
 * Z przodu rozchyla się o `gapDeg` w każdą stronę, a poniżej `buttonedM` jest zapięte.
 */
function coat(dye: Dye, { shoulders, waist, hips }: Build, hemM: number, gapDeg: number, buttonedM = 0): AddPart {
  const front = (y: number): readonly [number, number] => {
    const halfDeg = y > 1.45 ? gapDeg * 2.6 : y > buttonedM ? gapDeg : 0;
    return [halfDeg, 360 - halfDeg];
  };
  const rings = [
    { y: 1.505, rx: 0.07, rz: 0.07, z: -0.01 },
    { y: 1.47, rx: 0.125 * shoulders, rz: 0.09, z: -0.008 },
    { y: 1.42, rx: 0.2 * shoulders, rz: 0.113, z: -0.004 },
    { y: 1.33, rx: 0.212 * shoulders, rz: 0.134, z: 0.006 },
    { y: 1.12, rx: 0.186 * waist, rz: 0.13, z: 0.004 },
    { y: 1, rx: 0.19 * hips, rz: 0.135, z: 0, fine: true },
    { y: 0.88, rx: 0.202 * hips, rz: 0.144, z: -0.004 },
    ...(hemM < 0.8 ? [{ y: 0.72, rx: 0.212 * hips, rz: 0.16, z: 0 }, { y: hemM, rx: 0.226 * hips, rz: 0.178, z: 0 }] : [{ y: hemM, rx: 0.205 * hips, rz: 0.148, z: -0.004 }]),
  ].map((ring): Ring => ({ ...ring, arc: front(ring.y) }));
  return (figure) =>
    figure.surface(rings, { sides: figure.detail.torso, dye, bones: TORSO_BONES, square: 2.5, lined: figure.detail.fine && !buttonedM ? 1 : 0 });
}

/** Plisa z guzikami i dwie kieszenie na piersi bluzy roboczej. */
const jacketTrim: AddPart = (figure) => {
  if (!figure.detail.fine) {
    return;
  }
  const patch = (fromDeg: number, toDeg: number) => (y: number, rx: number, rz: number, z: number): Ring => ({
    y, rx: rx + 0.003, rz: rz + 0.003, z, arc: [fromDeg, toDeg],
  });
  const options = { sides: 1, dye: 'outer', bones: TORSO_BONES, square: 2.5, shade: () => 0.8 } as const;
  const placket = patch(-4, 4);
  figure.surface([placket(1.345, 0.21, 0.13, 0.005), placket(1.33, 0.212, 0.134, 0.006), placket(1.12, 0.186, 0.13, 0.004), placket(0.88, 0.202, 0.144, -0.004), placket(0.82, 0.205, 0.148, -0.004)], options);
  for (const [from, to] of [[24, 46], [-46, -24]]) {
    const pocket = patch(from, to);
    figure.surface([pocket(1.325, 0.212, 0.134, 0.006), pocket(1.22, 0.199, 0.132, 0.005)], options);
  }
};

/** Ręka w rękawie do `sleeveM`, dalej goła aż do dłoni. */
function arms(dye: Dye, { shoulders }: Build, sleeveM: number, loose = 0): AddPart {
  return (figure) => {
    for (const side of [-1, 1]) {
      const x = side * 0.185;
      const inset = side * (shoulders - 1) * 0.19;
      const bones = bend(side > 0 ? 'upperArmL' : 'upperArmR', side > 0 ? 'forearmL' : 'forearmR', 1.13, 0.05);
      // Bark opada w bok, więc górne przekroje są przesunięte w stronę szyi.
      const at = (y: number, radius: number, inwardsM = 0, fine = false): Ring => ({
        y, rx: radius, rz: radius * 1.08, x: x + inset - side * inwardsM, fine,
      });
      const whole = [
        at(1.452, 0.012, 0.05), at(1.438, 0.044, 0.03, true), at(1.4, 0.059, 0.012), at(1.33, 0.056, 0.002, true),
        at(1.24, 0.05), at(1.15, 0.045), at(1.09, 0.043), at(1, 0.038, 0, true), at(0.9, 0.031),
      ];
      const sleeve = whole.filter(({ y }) => y > sleeveM);
      const edge = whole.find(({ y }) => y <= sleeveM) ?? whole.at(-1)!;
      const cuff = { ...edge, y: Math.max(sleeveM, 0.875) };
      const sides = figure.detail.limb;
      const cloth = widen([...sleeve, cuff], loose + 0.003);
      figure.surface(cloth, { sides, dye, bones });
      if (figure.detail.fine) {
        // Wnętrze rękawa, bo z bliska byłoby przez nie widać na wylot.
        figure.surface([cloth.at(-1)!, { ...cuff, y: cuff.y + 0.004 }], { sides, dye, bones, shade: () => 0.6 });
      }
      if (sleeveM > 0.95) {
        const bare = [{ ...cuff }, ...whole.filter(({ y }) => y < sleeveM - 0.02)];
        figure.surface(bare, { sides, dye: 'skin', bones });
      }
      hand(figure, side, inset);
    }
  };
}

/** Dłoń zwrócona wnętrzem do ciała. Z bliska ma pięć palców, z daleka wystarcza jej obrys. */
function hand(figure: FigureBuilder, side: number, inset: number): void {
  const x = side * 0.185 + inset;
  const options = { dye: 'skin', bones: side > 0 ? 'forearmL' : 'forearmR' } as const;
  const at = (y: number, rx: number, rz: number, inwardsM = 0, z = 0): Ring => ({ y, rx, rz, x: x - side * inwardsM, z });
  const sides = Math.max(4, figure.detail.limb - 2);
  if (!figure.detail.fine) {
    figure.surface([at(0.9, 0.024, 0.028), at(0.8, 0.021, 0.045, 0.004, 0.008), at(0.715, 0, 0, 0.026, 0.014)], { sides, ...options });
    return;
  }
  figure.surface([at(0.9, 0.024, 0.028), at(0.855, 0.02, 0.038, 0, 0.003), at(0.82, 0.019, 0.044, 0.002, 0.007), at(0.79, 0.015, 0.042, 0.004, 0.008), at(0.783, 0, 0, 0.005, 0.008)], {
    sides, ...options,
  });
  // Od wskazującego do małego: miejsce w poprzek dłoni i długość.
  for (const [z, lengthM] of [[0.039, 0.068], [0.0185, 0.077], [-0.002, 0.071], [-0.0215, 0.055]]) {
    const joint = (share: number, radius: number, inwardsM: number) => at(0.796 - lengthM * share, radius, radius * 1.05, inwardsM, z);
    figure.surface([joint(0, 0.0098, 0.004), joint(0.5, 0.0092, 0.01), joint(0.9, 0.0074, 0.021), joint(1, 0, 0.025)], { sides: 5, ...options });
  }
  figure.surface([at(0.866, 0.013, 0.013, 0.002, 0.03), at(0.815, 0.0115, 0.0115, 0.01, 0.06), at(0.785, 0.0085, 0.0085, 0.017, 0.066), at(0.777, 0, 0, 0.019, 0.066)], {
    sides: 5, ...options,
  });
}

/** Spodnie do kostek i buty. */
function trousers(dye: Dye, { hips }: Build, loose = 0, topM = 1.02): AddPart {
  return (figure) => {
    const sides = figure.detail.limb;
    // Dolny brzeg leży tuż przy udach, więc przejście w nogawki jest prawie niewidoczne.
    const waistband: Ring[] = [
      { y: topM, rx: 0.17 * hips, rz: 0.116 * hips },
      { y: 0.93, rx: 0.183 * hips, rz: 0.127 * hips, z: -0.004 },
      { y: 0.86, rx: 0.181 * hips, rz: 0.117 * hips, z: -0.003 },
      { y: 0.785, rx: 0.176 * hips, rz: 0.1 * hips, z: -0.001 },
    ];
    figure.surface(widen(waistband, loose), {
      sides: figure.detail.torso,
      dye,
      bones: 'pelvis',
      square: 2.3,
      shade: LEG_SHADE,
    });
    for (const side of [-1, 1]) {
      const x = side * 0.09 * hips;
      const [thigh, shin]: Bone[] = side > 0 ? ['thighL', 'shinL'] : ['thighR', 'shinR'];
      const rings: Ring[] = [
        { y: 0.9, rx: 0.08, rz: 0.094, x },
        { y: 0.76, rx: 0.082, rz: 0.093, x, fine: true },
        { y: 0.6, rx: 0.07, rz: 0.077, x },
        { y: 0.5, rx: 0.064, rz: 0.071, x: x * 1.02 },
        { y: 0.38, rx: 0.062, rz: 0.069, x: x * 1.03, z: -0.004, fine: true },
        { y: 0.2, rx: 0.062, rz: 0.07, x: x * 1.05, z: -0.004 },
        { y: 0.075, rx: 0.066, rz: 0.08, x: x * 1.06, z: 0.004 },
      ];
      figure.surface(widen(rings, loose), { sides, dye, bones: bend(thigh, shin, 0.5, 0.06), shade: LEG_SHADE });
    }
  };
}

/** Gołe nogi pod spódnicą. */
function bareLegs(): AddPart {
  return (figure) => {
    for (const side of [-1, 1]) {
      const x = side * 0.085;
      const [thigh, shin]: Bone[] = side > 0 ? ['thighL', 'shinL'] : ['thighR', 'shinR'];
      const rings: Ring[] = [
        { y: 0.72, rx: 0.07, rz: 0.074, x },
        { y: 0.5, rx: 0.05, rz: 0.054, x },
        { y: 0.36, rx: 0.049, rz: 0.056, x, z: -0.012 },
        { y: 0.2, rx: 0.036, rz: 0.04, x, z: -0.006, fine: true },
        { y: 0.09, rx: 0.03, rz: 0.034, x },
      ];
      figure.surface(rings, { sides: figure.detail.limb, dye: 'skin', bones: bend(thigh, shin, 0.5, 0.05), shade: LEG_SHADE });
    }
  };
}

function shoes(size = 1): AddPart {
  return (figure) => {
    for (const side of [-1, 1]) {
      const x = side * 0.098;
      const rings: Ring[] = [
        { y: 0.115, rx: 0.036 * size, rz: 0.042 * size, x, z: 0 },
        { y: 0.075, rx: 0.042 * size, rz: 0.082 * size, x, z: 0.028 },
        { y: 0.035, rx: 0.047 * size, rz: 0.128 * size, x, z: 0.055, fine: true },
        { y: 0, rx: 0.048 * size, rz: 0.132 * size, x, z: 0.055 },
      ];
      figure.surface(rings, { sides: figure.detail.limb + 1, dye: 'shoes', bones: side > 0 ? 'shinL' : 'shinR', square: 2.4 });
    }
  };
}

/** Spódnica albo dół sukienki. Idzie za udami tym bardziej, im jest niżej. */
function skirt(dye: Dye, { waist, hips }: Build, hemM: number, flare: number): AddPart {
  const share = (y: number) => (1.06 - y) / (1.06 - hemM);
  const rings = [1.06, 1, 0.92, 0.82, 0.7, hemM].map(
    (y, index): Ring => ({
      y,
      rx: 0.137 * waist * (1.21 - 0.21 * waist) + 0.05 * hips * Math.min(1, share(y) * 4) + flare * share(y),
      rz: 0.1 * waist + 0.036 * hips * Math.min(1, share(y) * 4) + flare * 0.95 * share(y),
      fine: index === 1 || index === 4,
    }),
  );
  return (figure) =>
    figure.surface(rings, {
      sides: figure.detail.torso,
      dye,
      bones: (x, y) => ['pelvis', x > 0 ? 'thighL' : 'thighR', Math.min(0.75, Math.max(0, share(y)) * Math.min(1, Math.abs(x) / 0.1) * 0.8)],
      shade: (_x, y) => 0.8 + 0.2 * Math.min(1, Math.max(0, (y - hemM) / 0.3)),
    });
}

/** Ogrodniczki: karczek z przodu i szelki na koszuli. */
function bib(dye: Dye): AddPart {
  const front = (y: number, rx: number, rz: number, halfDeg: number): Ring => ({ y, rx, rz, z: 0.006, arc: [-halfDeg, halfDeg] });
  return (figure) => {
    const coarse = Math.max(2, Math.round(figure.detail.torso / 3));
    figure.surface([front(1.34, 0.2, 0.126, 36), front(1.2, 0.187, 0.126, 40), front(1, 0.18, 0.124, 60)], {
      sides: coarse, dye, bones: TORSO_BONES, square: 2.5,
    });
    if (!figure.detail.fine) {
      return;
    }
    for (const angle of [32, -32, 152, -152]) {
      const strap = (y: number, rx: number, rz: number): Ring => ({ y, rx, rz, arc: [angle - 7, angle + 7] });
      figure.surface([strap(1.472, 0.118, 0.09), strap(1.44, 0.168, 0.104), strap(1.4, 0.202, 0.114), strap(1.3, 0.206, 0.129), strap(1.05, 0.182, 0.124)], {
        sides: 1, dye, bones: TORSO_BONES, square: 2.5,
      });
    }
  };
}

/** Skórzany fartuch spawacza. */
const apron: AddPart = (figure) => {
  const ring = (y: number, rx: number, rz: number, halfDeg: number, z = 0.01): Ring => ({ y, rx, rz, z, arc: [-halfDeg, halfDeg] });
  figure.surface([ring(1.38, 0.2, 0.128, 30), ring(1.15, 0.195, 0.134, 52), ring(0.92, 0.2, 0.15, 62), ring(0.55, 0.21, 0.18, 56, 0.03)], {
    sides: Math.max(3, Math.round(figure.detail.torso / 2)), dye: 'accent', bones: bend('chest', 'pelvis', 1.02, 0.1), square: 2.4,
  });
};

/** Pasek w talii. */
function belt(rx: number, rz: number, y = 1.045): AddPart {
  return (figure) => {
    if (figure.detail.fine) {
      figure.surface([{ y: y + 0.02, rx, rz }, { y: y - 0.02, rx, rz }], { sides: figure.detail.torso, dye: 'accent', bones: 'pelvis', square: 2.4 });
    }
  };
}

/** Głowa bez rysów twarzy, z szyją. */
const head: AddPart = (figure) => {
  const { head: sides, limb } = figure.detail;
  figure.surface([{ y: 1.58, rx: 0.05, rz: 0.052, z: -0.008 }, { y: 1.47, rx: 0.054, rz: 0.056, z: -0.004 }], {
    sides: limb, dye: 'skin', bones: bend('head', 'chest', 1.51, 0.03), shade: () => 0.88,
  });
  figure.surface(HEAD_RINGS, { sides, dye: 'skin', bones: 'head', square: 2.1 });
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

/** Włosy okrywają głowę z góry i z tyłu. `endM` to ich dolny brzeg, `volume` puszystość. */
function hair(endM: number, volume: number, sideDeg: number): AddPart {
  const open = (deg: number) => [deg, 360 - deg] as const;
  const rings: Ring[] = [
    { y: 1.752 + volume * 0.8, rx: 0, rz: 0, z: -0.014, arc: open(0) },
    { y: 1.738 + volume * 0.6, rx: 0.042, rz: 0.05, z: -0.013, arc: open(0) },
    { y: 1.716, rx: 0.062 + volume, rz: 0.076 + volume, z: -0.013, arc: open(sideDeg * 0.42) },
    { y: 1.694, rx: 0.074 + volume, rz: 0.09 + volume, z: -0.012, arc: open(sideDeg * 0.8), fine: true },
    { y: 1.665, rx: 0.082 + volume, rz: 0.098 + volume, z: -0.012, arc: open(sideDeg * 0.95) },
    { y: 1.63, rx: 0.086 + volume, rz: 0.101 + volume, z: -0.012, arc: open(sideDeg) },
    { y: 1.585, rx: 0.084 + volume, rz: 0.098 + volume, z: -0.014, arc: open(sideDeg + 6) },
    { y: 1.54, rx: 0.074 + volume * 1.3, rz: 0.088 + volume, z: -0.018, arc: open(sideDeg + 14) },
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
const bun: AddPart = (figure) => {
  const at = (y: number, radius: number): Ring => ({ y, rx: radius, rz: radius * 0.9, z: -0.118 });
  figure.surface([at(1.712, 0), at(1.7, 0.03), at(1.67, 0.043), at(1.64, 0.03), at(1.628, 0)], {
    sides: Math.max(5, figure.detail.head / 2), dye: 'hair', bones: 'head',
  });
};

/** Chustka zawiązana pod brodą. */
const headscarf: AddPart = (figure) => {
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

const flatCap: AddPart = (figure) => {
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

const beret: AddPart = (figure) => {
  const lean = (y: number, rx: number, z: number, x: number): Ring => ({ y, rx, rz: rx * 1.08, z, x });
  figure.surface([lean(1.782, 0, -0.01, 0.024), lean(1.775, 0.065, -0.01, 0.022), lean(1.75, 0.112, -0.012, 0.016), lean(1.72, 0.108, -0.01, 0.006), lean(1.69, 0.08, -0.006, 0)], {
    sides: figure.detail.head, dye: 'hat', bones: 'head',
  });
};

/** Kask z daszkiem dookoła. */
const helmet: AddPart = (figure) => {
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
const weldingMask: AddPart = (figure) => {
  const plate = (y: number, rx: number, rz: number): Ring => ({ y, rx, rz, z: 0.012, arc: [-88, 88] });
  figure.surface([plate(1.77, 0.09, 0.098), plate(1.72, 0.116, 0.128), plate(1.58, 0.112, 0.132), plate(1.48, 0.07, 0.112)], {
    sides: Math.round(figure.detail.head / 2) + 1, dye: 'own', tint: '#4a4540', bones: 'head',
  });
  figure.box([0.1, 0.045, 0.01], [0, 1.65, 0.142], { dye: 'own', tint: '#1c2320', bones: 'head' });
};

/** Bardzo prosta postać do rysowania cienia: liczy się tylko obrys. */
const shadowBody: AddPart = (figure) => {
  const at = (y: number, rx: number, rz: number, x = 0): Ring => ({ y, rx, rz, x });
  figure.surface([at(1.47, 0.09, 0.08), at(1.36, 0.2, 0.12), at(0.86, 0.17, 0.12)], { sides: 4, dye: 'own', bones: TORSO_BONES });
  figure.surface([at(1.8, 0.05, 0.05), at(1.68, 0.13, 0.14), at(1.5, 0.05, 0.05)], { sides: 5, dye: 'own', bones: 'head' });
  for (const side of [-1, 1]) {
    const [upperArm, forearm, thigh, shin]: Bone[] =
      side > 0 ? ['upperArmL', 'forearmL', 'thighL', 'shinL'] : ['upperArmR', 'forearmR', 'thighR', 'shinR'];
    const arm = side * 0.185;
    const leg = side * 0.095;
    figure.surface([at(1.42, 0.05, 0.06, arm), at(1.13, 0.05, 0.05, arm), at(0.73, 0.04, 0.05, arm)], {
      sides: 3, dye: 'own', bones: bend(upperArm, forearm, 1.13, 0.05),
    });
    figure.surface([at(0.92, 0.09, 0.09, leg), at(0.5, 0.07, 0.07, leg), at(0, 0.06, 0.1, leg)], {
      sides: 3, dye: 'own', bones: bend(thigh, shin, 0.5, 0.05),
    });
  }
};

/** Człowiek widziany z daleka: rusza rękami i nogami, ale każda część ma tylko kilka ścian. */
function plainBody(isInSkirt: boolean): AddPart {
  const at = (y: number, rx: number, rz: number, x = 0): Ring => ({ y, rx, rz, x });
  const [shoulders, waist] = isInSkirt ? [0.175, 0.145] : [0.2, 0.175];
  return (figure) => {
    figure.surface([at(1.5, 0.06, 0.06), at(1.41, shoulders, 0.12), at(1.08, waist, 0.12), at(0.84, 0.18, 0.13)], {
      sides: 4, dye: 'outer', bones: TORSO_BONES, square: 2.5,
    });
    if (isInSkirt) {
      figure.surface([at(0.98, 0.165, 0.12), at(0.48, 0.23, 0.19)], { sides: 5, dye: 'bottom', bones: 'pelvis' });
    }
    figure.surface([at(1.74, 0, 0), at(1.65, 0.082, 0.1), at(1.48, 0.052, 0.06)], { sides: 5, dye: 'skin', bones: 'head' });
    figure.surface([at(1.82, 0, 0), at(1.77, 0.1, 0.12), at(1.69, 0.128, 0.155)], { sides: 5, dye: 'hat', bones: 'head' });
    for (const side of [-1, 1]) {
      const [upperArm, forearm, thigh, shin]: Bone[] =
        side > 0 ? ['upperArmL', 'forearmL', 'thighL', 'shinL'] : ['upperArmR', 'forearmR', 'thighR', 'shinR'];
      const [arm, leg] = [side * (shoulders - 0.01), side * 0.095];
      figure.surface([at(1.43, 0.055, 0.06, arm), at(1.13, 0.05, 0.055, arm), at(0.76, 0.038, 0.05, arm)], {
        sides: 3, dye: 'outer', bones: bend(upperArm, forearm, 1.13, 0.05),
      });
      const legs = isInSkirt
        ? [at(0.55, 0.055, 0.06, leg), at(0, 0.045, 0.1, leg)]
        : [at(0.9, 0.088, 0.1, leg), at(0.5, 0.068, 0.076, leg), at(0, 0.066, 0.11, leg)];
      figure.surface(legs, {
        sides: 3, dye: isInSkirt ? 'skin' : 'bottom', bones: isInSkirt ? shin : bend(thigh, shin, 0.5, 0.06), shade: LEG_SHADE,
      });
    }
  };
}

/** Człowiek widziany z prawie dwustu metrów: tylko sylwetka i to, co ma na głowie. */
const farBody: AddPart = (figure) => {
  figure.surface([{ y: 1.5, rx: 0.2, rz: 0.16 }, { y: 0, rx: 0.15, rz: 0.14 }], {
    sides: 4, dye: 'top', bones: 'chest', shade: (_x, y) => (y > 1 ? 1 : 0.45),
  });
  figure.surface([{ y: 1.8, rx: 0, rz: 0 }, { y: 1.62, rx: 0.17, rz: 0.17 }, { y: 1.45, rx: 0, rz: 0 }], {
    sides: 4, dye: 'hat', bones: 'chest',
  });
};

/** Koszula wpuszczona w spodnie kończy się tuż pod paskiem. */
const TUCKED_M = 1.03;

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

  kask: [head, hair(1.55, -0.002, 78), helmet],
  maska: [head, helmet, weldingMask],
  beret: [head, hair(1.55, 0.002, 76), beret],
  kaszkiet: [head, hair(1.54, 0.001, 76), flatCap],
  chustka: [head, headscarf],
  wlosy_krotkie: [head, hair(1.53, 0.004, 74)],
  wlosy_dluzsze: [head, hair(1.49, 0.013, 70)],
  wlosy_bob: [head, hair(1.49, 0.02, 60)],
  wlosy_dlugie: [head, hair(1.4, 0.016, 58)],
  kok: [head, hair(1.53, 0.008, 72), bun],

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
