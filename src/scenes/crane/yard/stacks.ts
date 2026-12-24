import type { SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { COLORS } from '../palette.ts';
import { around } from './polar.ts';

/** Stosy blach i sekcji na placu składowym. Miejsce pod ładunkiem jest wolne. */
export function addStacks(solid: SolidBuilder): void {
  const { plac: yard } = SPACE;
  const { primer, primerDark, support } = COLORS;
  solid.group(around(yard.promien_m, yard.kat_deg), yard.kat_deg, () => {
    for (const [x, z, turn, layers] of [[-12, 1, 4, 3], [-12.5, -9, -3, 2], [-2, -13, 2, 3], [8, -13.5, -4, 2], [12, -2, 88, 3]]) {
      solid.group([x, 0, z], turn, () => {
        for (let layer = 0; layer < layers; layer++) {
          const y = 0.35 + layer * 1.1;
          solid
            .box([7.4, 0.3, 0.5], [0, y, -1.2], support)
            .box([7.4, 0.3, 0.5], [0, y, 1.2], support)
            .box([7, 0.7, 4], [0, y + 0.5, 0], layer % 2 === 0 ? primer : primerDark);
        }
      });
    }
  });
}
