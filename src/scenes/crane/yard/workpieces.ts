import scena1 from '../../../../content/scena1.json' with { type: 'json' };
import type { SolidBuilder } from '../../solidBuilder.ts';
import { COLORS } from '../palette.ts';
import { stationFacing, WORKPIECE_HALF_M } from '../people/choreography.ts';

type AddWorkpiece = (solid: SolidBuilder, isRed: boolean) => void;

/** Rzeczy na środku stanowisk, przy których pracują ludzie. Wymiary zgadzają się z `WORKPIECE_HALF_M`. */
const WORKPIECES: Record<string, AddWorkpiece> = {
  /** Blacha z żebrami na kozłach. */
  plyta: (solid, isRed) => {
    const { primer, hullTop, primerDark, wood } = COLORS;
    const [halfX, halfZ] = WORKPIECE_HALF_M.plyta;
    for (const x of [-1.15, 1.15]) {
      solid.box([0.22, 0.6, 2 * halfZ - 0.2], [x, 0.3, 0], wood);
    }
    solid.box([2 * halfX, 0.1, 2 * halfZ], [0, 0.65, 0], isRed ? primer : hullTop);
    for (const x of [-1.05, -0.35, 0.35, 1.05]) {
      solid.box([0.07, 0.2, 2 * halfZ - 0.5], [x, 0.8, 0], primerDark);
    }
  },
  /** Kawałek burty z wręgami, ułożony na belkach. */
  burta: (solid, isRed) => {
    const { primer, hullTop, primerDark, wood } = COLORS;
    const [halfX, halfZ] = WORKPIECE_HALF_M.burta;
    solid.box([2 * halfX, 0.2, 0.24], [0, 0.1, -0.5], wood).box([2 * halfX, 0.2, 0.24], [0, 0.1, 0.5], wood);
    const skin = isRed ? hullTop : primer;
    solid.prism([[-halfX, 0.2], [halfX, 0.2], [halfX, 0.32], [-halfX, 0.32]], 2 * halfZ, [0, 0, -halfZ], skin);
    for (const side of [-1, 1]) {
      solid.box([2 * halfX, 0.34, 0.07], [0, 0.48, side * (halfZ - 0.05)], skin);
    }
    for (const x of [-1.3, -0.65, 0, 0.65, 1.3]) {
      solid.box([0.07, 0.26, 2 * halfZ - 0.2], [x, 0.44, 0], primerDark);
    }
  },
  /** Kształtowniki na przekładkach. */
  belki: (solid, isRed) => {
    const { primer, hullTop, wood, primerDark } = COLORS;
    const [halfX, halfZ] = WORKPIECE_HALF_M.belki;
    for (const x of [-1.2, 1.2]) {
      solid.box([0.24, 0.42, 2 * halfZ], [x, 0.21, 0], wood);
    }
    for (const [index, z] of [-0.4, 0, 0.4].entries()) {
      const color = index === 1 ? primerDark : isRed ? primer : hullTop;
      solid.box([2 * halfX, 0.05, 0.28], [0, 0.445, z], color).box([2 * halfX, 0.24, 0.05], [0, 0.58, z], color).box([2 * halfX, 0.05, 0.28], [0, 0.72, z], color);
    }
  },
};

/** Stawia rzeczy, nad którymi pracują ludzie, a przy spawaczach spawarkę. */
export function addWorkpieces(solid: SolidBuilder): void {
  scena1.ludzie.stanowiska.forEach((station, index) => {
    const addWorkpiece = WORKPIECES[station.przedmiot];
    if (!addWorkpiece) {
      return; // Na rusztowaniu ludzie pracują przy samym kadłubie.
    }
    solid.group([station.x_m, 0, station.z_m], (stationFacing(station) * 180) / Math.PI, () => {
      addWorkpiece(solid, index % 3 !== 1);
      if (station.zajecia.includes('spawanie')) {
        addWelder(solid);
      }
    });
  });
}

/** Spawarka na kółkach, jak na R9. */
function addWelder(solid: SolidBuilder): void {
  const { support, steel, rubber } = COLORS;
  const x = WORKPIECE_HALF_M.burta[0] + 2.1;
  solid
    .box([1, 0.8, 0.7], [x, 0.65, -0.6], support)
    .box([0.8, 0.08, 0.5], [x, 1.09, -0.6], steel)
    .rod([x - 0.32, 0.2, -1], [x - 0.32, 0.2, -0.2], 0.2, rubber, 10)
    .rod([x + 0.32, 0.2, -1], [x + 0.32, 0.2, -0.2], 0.2, rubber, 10);
}
