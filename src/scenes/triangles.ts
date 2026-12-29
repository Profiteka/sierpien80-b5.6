import { type BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

/** Cechy wierzchołków w bryłach z `SolidBuilder`. */
const ATTRIBUTES = ['position', 'normal', 'color'] as const;

/** Prostopadłościan w metrach. */
export type Room = Readonly<Record<'x' | 'y' | 'z', readonly [from: number, to: number]>>;

/** Usuwa trójkąty, które z całego podanego obszaru widać tylko od tyłu, na przykład zewnętrzne ściany kabiny. */
export function keepFacing(shape: BufferGeometry, eyes: Room): BufferGeometry {
  const position = shape.getAttribute('position');
  const [a, b, c, normal] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const kept: number[] = [];
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1);
    c.fromBufferAttribute(position, i + 2);
    normal.subVectors(b, a).cross(c.sub(a));
    // Najdalej w stronę, w którą patrzy trójkąt, leży jeden z rogów obszaru.
    const reach = (['x', 'y', 'z'] as const).reduce((sum, axis) => sum + Math.max(...eyes[axis].map((at) => at * normal[axis])), 0);
    if (reach > normal.dot(a)) {
      kept.push(i, i + 1, i + 2);
    }
  }
  for (const name of ATTRIBUTES) {
    const source = shape.getAttribute(name);
    shape.setAttribute(name, new Float32BufferAttribute(kept.flatMap((i) => [source.getX(i), source.getY(i), source.getZ(i)]), 3));
  }
  return shape;
}

/** Dzieli długie ściany na mniejsze trójkąty, żeby plama światła miała na nich kształt. */
export function subdivide(shape: BufferGeometry, longestM: number): BufferGeometry {
  const sources = ATTRIBUTES.map((name) => shape.getAttribute(name));
  const targets: number[][] = ATTRIBUTES.map(() => []);
  type Corner = number[][];
  const cornerAt = (index: number): Corner =>
    sources.map((source) => [source.getX(index), source.getY(index), source.getZ(index)]);
  const between = (a: Corner, b: Corner): Corner => a.map((values, i) => values.map((value, j) => (value + b[i][j]) / 2));
  const lengthOf = (a: Corner, b: Corner) => Math.hypot(...a[0].map((value, i) => value - b[0][i]));
  const add = (a: Corner, b: Corner, c: Corner): void => {
    const sides = [lengthOf(a, b), lengthOf(b, c), lengthOf(c, a)];
    const longest = sides.indexOf(Math.max(...sides));
    if (sides[longest] <= longestM) {
      [a, b, c].forEach((corner) => corner.forEach((values, i) => targets[i].push(...values)));
      return;
    }
    // Zawsze dzieli się najdłuższy bok, więc sąsiednie trójkąty dzielą wspólną krawędź w tym samym miejscu.
    const [from, to, tip] = longest === 0 ? [a, b, c] : longest === 1 ? [b, c, a] : [c, a, b];
    const middle = between(from, to);
    add(from, middle, tip);
    add(middle, to, tip);
  };
  for (let i = 0; i < sources[0].count; i += 3) {
    add(cornerAt(i), cornerAt(i + 1), cornerAt(i + 2));
  }
  ATTRIBUTES.forEach((name, i) => shape.setAttribute(name, new Float32BufferAttribute(targets[i], 3)));
  return shape;
}
