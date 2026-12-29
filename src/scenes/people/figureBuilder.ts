import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';
import type { Point3 } from '../solidBuilder.ts';
import { type Bone, BONES } from './skeleton.ts';

/**
 * Skąd część postaci bierze kolor. Numer to kolumna w tablicy strojów, a `own` zostawia kolor wpisany w bryłę.
 */
export const DYES = ['skin', 'hair', 'hat', 'top', 'outer', 'bottom', 'shoes', 'accent', 'own'] as const;
export type Dye = (typeof DYES)[number];

/** Szczegółowość bryły: liczba boków tułowia, kończyn i głowy oraz to, czy są przekroje oznaczone jako `fine`. */
export interface Detail {
  torso: number;
  limb: number;
  head: number;
  fine: boolean;
}

/** Postacie z kilku metrów, z kilkunastu i z daleka. */
export const DETAILS = {
  near: { torso: 16, limb: 9, head: 16, fine: true },
  middle: { torso: 9, limb: 5, head: 8, fine: false },
  distant: { torso: 6, limb: 3, head: 6, fine: false },
} as const satisfies Record<string, Detail>;

/** Poziomy przekrój części ciała albo ubrania. */
export interface Ring {
  y: number;
  /** Połowa szerokości i połowa głębokości. */
  rx: number;
  rz: number;
  x?: number;
  z?: number;
  /** Zakres kąta w stopniach, gdy powierzchnia nie obejmuje całego obwodu. Zero to przód, plus to lewa strona. */
  arc?: readonly [number, number];
  /** Przekrój potrzebny tylko z bliska. */
  fine?: boolean;
}

const UP = new Vector3(0, 1, 0);

/** Kość albo dwie kości i udział drugiej, zależnie od miejsca. */
type Skin = Bone | ((x: number, y: number, z: number) => readonly [Bone, Bone, number]);

export interface SurfaceOptions {
  sides: number;
  dye: Dye;
  bones: Skin;
  /** Kolor wpisany w bryłę. Mnoży kolor stroju. */
  tint?: string;
  /** Mnożnik jasności zależny od miejsca, na przykład ciemniej przy ziemi. */
  shade?: (x: number, y: number, z: number) => number;
  /** Zamienia koło w zaokrąglony prostokąt. Dwa to elipsa. */
  square?: number;
  /** Przysuwa brzegi niepełnego obwodu do osi, na przykład 0,9 o jedną dziesiątą. Dzięki temu włosy dotykają głowy. */
  tuck?: number;
  /** Tyle pasów od każdego brzegu widać też od środka, na przykład wnętrze poły marynarki. */
  lined?: number;
}

/** Zgięcie w stawie: poniżej niego rządzi kość `lower`, a w pasie `halfM` obie po trochu. */
export function bend(upper: Bone, lower: Bone, jointM: number, halfM: number): Skin {
  return (_x, y) => bendAt(upper, lower, jointM, halfM, y);
}

/** Kości w miejscu `y` nad i pod stawem, jak w `bend`. */
export function bendAt(upper: Bone, lower: Bone, jointM: number, halfM: number, y: number): readonly [Bone, Bone, number] {
  const share = Math.min(1, Math.max(0, (jointM + halfM - y) / (2 * halfM)));
  return [upper, lower, share * share * (3 - 2 * share)];
}

/** Dodaje do postaci jedną część, na przykład rękawy albo czapkę. */
export type AddPart = (figure: FigureBuilder) => void;

/** Składa postać z gładkich powierzchni rozpiętych na poziomych przekrojach. */
export class FigureBuilder {
  readonly detail: Detail;

  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  /** Kolor i numer barwy stroju. */
  private readonly paints: number[] = [];
  /** Dwie kości, udział drugiej. */
  private readonly skins: number[] = [];
  /** Położenie na tkaninie w metrach: wokół ciała i w pionie. */
  private readonly cloths: number[] = [];
  private readonly faces: number[] = [];

  constructor(detail: Detail) {
    this.detail = detail;
  }

