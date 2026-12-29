import { type BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

/** O tyle boków rysunku przesuwa się wycinek, gdy ściana leży metr dalej. Liczby są przypadkowe. */
const SHIFT = [7.31, 3.17] as const;

/**
 * Nakłada powtarzalny rysunek na bryły z `SolidBuilder`. Każda ściana dostaje wycinek w skali metrów,
 * a pion rysunku to pion ściany. Każda płaszczyzna zaczyna w innym miejscu, więc plamy się nie powtarzają.
 * @param tileM długość boku całego rysunku
 */
export function mapSurface(shape: BufferGeometry, tileM: number): void {
  const position = shape.getAttribute('position');
  const uvs = new Float32Array(position.count * 2);
  const corners = [new Vector3(), new Vector3(), new Vector3()] as const;
  const [side, normal] = [new Vector3(), new Vector3()];
  for (let first = 0; first < position.count; first += 3) {
    corners.forEach((corner, i) => corner.fromBufferAttribute(position, first + i));
    normal.subVectors(corners[1], corners[0]).cross(side.subVectors(corners[2], corners[0])).normalize();
    const [across, up] = planeAxes(normal);
    const depthM = normal.dot(corners[0]);
    corners.forEach((corner, i) => {
      uvs[(first + i) * 2] = corner.getComponent(across) / tileM + depthM * SHIFT[0];
      uvs[(first + i) * 2 + 1] = corner.getComponent(up) / tileM + depthM * SHIFT[1];
    });
  }
  shape.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
}

/** Osie, które leżą najbliżej ściany o podanym kierunku: pozioma i pionowa. */
function planeAxes({ x, y, z }: Vector3): readonly [across: number, up: number] {
  const [alongX, alongY, alongZ] = [Math.abs(x), Math.abs(y), Math.abs(z)];
  if (alongY > alongX && alongY > alongZ) {
    return [0, 2];
  }
  return alongX > alongZ ? [2, 1] : [0, 1];
}
