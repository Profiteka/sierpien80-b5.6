import type { Point2, Point3, SolidBuilder } from '../../solidBuilder.ts';

/** Wymiary kabiny w metrach. Zero to podłoga pod graczem, −Z prowadzi do bramy. */
export const SILL_M = 0.66;
export const ROOF_M = 2.12;
export const BACK_M = 0.95;
/** Dalej do tyłu ściany boczne i dach są pełne, a bliżej okien przeszklone. */
export const SIDE_GLASS_END_M = 0.25;
export const ROOF_GLASS_END_M = -0.25;

/** Narożniki okien z prawej strony: przy ścianie bocznej i przy szybie czołowej. Lewa strona jest odbiciem. */
export const WINDOW_CORNERS: readonly [side: Point2, front: Point2] = [[1.15, -0.5], [0.55, -1.25]];
/** Krawędź podłogi pod tymi narożnikami. Skos odsłania ziemię tam, gdzie wędruje ładunek. */
export const FLOOR_CORNERS: readonly [side: Point2, front: Point2] = [[1.12, -0.12], [0.34, -0.72]];
export const WALL_X_M = WINDOW_CORNERS[0][0];

/** Płaska szyba. Narożniki idą przeciwnie do wskazówek zegara, gdy patrzy się z fotela. */
export type Pane = readonly Point3[];

/** Szyby w ścianach: trzy z przodu, trzy pod nimi i po jednej z boku. */
export const WALL_PANES: readonly Pane[] = createWallPanes();
/** Szyba w dachu. */
export const ROOF_PANE: Pane = createRoofPane();

/** Osobno to, co jest pomalowane i zniszczone, a osobno gładkie: guma, szkło zegarów i śruby. */
export interface CabSolids {
  painted: SolidBuilder;
  plain: SolidBuilder;
}

/** Miejsce tabliczki z opisem dźwigni, na wsporniku obok niej. `side` to −1 z lewej i 1 z prawej. */
export function leverSignPlace(side: number): Point3 {
  return [side * 0.72, 0.92, -0.42];
}

/** Te same punkty po drugiej stronie kabiny, w odwrotnej kolejności, żeby obrys się zamknął. */
export function mirror(points: readonly Point2[]): Point2[] {
  return points.map(([x, z]) => [-x, z] as const).reverse();
}

function createWallPanes(): Pane[] {
  const [side, front] = WINDOW_CORNERS;
  const [sideFloor, frontFloor] = FLOOR_CORNERS;
  /** Szyba między lewym i prawym narożnikiem: od dolnej krawędzi do górnej. */
  const pane = (low: readonly [Point2, Point2], lowM: number, high: readonly [Point2, Point2], highM: number): Pane => [
    ...low.map(([x, z]): Point3 => [x, lowM, z]),
    ...high.toReversed().map(([x, z]): Point3 => [x, highM, z]),
  ];
  const right = [
    pane([front, side], SILL_M, [front, side], ROOF_M),
    pane([frontFloor, sideFloor], 0, [front, side], SILL_M),
    pane([side, [WALL_X_M, SIDE_GLASS_END_M]], SILL_M, [side, [WALL_X_M, SIDE_GLASS_END_M]], ROOF_M),
  ];
  const across = ([x, z]: Point2): [Point2, Point2] => [[-x, z], [x, z]];
  return [
    pane(across(front), SILL_M, across(front), ROOF_M),
    pane(across(frontFloor), 0, across(front), SILL_M),
    ...right,
    ...right.map((corners) => corners.map(([x, y, z]): Point3 => [-x, y, z]).reverse()),
  ];
}

function createRoofPane(): Pane {
  const edge: Point2[] = [[WALL_X_M, ROOF_GLASS_END_M], ...WINDOW_CORNERS];
  return [...edge, ...mirror(edge)].map(([x, z]): Point3 => [x, ROOF_M, z]);
}