  /** Powierzchnia rozpięta na przekrojach podanych z góry na dół. */
  surface(rings: readonly Ring[], options: SurfaceOptions): this {
    const used = rings.filter(({ fine }) => this.detail.fine || !fine);
    const { sides, square = 2, tuck = 1, lined = 0 } = options;
    const pointAt = (ring: Ring, side: number): Vector3 => {
      // Szew pełnego obwodu wypada z tyłu, bo wzór tkaniny nie zawsze się na nim spotyka.
      const [from, to] = ring.arc ?? [180, 540];
      const angle = ((from + ((to - from) * side) / sides) * Math.PI) / 180;
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      const reach = (Math.abs(sin) ** square + Math.abs(cos) ** square) ** (-1 / square);
      return new Vector3((ring.x ?? 0) + ring.rx * sin * reach, ring.y, (ring.z ?? 0) + ring.rz * cos * reach);
    };
    const first = this.positions.length / 3;
    const roundM = Math.max(...used.map(({ rx, rz }) => rx + rz)) * Math.PI;
    used.forEach((ring, row) => {
      const [above, below] = [used[Math.max(0, row - 1)], used[Math.min(used.length - 1, row + 1)]];
      for (let side = 0; side <= sides; side++) {
        const point = pointAt(ring, side);
        const around = pointAt(ring, side + 0.01).sub(pointAt(ring, side - 0.01));
        const down = pointAt(below, side).sub(pointAt(above, side));
        const normal = down.cross(around);
        if (normal.lengthSq() < 1e-14) {
          normal.set(0, row === 0 ? 1 : -1, 0);
        }
        if ((side === 0 || side === sides) && ring.arc && ring.arc[0] > 0) {
          const [axisX, axisZ] = [ring.x ?? 0, ring.z ?? 0];
          point.set(axisX + (point.x - axisX) * tuck, point.y, axisZ + (point.z - axisZ) * tuck);
        }
        this.addVertex(point, normal.normalize(), (side / sides) * roundM, options);
      }
    });
    for (let row = 0; row + 1 < used.length; row++) {
      for (let side = 0; side < sides; side++) {
        const upper = first + row * (sides + 1) + side;
        const lower = upper + sides + 1;
        const isLined = side < lined || side >= sides - lined;
        // Przekrój o zerowej szerokości jest punktem, więc z czworokąta zostaje jeden trójkąt.
        const corners = [
          ...(used[row + 1].rx > 0 ? [[upper, lower, lower + 1]] : []),
          ...(used[row].rx > 0 ? [[upper, lower + 1, upper + 1]] : []),
        ];
        for (const [a, b, c] of corners) {
          this.faces.push(a, b, c, ...(isLined ? [a, c, b] : []));
        }
      }
    }
    return this;
  }

  /** Prostopadłościan o podanym środku, na przykład element narzędzia, obrócony wokół własnego pionu. */
  box(size: Point3, center: Point3, options: Omit<SurfaceOptions, 'sides'>, yawDeg = 0): this {
    const half = size.map((length) => length / 2);
    const turn = (vector: Vector3) => vector.applyAxisAngle(UP, (yawDeg * Math.PI) / 180);
    for (const axis of [0, 1, 2]) {
      for (const sign of [-1, 1]) {
        const normal = turn(new Vector3().setComponent(axis, sign));
        const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
        const first = this.positions.length / 3;
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const corner = turn(new Vector3().setComponent(axis, sign * half[axis]).setComponent(u, a * half[u]).setComponent(v, b * half[v]))
            .add(new Vector3(...center));
          this.addVertex(corner, normal, a * half[u], options);
        }
        const [a, b, c, d] = sign > 0 ? [0, 1, 2, 3] : [0, 3, 2, 1];
        this.faces.push(first + a, first + b, first + c, first + a, first + c, first + d);
      }
    }
    return this;
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    geometry.setAttribute('paint', new BufferAttribute(new Uint8Array(this.paints), 4));
    geometry.setAttribute('skin', new BufferAttribute(new Uint8Array(this.skins), 4));
    geometry.setAttribute('cloth', new BufferAttribute(new Float32Array(this.cloths), 2));
    geometry.setIndex(this.faces);
    return geometry;
  }

  private addVertex(point: Vector3, normal: Vector3, aroundM: number, options: Omit<SurfaceOptions, 'sides'>): void {
    const { dye, bones, tint = '#ffffff', shade } = options;
    const [x, y, z] = point.toArray();
    this.positions.push(x, y, z);
    this.normals.push(...normal.toArray());
    const color = new Color(tint).multiplyScalar(shade?.(x, y, z) ?? 1);
    // Pierwiastek zostawia ciemnym kolorom więcej stopni. Program cieniujący podnosi wartości do kwadratu.
    const channels = (color.toArray() as number[]).map((value) => Math.round(255 * Math.sqrt(Math.min(1, value))));
    this.paints.push(...channels, DYES.indexOf(dye));
    const [first, second, share] = typeof bones === 'string' ? [bones, bones, 0] : bones(x, y, z);
    // Za stawem rządzi już tylko jedna kość, więc karta graficzna nie musi czytać drugiej.
    const [main, other, part] = share === 1 ? [second, second, 0] : [first, second, share];
    this.skins.push(BONES.indexOf(main), BONES.indexOf(other), Math.round(part * 255), 0);
    this.cloths.push(aroundM, y);
  }
}
