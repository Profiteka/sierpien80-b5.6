import { BufferAttribute, BufferGeometry, Color, Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { SeededRandom } from '../../random.ts';
import { type Blossom, BLOSSOMS, COLORS } from './palette.ts';

/** Płatek albo liść: złożony wzdłuż środka, więc światło inaczej łapie obie jego połowy. Rośnie w stronę +Y. */
interface Petal {
  lengthM: number;
  widthM: number;
  /** Jaką częścią szerokości kończy się czubek: zero to ostrze. */
  tip: number;
  /** W jakiej części długości jest najszerszy. */
  widestAt: number;
  /** O ile brzegi leżą bliżej patrzącego niż środek. */
  foldM: number;
  /** O ile czubek i najszersze miejsce wychodzą do przodu. Wartość ujemna odgina płatek do tyłu. */
  liftM: readonly [widest: number, tip: number];
  colors: readonly [left: string, right: string];
}

/** Składa kwiat z płaskich trójkątów. Każdy trójkąt ma jedną barwę i jeden kierunek, jak na R5. */
class PetalBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];

  petal(petal: Petal, turn: Matrix4, isTwoSided = false): this {
    const { lengthM, widthM, tip, widestAt, foldM, liftM: [widestLiftM, tipLiftM], colors: [left, right] } = petal;
    const at = (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(turn);
    const base = at(0, 0, 0);
    const spine = at(0, widestAt * lengthM, widestLiftM);
    const sides = [-1, 1].map((side) => at((side * widthM) / 2, widestAt * lengthM, widestLiftM + foldM));
    const tips = [-1, 1].map((side) => at((side * tip * widthM) / 2, lengthM, tipLiftM));
    this.triangle(base, spine, sides[0], left, isTwoSided).triangle(base, sides[1], spine, right, isTwoSided);
    if (tip === 0) {
      return this.triangle(sides[0], spine, tips[0], left, isTwoSided).triangle(spine, sides[1], tips[0], right, isTwoSided);
    }
    return this.triangle(sides[0], spine, tips[0], left, isTwoSided)
      .triangle(spine, tips[1], tips[0], left, isTwoSided)
      .triangle(spine, sides[1], tips[1], right, isTwoSided);
  }

  /** Drobny płatek z dwóch trójkątów, dla kwiatków oglądanych dziesiątkami. */
  smallPetal(lengthM: number, widthM: number, liftM: number, [left, right]: readonly [string, string], turn: Matrix4): this {
    const [base, tip] = [new Vector3(0, 0, 0), new Vector3(0, lengthM, liftM * 0.4)].map((point) => point.applyMatrix4(turn));
    const [from, to] = [-1, 1].map((side) => new Vector3((side * widthM) / 2, lengthM * 0.62, liftM).applyMatrix4(turn));
    return this.triangle(base, tip, from, left).triangle(base, to, tip, right);
  }

  /** Mały wypukły środek kwiatu albo pąk. */
  bud(center: Vector3, radiusM: number, heightM: number, color: string, sides = 5): this {
    const top = center.clone().add(new Vector3(0, 0, heightM));
    const rim = (i: number) => {
      const angle = (i / sides) * 2 * Math.PI;
      return center.clone().add(new Vector3(Math.cos(angle) * radiusM, Math.sin(angle) * radiusM, 0));
    };
    for (let i = 0; i < sides; i++) {
      this.triangle(rim(i), rim(i + 1), top, color);
    }
    return this;
  }

  triangle(a: Vector3, b: Vector3, c: Vector3, color: string, isTwoSided = false): this {
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const tint = new Color(color).toArray();
    for (const corner of [a, b, c]) {
      this.positions.push(...corner.toArray());
      this.normals.push(...normal.toArray());
      this.colors.push(...tint);
    }
    return isTwoSided ? this.triangle(a, c, b, color) : this;
  }

  build(): BufferGeometry {
    const shape = new BufferGeometry();
    for (const [name, values] of [['position', this.positions], ['normal', this.normals], ['color', this.colors]] as const) {
      shape.setAttribute(name, new BufferAttribute(new Float32Array(values), 3));
    }
    return shape;
  }
}

