import { type AddPart, bend, bendAt, type Dye, type FigureBuilder, type Ring } from './figureBuilder.ts';
import type { Bone } from './skeleton.ts';

/** Budowa ciała: szerokość barków, talii i bioder względem przeciętnego mężczyzny. */
interface Build {
  shoulders: number;
  waist: number;
  hips: number;
}

export const MAN: Build = { shoulders: 1, waist: 1, hips: 1 };
export const WOMAN: Build = { shoulders: 0.88, waist: 0.83, hips: 1.05 };
/** Koszula pod marynarką jest węższa w barkach, żeby nie przebijała przez rękawy. */
export const MAN_IN_COAT: Build = { ...MAN, shoulders: 0.92 };
export const WOMAN_IN_COAT: Build = { ...WOMAN, shoulders: 0.81 };
/** Koszula wpuszczona w spodnie kończy się tuż pod paskiem. */
export const TUCKED_M = 1.03;

export const TORSO_BONES = bend('chest', 'pelvis', 1.07, 0.09);
/** Wierzchnie ubranie. Jego dół idzie trochę za udami, bo inaczej przy każdym kroku wychodziłyby przed nie kolana. */
const COAT_BONES = (x: number, y: number) =>
  y > 0.98
    ? bendAt('chest', 'pelvis', 1.07, 0.09, y)
    : (['pelvis', x > 0 ? 'thighL' : 'thighR', Math.min(0.75, (0.98 - y) * 3.6 * Math.min(1, Math.abs(x) / 0.08))] as const);
/** Pod ubraniem i między nogami jest ciemniej. */
export const LEG_SHADE = (_x: number, y: number) => 0.72 + 0.28 * Math.min(1, y / 0.9);

/** Tułów w koszuli, swetrze albo bluzce, od szyi do `hemM`. `loose` to luz ubrania w metrach. */
export function torso(dye: Dye, { shoulders, waist, hips }: Build, hemM = 0.86, loose = 0): AddPart {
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
export function coat(dye: Dye, { shoulders, waist, hips }: Build, hemM: number, gapDeg: number, buttonedM = 0): AddPart {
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
    ...(hemM < 0.7 ? [{ y: 0.72, rx: 0.212 * hips, rz: 0.16, z: 0 }, { y: hemM, rx: 0.226 * hips, rz: 0.178, z: 0 }] : [{ y: hemM, rx: 0.205 * hips, rz: 0.148, z: -0.004 }]),
  ].map((ring): Ring => ({ ...ring, arc: front(ring.y) }));
  return (figure) =>
    figure.surface(rings, { sides: figure.detail.torso, dye, bones: COAT_BONES, square: 2.5, lined: figure.detail.fine && !buttonedM ? 1 : 0 });
}

/** Plisa z guzikami i dwie kieszenie na piersi bluzy roboczej. */
export const jacketTrim: AddPart = (figure) => {
  if (!figure.detail.fine) {
    return;
  }
  const patch = (fromDeg: number, toDeg: number) => (y: number, rx: number, rz: number, z: number): Ring => ({
    y, rx: rx + 0.003, rz: rz + 0.003, z, arc: [fromDeg, toDeg],
  });
  const options = { sides: 1, dye: 'outer', bones: COAT_BONES, square: 2.5, shade: () => 0.8 } as const;
  const placket = patch(-4, 4);
  figure.surface([placket(1.345, 0.21, 0.13, 0.005), placket(1.33, 0.212, 0.134, 0.006), placket(1.12, 0.186, 0.13, 0.004), placket(0.88, 0.202, 0.144, -0.004), placket(0.82, 0.205, 0.148, -0.004)], options);
  for (const [from, to] of [[24, 46], [-46, -24]]) {
    const pocket = patch(from, to);
    figure.surface([pocket(1.325, 0.212, 0.134, 0.006), pocket(1.22, 0.199, 0.132, 0.005)], options);
  }
};

