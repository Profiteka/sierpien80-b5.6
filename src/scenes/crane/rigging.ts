import { Group, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry } from '@iwsdk/core';
import { type Point3, SolidBuilder } from '../solidBuilder.ts';
import { CAB, type CraneState, SPACE } from './craneState.ts';
import { openHull } from './hull.ts';
import { COLORS } from './palette.ts';

const { dlugosc_m: LENGTH, szerokosc_m: WIDTH, wysokosc_m: HEIGHT } = SPACE.ladunek;
const FLOOR = CAB.podloga_nad_ziemia_m;

const BOOM_M = 42;
/** Stopa wysięgnika względem kabiny: z prawej i niżej, żeby nie zasłaniała ładunku ani pochylni. */
const BOOM_FOOT = { x: 2.5, y: -0.9, z: 0.6 };
/** Od haka do górnej krawędzi ładunku. */
const SLING_M = 4.5;
const SHADE_M = 0.35;

/** Kołysanie: tłumione wahadło, które odchyla się przeciwnie do ruchu. */
const SWAY = { perDegS: 0.05, stiffness: 2.2, damping: 1.1, lowLoadM: 4 } as const;

/** Wysięgnik, liny, hak i ładunek. Obracają się razem z kabiną, więc względem gracza prawie stoją. */
export class Rigging {
  readonly object = new Group();

  private readonly boom = createBoom();
  private readonly ropes = createRopes();
  private readonly hook = createHook();
  private readonly load = createLoad();
  private readonly shade = new Mesh(
    new PlaneGeometry(LENGTH, WIDTH),
    new MeshBasicMaterial({ color: 0x3a3142, transparent: true, depthWrite: false }),
  );
  private swayM = 0;
  private swaySpeed = 0;
  private lastSlewDeg: number | null = null;

  constructor() {
    this.boom.position.set(BOOM_FOOT.x, BOOM_FOOT.y, BOOM_FOOT.z);
    this.shade.rotation.x = -Math.PI / 2;
    this.object.add(this.boom, this.ropes, this.hook, this.load, this.shade);
  }

  update(deltaS: number, crane: CraneState): void {
    this.updateSway(deltaS, crane);
    const z = CAB.przed_osia_zurawia_m - crane.radiusM;
    const loadY = crane.loadBottomM - FLOOR;
    const hookY = loadY + HEIGHT + SLING_M;

    const lift = Math.acos(Math.hypot(BOOM_FOOT.x, z - BOOM_FOOT.z) / BOOM_M);
    this.boom.rotation.set(lift, Math.atan2(BOOM_FOOT.x, BOOM_FOOT.z - z), 0, 'YXZ');
    const tipY = BOOM_FOOT.y + BOOM_M * Math.sin(lift);

    this.load.position.set(this.swayM, loadY, z);
    this.load.rotation.z = -this.swayM * 0.03;
    this.hook.position.set(this.swayM * 0.7, hookY, z);
    this.ropes.position.set(this.swayM * 0.35, hookY + 1.5, z);
    this.ropes.scale.y = tipY - hookY - 1.5;

    // Cień pod ładunkiem pokazuje, nad czym wisi. Im niżej ładunek, tym cień ciemniejszy.
    this.shade.position.set(this.swayM, SHADE_M - FLOOR, z);
    this.shade.material.opacity = 0.55 - 0.02 * crane.loadBottomM;
  }

  /** Lekkie kołysanie po ruszeniu i zatrzymaniu. Tylko na oko: nie zmienia miejsca odłożenia. */
  private updateSway(deltaS: number, crane: CraneState): void {
    const slewDegS = this.lastSlewDeg === null || deltaS === 0 ? 0 : (crane.slewDeg - this.lastSlewDeg) / deltaS;
    this.lastSlewDeg = crane.slewDeg;
    const restM = crane.loadBottomM < SWAY.lowLoadM ? 0 : slewDegS * SWAY.perDegS;
    this.swaySpeed += ((restM - this.swayM) * SWAY.stiffness - this.swaySpeed * SWAY.damping) * deltaS;
    this.swayM += this.swaySpeed * deltaS;
    if (crane.isPlaced) {
      this.swayM *= Math.max(0, 1 - 4 * deltaS);
    }
  }
}

