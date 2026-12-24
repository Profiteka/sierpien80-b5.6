import type { SolidBuilder } from '../../solidBuilder.ts';
import { SPACE } from '../craneState.ts';
import { COLORS } from '../palette.ts';

/** Hale, mur z bramą nr 2 i budynek przy placu. */
export function addBuildings(solid: SolidBuilder): void {
  SPACE.hale.forEach((hall) => addHall(solid, hall));
  addGate(solid);
}

function addHall(solid: SolidBuilder, hall: (typeof SPACE.hale)[number]): void {
  const { x_m: x, z_m: z, szerokosc_m: width, wysokosc_m: height, dlugosc_m: length } = hall;
  const { hall: wall, hallDark, roof, skylight, window, door } = COLORS;
  // Bramy hal są od strony drogi.
  const front = (-Math.sign(x) * width) / 2;
  solid.group([x, 0, z], 0, () => {
    solid
      .box([width, height, length], [0, height / 2, 0], wall)
      .box([width + 0.3, 1.2, length + 0.3], [0, 0.6, 0], hallDark)
      .prism([[-width / 2 - 1, 0], [width / 2 + 1, 0], [0, 6]], length + 2, [0, height, -length / 2 - 1], roof)
      .box([0.3, 1.8, length * 0.86], [front, height * 0.84, 0], window);
    for (const share of [-0.28, 0, 0.28]) {
      solid.box([0.4, height * 0.62, 8], [front, height * 0.31, share * length], share === 0 ? hallDark : door);
    }
    for (let along = -length / 2 + 7; along < length / 2 - 4; along += 12) {
      for (const side of [-1, 1]) {
        solid.box([width * 0.22, 0.5, 5], [(side * width) / 4, height + 3.1, along], skylight);
      }
    }
  });
}

function addGate(solid: SolidBuilder): void {
  const { z_m: z, szerokosc_m: width, wysokosc_m: height } = SPACE.brama;
  const { hall, hallDark, roof, steel, window } = COLORS;
  solid.group([0, 0, z], 0, () => {
    for (const side of [-1, 1]) {
      solid
        .box([110, 3.4, 0.8], [side * (width / 2 + 56), 1.7, 0], hall)
        .box([1.2, height + 1.6, 1.4], [side * (width / 2 + 0.6), (height + 1.6) / 2, 0], hallDark);
    }
    for (let x = -width / 2 + 0.25; x < width / 2; x += 0.5) {
      solid.box([0.12, height, 0.12], [x, height / 2, 0], steel);
    }
    solid
      .box([46, 15, 14], [-68, 7.5, 24], hall)
      .box([48, 1, 16], [-68, 15.4, 24], roof)
      .box([40, 1.6, 0.4], [-68, 5, 31], window)
      .box([40, 1.6, 0.4], [-68, 10, 31], window);
  });
}