const FRONT = new Vector3(0, 0, 1);

/** Obrót płatka wokół środka kwiatu i odchylenie go od patrzącego, w stopniach. */
function spread(angleDeg: number, backDeg = 0): Matrix4 {
  const radians = Math.PI / 180;
  return new Matrix4().makeRotationZ(-angleDeg * radians).multiply(new Matrix4().makeRotationX(-backDeg * radians));
}

/** Kulisty kwiatostan z wielu drobnych kwiatków, jak hortensja na R5. */
function hydrangea([dark, base, light]: readonly [string, string, string], random: SeededRandom): BufferGeometry {
  const [radiusM, florets] = [0.105, 24];
  const flower = new PetalBuilder().bud(new Vector3(0, 0, 0), radiusM * 0.98, radiusM * 0.86, dark, 9);
  for (let i = 0; i < florets; i++) {
    // Złoty kąt rozkłada kwiatki równo po półkuli.
    const tilt = Math.acos(1 - (0.98 * (i + 0.4)) / florets);
    const around = i * 2.39996;
    const out = new Vector3(Math.sin(tilt) * Math.cos(around), Math.sin(tilt) * Math.sin(around), Math.cos(tilt));
    const place = new Matrix4()
      .compose(out.clone().multiplyScalar(radiusM), new Quaternion().setFromUnitVectors(FRONT, out), new Vector3(1, 1, 1))
      .multiply(new Matrix4().makeRotationZ(random.between(0, 3)));
    const colors = random.pick([[base, light], [base, dark], [light, base]] as const);
    for (let petal = 0; petal < 4; petal++) {
      flower.smallPetal(0.044, 0.05, 0.009, colors, place.clone().multiply(spread(petal * 90)));
    }
  }
  return flower.build();
}

/** Biała lilia: sześć szerokich, odgiętych płatków i żółte pręciki. */
function lily(): BufferGeometry {
  const flower = new PetalBuilder();
  for (let i = 0; i < 6; i++) {
    const isInner = i % 2 === 0;
    const petal: Petal = {
      lengthM: isInner ? 0.145 : 0.135, widthM: isInner ? 0.094 : 0.074, tip: 0, widestAt: 0.52, foldM: 0.014,
      liftM: [0.022, isInner ? 0.012 : 0.002], colors: ['#fffaf2', '#eee4e6'],
    };
    const place = spread(i * 60).premultiply(new Matrix4().makeTranslation(0, 0, isInner ? 0.006 : 0));
    flower.petal(petal, place, true);
    const stamen = spread(i * 60 + 24);
    const [root, end] = [new Vector3(0, 0.008, 0.012), new Vector3(0, 0.05, 0.05)].map((point) => point.applyMatrix4(stamen));
    const aside = new Vector3(0.004, 0, 0).applyMatrix4(stamen);
    flower.triangle(root.clone().sub(aside), root.clone().add(aside), end, '#c7d08a', true);
    flower.bud(end, 0.008, 0.007, '#e79a2f', 4);
  }
  return flower.bud(new Vector3(0, 0, 0.004), 0.018, 0.02, '#b9c878').build();
}

/** Kwiat o pięciu okrągłych płatkach i żółtym środku. */
function roundFlower([dark, light]: Blossom, radiusM: number, petals = 5): BufferGeometry {
  const flower = new PetalBuilder();
  for (let i = 0; i < petals; i++) {
    const petal: Petal = {
      lengthM: radiusM, widthM: radiusM * 1.12, tip: 0.58, widestAt: 0.62, foldM: radiusM * 0.12,
      liftM: [radiusM * 0.2, radiusM * 0.16], colors: [light, dark],
    };
    flower.petal(petal, spread((i * 360) / petals));
  }
  return flower.bud(new Vector3(0, 0, radiusM * 0.1), radiusM * 0.24, radiusM * 0.2, '#f6c445').build();
}

