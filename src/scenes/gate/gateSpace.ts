import scena2 from '../../../content/scena2.json' with { type: 'json' };
import { radians } from '../../angles.ts';
import type { PlayerStart } from '../../xr/playerStart.ts';
import type { Point2, Point3 } from '../solidBuilder.ts';

/** Wymiary i rozmieszczenie sceny 2 z `content/scena2.json`. Kod nie powtarza tych liczb. */
export const SPACE = scena2.przestrzen;

/** Miejsca, w których stoi gracz. Między nimi przenosi go wygaszenie obrazu. */
export type PlayerPlace = keyof typeof SPACE.miejsca_gracza;

export function playerPlace(name: PlayerPlace): Point2 {
  const { x_m, z_m } = SPACE.miejsca_gracza[name];
  return [x_m, z_m];
}

/** Te same miejsca w postaci, której używa aplikacja. Każde jest jednym obiektem, więc widać, kiedy się zmieniło. */
export const PLAYER_STARTS = Object.fromEntries(
  Object.entries(SPACE.miejsca_gracza).map(([name, { x_m, z_m, zwrot_deg }]) => [
    name,
    { position: [x_m, 0, z_m], yaw: radians(zwrot_deg) },
  ]),
) as unknown as Readonly<Record<PlayerPlace, PlayerStart>>;

const { brama: GATE, slup_z_glosnikami: POLE } = SPACE;

/** Środki prętów jednego skrzydła, od środka bramy na zewnątrz. Drugie skrzydło jest lustrzane. */
export function barsOfWing(): number[] {
  const half = GATE.szerokosc_m / 2;
  const count = Math.floor((half - GATE.odstep_pretow_m) / GATE.odstep_pretow_m);
  return Array.from({ length: count }, (_, index) => (index + 1) * GATE.odstep_pretow_m);
}

/** Tuby głośników: miejsce i kierunek, w który mówią. Zero to strona gracza, plus to jego prawa ręka. */
export const HORNS: readonly { place: Point3; yawDeg: number }[] = [
  { place: [POLE.x_m + 0.35, POLE.wysokosc_m - 0.75, POLE.z_m + 0.3], yawDeg: 38 },
  { place: [POLE.x_m - 0.2, POLE.wysokosc_m - 1.35, POLE.z_m + 0.34], yawDeg: -24 },
];
