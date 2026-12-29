import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  ShapeUtils,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { convexHull } from './convexHull.ts';

export type Point2 = readonly [number, number];
export type Point3 = readonly [number, number, number];

/** Przekrój bryły na podanej głębokości. */
export interface Section {
  z: number;
  outline: readonly Point2[];
}

const UP = new Vector3(0, 1, 0);

/** Składa wiele kolorowych brył w jedną siatkę, czyli w jedno wywołanie rysowania. */
export class SolidBuilder {
  private readonly parts: BufferGeometry[] = [];
  private frame = new Matrix4();

  get isEmpty(): boolean {
    return this.parts.length === 0;
  }

  /** Bryły dodane przez `add` dostają wspólne przesunięcie i obrót wokół pionu. */
  group(origin: Point3, yawDeg: number, add: (solid: this) => void): this {
    const outer = this.frame;
    const turn = new Matrix4().makeRotationY((yawDeg * Math.PI) / 180).setPosition(...origin);
    this.frame = outer.clone().multiply(turn);
    add(this);
    this.frame = outer;
    return this;
  }

  /** Prostopadłościan o środku w podanym punkcie, obrócony wokół pionu. */
  box(size: Point3, center: Point3, color: string, yawDeg = 0): this {
    const matrix = new Matrix4().makeRotationY((yawDeg * Math.PI) / 180).setPosition(...center);
    return this.add(new BoxGeometry(...size), matrix, color);
  }

  /** Belka o przekroju kwadratowym od punktu do punktu. */
  beam(from: Point3, to: Point3, thickness: number, color: string): this {
    const { matrix, length } = between(from, to);
    return this.add(new BoxGeometry(thickness, length, thickness), matrix, color);
  }

  /** Walec od punktu do punktu. */
  rod(from: Point3, to: Point3, radius: number, color: string, sides = 8): this {
    const { matrix, length } = between(from, to);
    return this.add(new CylinderGeometry(radius, radius, length, sides), matrix, color);
  }

  /** Kula albo elipsoida, gdy promienie w trzech kierunkach są różne. */
  ball(center: Point3, radius: number | Point3, color: string, sides = 8, turn = new Quaternion()): this {
    const size = typeof radius === 'number' ? new Vector3().setScalar(radius) : new Vector3(...radius);
    const matrix = new Matrix4().compose(new Vector3(...center), turn, size);
    return this.add(new SphereGeometry(1, sides, Math.max(2, Math.round(sides * 0.6))), matrix, color);
  }

  /** Wielokąt z płaszczyzny XY wyciągnięty wzdłuż osi Z. Punkt początku to jego tylna ściana. */
  prism(outline: readonly Point2[], length: number, origin: Point3, color: string): this {
    return this.loft([{ z: 0, outline }, { z: length, outline }], origin, color);
  }

  /** Bryła rozpięta między przekrojami o tej samej liczbie punktów, ułożonymi od najmniejszego `z`. */
  loft(sections: readonly Section[], origin: Point3, color: string): this {
    return this.add(loftGeometry(sections), new Matrix4().makeTranslation(...origin), color);
  }

  /** Pozioma płyta o obrysie z płaszczyzny XZ. */
  slab(outline: readonly Point2[], topM: number, thicknessM: number, color: string): this {
    const standing = outline.map(([x, z]) => [x, -z] as const);
    const geometry = loftGeometry([
      { z: 0, outline: standing },
      { z: thicknessM, outline: standing },
    ]);
    geometry.rotateX(-Math.PI / 2);
    return this.add(geometry, new Matrix4().makeTranslation(0, topM - thicknessM, 0), color);
  }

  /** Pas płaskich ścianek między dwoma zamkniętymi obrysami o tej samej liczbie punktów, na przykład skos ramy. */
  strip(outer: readonly Point3[], inner: readonly Point3[], color: string): this {
    outer.forEach((corner, i) => {
      const next = (i + 1) % outer.length;
      this.facet([corner, outer[next], inner[next], inner[i]], color);
    });
    return this;
  }