/** Rozgałęziona gałązka drobnych żółtych kwiatów, które rosną w górę. */
function yellowSpray(random: SeededRandom): BufferGeometry {
  const spray = new PetalBuilder();
  const [lengthM, flowers] = [0.32, 17];
  spray.triangle(new Vector3(-0.006, 0, 0), new Vector3(0.006, 0, 0), new Vector3(0, lengthM, 0.02), COLORS.leafDark);
  for (let i = 0; i < flowers; i++) {
    const along = (i + 1.5) / (flowers + 0.5);
    const reach = 0.105 * (1.2 - along) * (((i * 2) % 5) / 2 - 1);
    const place = new Matrix4().makeTranslation(reach, along * lengthM, 0.015 + random.between(0, 0.04));
    const lean = new Euler(random.between(-0.5, 0.3), random.between(-0.5, 0.5), random.between(0, 1.5));
    place.multiply(new Matrix4().makeRotationFromEuler(lean));
    const size = 1.2 - 0.4 * along;
    for (let petal = 0; petal < 4; petal++) {
      spray.smallPetal(0.036 * size, 0.032 * size, 0.008, BLOSSOMS.yellow, place.clone().multiply(spread(petal * 90)));
    }
  }
  return spray.build();
}

function leaf(light: string, dark: string): BufferGeometry {
  const petal: Petal = {
    lengthM: 0.155, widthM: 0.076, tip: 0, widestAt: 0.42, foldM: 0.014,
    liftM: [0.012, -0.008], colors: [light, dark],
  };
  return new PetalBuilder().petal(petal, new Matrix4()).build();
}

/** Pęd z parami liści, który zwisa w dół. Ku końcowi liście są mniejsze. */
function trail(random: SeededRandom, lengthM: number): BufferGeometry {
  const shoot = new PetalBuilder();
  const pairs = Math.round(lengthM / 0.085);
  const bendM = random.between(-0.09, 0.09);
  const at = (along: number) => new Vector3(bendM * along * along, -along * lengthM, 0.012 * Math.sin(along * 7));
  for (let i = 0; i < pairs; i++) {
    const [from, to] = [at(i / pairs), at((i + 1) / pairs)];
    const aside = new Vector3(0.004, 0, 0);
    shoot.triangle(from.clone().sub(aside), to, from.clone().add(aside), COLORS.leafDark, true);
    for (const side of [-1, 1]) {
      const size = 1.02 - 0.5 * (i / pairs) + random.between(-0.08, 0.08);
      const turn = spread(180 - side * random.between(28, 56), random.between(-24, 14)).setPosition(from.x, from.y, from.z);
      const colors = random.between(0, 1) < 0.5 ? ([COLORS.leaf, COLORS.leafDark] as const) : ([COLORS.leafLight, COLORS.leaf] as const);
      const petal: Petal = {
        lengthM: 0.118 * size, widthM: 0.062 * size, tip: 0, widestAt: 0.42, foldM: 0.012,
        liftM: [0.01, -0.008], colors,
      };
      shoot.petal(petal, turn);
    }
  }
  return shoot.build();
}

/** Gotowe kształty, zwrócone do placu. Każdy powstaje raz, a brama używa ich wiele razy, za każdym razem inaczej obróconych. */
export function createFlowerShapes() {
  const random = new SeededRandom(80);
  return {
    redHydrangea: hydrangea(BLOSSOMS.redHydrangea, random),
    pinkHydrangea: hydrangea(BLOSSOMS.pinkHydrangea, random),
    lily: lily(),
    redFlower: roundFlower(BLOSSOMS.red, 0.082),
    creamFlower: roundFlower(BLOSSOMS.cream, 0.072),
    pinkFlower: roundFlower(BLOSSOMS.pink, 0.05),
    spray: yellowSpray(random),
    leaves: [leaf(COLORS.leaf, COLORS.leafDark), leaf(COLORS.leafLight, COLORS.leaf), leaf(COLORS.leafDark, COLORS.leaf)],
    shortTrail: trail(random, 0.42),
    longTrail: trail(random, 0.78),
  } as const;
}