/** Ręka w rękawie do `sleeveM`, dalej goła aż do dłoni. */
export function arms(dye: Dye, { shoulders }: Build, sleeveM: number, loose = 0): AddPart {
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

/** Dłoń zwrócona wnętrzem do ciała. Z bliska ma pięć palców, które się zginają, z daleka wystarcza jej obrys. */
function hand(figure: FigureBuilder, side: number, inset: number): void {
  const x = side * 0.185 + inset;
  const [forearm, palm, fingers, tips]: Bone[] =
    side > 0 ? ['forearmL', 'handL', 'fingersL', 'fingertipsL'] : ['forearmR', 'handR', 'fingersR', 'fingertipsR'];
  const wrist = bend(forearm, palm, 0.872, 0.015);
  const at = (y: number, rx: number, rz: number, inwardsM = 0, z = 0): Ring => ({ y, rx, rz, x: x - side * inwardsM, z });
  const sides = Math.max(4, figure.detail.limb - 2);
  if (!figure.detail.fine) {
    figure.surface([at(0.9, 0.024, 0.028), at(0.8, 0.021, 0.045, 0.004, 0.008), at(0.715, 0, 0, 0.026, 0.014)], { sides, dye: 'skin', bones: wrist });
    return;
  }
  figure.surface([at(0.9, 0.024, 0.028), at(0.855, 0.02, 0.038, 0, 0.003), at(0.82, 0.019, 0.044, 0.002, 0.007), at(0.79, 0.015, 0.042, 0.004, 0.008), at(0.783, 0, 0, 0.005, 0.008)], {
    sides, dye: 'skin', bones: wrist,
  });
  // Od wskazującego do małego: miejsce w poprzek dłoni i długość.
  for (const [z, lengthM] of [[0.039, 0.068], [0.0185, 0.077], [-0.002, 0.071], [-0.0215, 0.055]]) {
    const joint = (share: number, radius: number, inwardsM: number) => at(0.796 - lengthM * share, radius, radius * 1.05, inwardsM, z);
    figure.surface([joint(0, 0.0098, 0.004), joint(0.2, 0.0097, 0.006), joint(0.46, 0.0095, 0.009), joint(0.68, 0.0088, 0.012), joint(0.92, 0.0072, 0.015), joint(1, 0, 0.017)], {
      sides: 5, dye: 'skin', bones: (_x, y) => (y > 0.79 ? [palm, fingers, 0.5] : bendAt(fingers, tips, 0.764, 0.008, y)),
    });
  }
  figure.surface([at(0.866, 0.013, 0.013, 0.002, 0.03), at(0.815, 0.0115, 0.0115, 0.01, 0.06), at(0.785, 0.0085, 0.0085, 0.017, 0.066), at(0.777, 0, 0, 0.019, 0.066)], {
    sides: 5, dye: 'skin', bones: palm,
  });
}

/** Spodnie do kostek i buty. */
export function trousers(dye: Dye, { hips }: Build, loose = 0, topM = 1.02): AddPart {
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
export function bareLegs(): AddPart {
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

export function shoes(size = 1): AddPart {
  return (figure) => {
    for (const side of [-1, 1]) {
      const x = side * 0.098;
      const rings: Ring[] = [
        { y: 0.115, rx: 0.036 * size, rz: 0.042 * size, x, z: 0 },
        { y: 0.075, rx: 0.042 * size, rz: 0.082 * size, x, z: 0.028 },
        { y: 0.035, rx: 0.047 * size, rz: 0.128 * size, x, z: 0.055, fine: true },
        { y: 0, rx: 0.048 * size, rz: 0.132 * size, x, z: 0.055 },
      ];
      figure.surface(rings, { sides: figure.detail.limb + 1, dye: 'shoes', bones: side > 0 ? 'footL' : 'footR', square: 2.4 });
    }
  };
}

/** Spódnica albo dół sukienki. Idzie za udami tym bardziej, im jest niżej. */
export function skirt(dye: Dye, { waist, hips }: Build, hemM: number, flare: number): AddPart {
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
export function bib(dye: Dye): AddPart {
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
export const apron: AddPart = (figure) => {
  const ring = (y: number, rx: number, rz: number, halfDeg: number, z = 0.01): Ring => ({ y, rx, rz, z, arc: [-halfDeg, halfDeg] });
  figure.surface([ring(1.38, 0.2, 0.128, 30), ring(1.15, 0.195, 0.134, 52), ring(0.92, 0.2, 0.15, 62), ring(0.55, 0.21, 0.18, 56, 0.03)], {
    sides: Math.max(3, Math.round(figure.detail.torso / 2)), dye: 'accent', bones: bend('chest', 'pelvis', 1.02, 0.1), square: 2.4,
  });
};

/** Pasek w talii. */
export function belt(rx: number, rz: number, y = 1.045): AddPart {
  return (figure) => {
    if (figure.detail.fine) {
      figure.surface([{ y: y + 0.02, rx, rz }, { y: y - 0.02, rx, rz }], { sides: figure.detail.torso, dye: 'accent', bones: 'pelvis', square: 2.4 });
    }
  };
}
