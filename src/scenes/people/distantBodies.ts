import { LEG_SHADE, TORSO_BONES } from './clothes.ts';
import { type AddPart, bend, bendAt, type Ring } from './figureBuilder.ts';
import type { Bone } from './skeleton.ts';

/** Noga w jednym kawałku, od biodra do podeszwy: zgina się w kolanie i w kostce. */
function wholeLeg(side: number) {
  const [thigh, shin, foot]: Bone[] = side > 0 ? ['thighL', 'shinL', 'footL'] : ['thighR', 'shinR', 'footR'];
  return (_x: number, y: number) => (y > 0.25 ? bendAt(thigh, shin, 0.5, 0.06, y) : bendAt(shin, foot, 0.08, 0.05, y));
}

/** Bardzo prosta postać do rysowania cienia: liczy się tylko obrys. */
export const shadowBody: AddPart = (figure) => {
  const at = (y: number, rx: number, rz: number, x = 0): Ring => ({ y, rx, rz, x });
  figure.surface([at(1.47, 0.09, 0.08), at(1.36, 0.2, 0.12), at(0.86, 0.17, 0.12)], { sides: 4, dye: 'own', bones: TORSO_BONES });
  figure.surface([at(1.8, 0.05, 0.05), at(1.68, 0.13, 0.14), at(1.5, 0.05, 0.05)], { sides: 5, dye: 'own', bones: 'head' });
  for (const side of [-1, 1]) {
    const [upperArm, forearm]: Bone[] = side > 0 ? ['upperArmL', 'forearmL'] : ['upperArmR', 'forearmR'];
    const arm = side * 0.185;
    const leg = side * 0.095;
    figure.surface([at(1.42, 0.05, 0.06, arm), at(1.13, 0.05, 0.05, arm), at(0.73, 0.04, 0.05, arm)], {
      sides: 3, dye: 'own', bones: bend(upperArm, forearm, 1.13, 0.05),
    });
    figure.surface([at(0.92, 0.09, 0.09, leg), at(0.5, 0.07, 0.07, leg), at(0, 0.06, 0.1, leg)], {
      sides: 3, dye: 'own', bones: wholeLeg(side),
    });
  }
};

/** Człowiek widziany z daleka: rusza rękami i nogami, ale każda część ma tylko kilka ścian. */
export function plainBody(isInSkirt: boolean): AddPart {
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
      const [upperArm, forearm]: Bone[] = side > 0 ? ['upperArmL', 'forearmL'] : ['upperArmR', 'forearmR'];
      const [arm, leg] = [side * (shoulders - 0.01), side * 0.095];
      figure.surface([at(1.43, 0.055, 0.06, arm), at(1.13, 0.05, 0.055, arm), at(0.76, 0.038, 0.05, arm)], {
        sides: 3, dye: 'outer', bones: bend(upperArm, forearm, 1.13, 0.05),
      });
      const legs = isInSkirt
        ? [at(0.55, 0.055, 0.06, leg), at(0, 0.045, 0.1, leg)]
        : [at(0.9, 0.088, 0.1, leg), at(0.5, 0.068, 0.076, leg), at(0, 0.066, 0.11, leg)];
      figure.surface(legs, {
        sides: 3, dye: isInSkirt ? 'skin' : 'bottom', bones: wholeLeg(side), shade: LEG_SHADE,
      });
    }
  };
}

/** Człowiek widziany z prawie dwustu metrów: tylko sylwetka i to, co ma na głowie. */
export const farBody: AddPart = (figure) => {
  figure.surface([{ y: 1.5, rx: 0.2, rz: 0.16 }, { y: 0, rx: 0.15, rz: 0.14 }], {
    sides: 4, dye: 'top', bones: 'chest', shade: (_x, y) => (y > 1 ? 1 : 0.45),
  });
  figure.surface([{ y: 1.8, rx: 0, rz: 0 }, { y: 1.62, rx: 0.17, rz: 0.17 }, { y: 1.45, rx: 0, rz: 0 }], {
    sides: 4, dye: 'hat', bones: 'chest',
  });
};