/** Sekcja kadłuba według R3: otwarta od góry, z żebrami, na czterech linach. Zero w środku spodu. */
function createLoad(): Object3D {
  const { primer, primerDark, hook, steel } = COLORS;
  const solid = new SolidBuilder();
  // Dłuższy bok leży w poprzek wysięgnika.
  solid.group([0, 0, 0], 90, () => {
    solid.prism(openHull(WIDTH, HEIGHT, 0.25), LENGTH, [0, 0, -LENGTH / 2], primer);
    for (let rib = 0; rib <= 5; rib++) {
      const z = -LENGTH / 2 + 0.2 + (rib * (LENGTH - 0.4)) / 5;
      solid.box([WIDTH - 1, 1, 0.16], [0, 0.7, z], primerDark);
      for (const side of [-1, 1]) {
        solid.box([0.45, HEIGHT - 0.9, 0.16], [side * (WIDTH / 2 - 0.45), HEIGHT / 2 + 0.35, z], primerDark);
      }
    }
    for (const x of [-WIDTH / 2 + 0.13, WIDTH / 2 - 0.13]) {
      for (const z of [-LENGTH / 2 + 0.6, LENGTH / 2 - 0.6]) {
        const eye: Point3 = [x, HEIGHT + 0.3, z];
        solid.box([0.3, 0.6, 0.5], [x, HEIGHT + 0.2, z], hook).rod(eye, [0, HEIGHT + SLING_M, 0], 0.06, steel, 6);
      }
    }
  });
  return solid.build();
}

/** Zblocze według R3: żółte, z ciemnymi pasami, i hak. */
function createHook(): Object3D {
  const { hook, steel } = COLORS;
  return new SolidBuilder()
    .box([1.2, 1.3, 0.7], [0, 1.1, 0], hook)
    .box([1.22, 0.24, 0.72], [0, 1.35, 0], steel)
    .box([1.22, 0.24, 0.72], [0, 0.85, 0], steel)
    .rod([0, 0, 0], [0, 0.5, 0], 0.14, steel)
    .build();
}

/** Dwie liny o długości 1 m. Długość ustawia skala. */
function createRopes(): Object3D {
  const { steel } = COLORS;
  return new SolidBuilder()
    .box([0.1, 1, 0.1], [-0.35, 0.5, 0], steel)
    .box([0.1, 1, 0.1], [0.35, 0.5, 0], steel)
    .build();
}

/** Kratownica skierowana wzdłuż −Z: szeroka przy stopie, wąska na końcu. */
function createBoom(): Object3D {
  const { boom, rust } = COLORS;
  const solid = new SolidBuilder();
  const corner = (share: number, side: number, level: number): Point3 => {
    const half = 0.62 - 0.35 * share;
    return [side * half, level * half, -BOOM_M * share];
  };
  const bays = 14;
  for (const side of [-1, 1]) {
    for (const level of [-1, 1]) {
      solid.beam(corner(0, side, level), corner(1, side, level), 0.15, boom);
    }
    for (let bay = 0; bay < bays; bay++) {
      const [from, to] = [bay / bays, (bay + 1) / bays];
      const level = bay % 2 === 0 ? 1 : -1;
      solid
        .beam(corner(from, side, -level), corner(to, side, level), 0.09, boom)
        .beam(corner(from, -level, side), corner(to, level, side), 0.08, boom);
    }
  }
  return solid.rod([-0.5, 0, -BOOM_M], [0.5, 0, -BOOM_M], 0.7, rust, 14).build();
}