  /** Płaska ścianka o podanych narożnikach. Widać ją od strony, z której idą przeciwnie do wskazówek zegara. */
  facet(corners: readonly Point3[], color: string): this {
    const vertices = corners.slice(2).flatMap((corner, i) => [corners[0], corners[i + 1], corner].flat());
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3));
    geometry.computeVertexNormals();
    return this.add(geometry, new Matrix4(), color);
  }

  /** Gotowy, kolorowy kształt, na przykład kwiat, który powtarza się w wielu miejscach. */
  insert(shape: BufferGeometry, place: Point3, turn = new Quaternion(), size = 1): this {
    const matrix = new Matrix4().compose(new Vector3(...place), turn, new Vector3().setScalar(size));
    this.parts.push(shape.clone().applyMatrix4(matrix).applyMatrix4(this.frame));
    return this;
  }

  /**
   * Obrysy cieni, które bryły rzucają na ziemię, gdy światło biegnie w podanym kierunku: po jednym na bryłę.
   * Kierunek prosto w dół daje obrysy samych brył. Wywołaj przed złożeniem siatki.
   */
  castShadows([dx, dy, dz]: Point3): Point2[][] {
    return this.parts.map((part) => {
      const position = part.getAttribute('position');
      return convexHull(
        Array.from({ length: position.count }, (_, i) => {
          const reach = Math.max(0, position.getY(i)) / -dy;
          return [position.getX(i) + dx * reach, position.getZ(i) + dz * reach] as const;
        }),
      );
    });
  }

  build(): Mesh {
    return new Mesh(this.buildGeometry(), new MeshLambertMaterial({ vertexColors: true }));
  }

  /** Sam kształt, gdy bryły mają mieć inny materiał. */
  buildGeometry(): BufferGeometry {
    const merged = mergeGeometries(this.parts);
    this.parts.forEach((part) => part.dispose());
    return merged;
  }

  private add(source: BufferGeometry, matrix: Matrix4, color: string): this {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.applyMatrix4(matrix).applyMatrix4(this.frame);
    geometry.deleteAttribute('uv');
    const { count } = geometry.getAttribute('position');
    const colors = new Float32Array(count * 3);
    const tint = new Color(color);
    for (let i = 0; i < count; i++) {
      tint.toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    this.parts.push(geometry);
    return this;
  }
}

function between(from: Point3, to: Point3): { matrix: Matrix4; length: number } {
  const start = new Vector3(...from);
  const direction = new Vector3(...to).sub(start);
  const length = direction.length();
  const turn = new Quaternion().setFromUnitVectors(UP, direction.clone().normalize());
  const matrix = new Matrix4().compose(start.addScaledVector(direction, 0.5), turn, new Vector3(1, 1, 1));
  return { matrix, length };
}

function loftGeometry(sections: readonly Section[]): BufferGeometry {
  const rings = sections.map(({ z, outline }) => ({ z, points: outline.map(([x, y]) => new Vector2(x, y)) }));
  if (ShapeUtils.isClockWise(rings[0].points)) {
    rings.forEach(({ points }) => points.reverse());
  }
  const vertices: number[] = [];
  const push = (point: Vector2, z: number) => vertices.push(point.x, point.y, z);

  rings.slice(1).forEach((front, index) => {
    const back = rings[index];
    front.points.forEach((_, i) => {
      const next = (i + 1) % front.points.length;
      push(back.points[i], back.z);
      push(back.points[next], back.z);
      push(front.points[next], front.z);
      push(back.points[i], back.z);
      push(front.points[next], front.z);
      push(front.points[i], front.z);
    });
  });
  const [first, last] = [rings[0], rings.at(-1)!];
  for (const face of ShapeUtils.triangulateShape(first.points, [])) {
    face.toReversed().forEach((i) => push(first.points[i], first.z));
    face.forEach((i) => push(last.points[i], last.z));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3));
  geometry.computeVertexNormals();
  return geometry;
}
