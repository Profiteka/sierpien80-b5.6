import { Group, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry } from '@iwsdk/core';
import { type Point3, SolidBuilder } from '../solidBuilder.ts';
import { CAB, type CraneState, SPACE } from './craneState.ts';
import { openHull } from './hull.ts';
import { COLORS } from './palette.ts';

const { dlugosc_m: LENGTH, szerokosc_m: WIDTH, wysokosc_m: HEIGHT } = SPACE.ladunek;
const FLOOR = CAB.podloga_nad_ziemia_m;

/**
 * Wysięgnik w układzie osi żurawia, z wysokością liczoną od podłogi kabiny. Stopa jest nad dachem,
 * a czubek na tyle nisko, żeby gracz widział przez przednią szybę, na czym wisi ładunek.
 */
const BOOM_FOOT = { r: 1.2, y: 3.3 };
const BOOM_TIP_Y = 13.5;
const BOOM_M = Math.hypot(SPACE.podpory.promien_m - BOOM_FOOT.r, BOOM_TIP_Y - BOOM_FOOT.y);

/** Od haka do górnej krawędzi ładunku i od haka do zaczepu lin na zbloczu. */
const SLING_M = 4.5;
const BLOCK_M = 1.6;
const SHADE_M = 0.35;

/** Kołysanie: tłumione wahadło, które odchyla się przeciwnie do ruchu. Wychylenie w metrach przy ładunku. */
const SWAY = { perDegS: 0.16, stiffness: 1.5, damping: 0.9, lowLoadM: 4 } as const;

/**
 * Obrotowa część żurawia: wysięgnik nad dachem kabiny, liny, hak i ładunek. Obraca się wokół osi żurawia
 * i tylko ona się rusza. Liny, hak i ładunek wiszą na czubku jako jedno sztywne wahadło.
 */
export class Rigging {
  readonly object = new Group();

  private readonly boom = createBoom();
  private readonly pendulum = new Group();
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
    this.object.position.z = CAB.przed_osia_zurawia_m;
    this.boom.position.set(0, BOOM_FOOT.y, -BOOM_FOOT.r);
    this.shade.rotation.x = -Math.PI / 2;
    this.pendulum.add(this.ropes, this.hook, this.load);
    this.object.add(createTurntable(), this.boom, this.pendulum, this.shade);
  }

  update(deltaS: number, crane: CraneState): void {
    this.updateSway(deltaS, crane);
    const { radiusM } = crane;
    const loadY = crane.loadBottomM - FLOOR;
    const hookY = loadY + HEIGHT + SLING_M;

    this.object.rotation.y = (crane.slewDeg * Math.PI) / 180;
    const lift = Math.acos((radiusM - BOOM_FOOT.r) / BOOM_M);
    const tipY = BOOM_FOOT.y + BOOM_M * Math.sin(lift);
    this.boom.rotation.x = lift;

    // Zero wahadła jest na czubku wysięgnika, więc obrót odchyla liny, hak i ładunek razem.
    this.pendulum.position.set(0, tipY, -radiusM);
    this.pendulum.rotation.z = Math.atan(this.swayM / (tipY - loadY));
    this.ropes.scale.y = tipY - hookY - BLOCK_M;
    this.hook.position.y = hookY - tipY;
    this.load.position.y = loadY - tipY;

    // Cień pod ładunkiem pokazuje, nad czym wisi. Im niżej ładunek, tym cień ciemniejszy.
    this.shade.position.set(this.swayM, SHADE_M - FLOOR, -radiusM);
    this.shade.material.opacity = 0.55 - 0.02 * crane.loadBottomM;
  }

  /** Lekkie kołysanie po ruszeniu i zatrzymaniu. Tylko na oko: nie zmienia miejsca odłożenia. */
  private updateSway(deltaS: number, crane: CraneState): void {
    const slewDegS = this.lastSlewDeg === null || deltaS === 0 ? 0 : (crane.slewDeg - this.lastSlewDeg) / deltaS;
    this.lastSlewDeg = crane.slewDeg;
    // Obrót w lewo jest dodatni, a w układzie wysięgnika „w prawo” to oś X. Ładunek zostaje z tyłu.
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
    for (const side of [-1, 1]) {
      solid
        .box([0.5, 0.14, LENGTH], [side * (WIDTH / 2 - 0.2), HEIGHT, 0], primerDark)
        .box([0.12, 0.12, LENGTH - 0.6], [side * (WIDTH / 2 + 0.04), HEIGHT * 0.62, 0], primerDark);
    }
    for (const x of [-WIDTH / 2 + 0.2, WIDTH / 2 - 0.2]) {
      for (const z of [-LENGTH / 2 + 0.6, LENGTH / 2 - 0.6]) {
        const eye: Point3 = [x, HEIGHT + 0.35, z];
        solid.box([0.3, 0.6, 0.5], [x, HEIGHT + 0.25, z], hook).rod(eye, [0, HEIGHT + SLING_M, 0], 0.05, steel, 6);
      }
    }
  });
  return solid.build();
}

/** Zblocze według R3: żółte, z ciemnymi pasami, i hak. Zero jest tam, gdzie zbiegają się cztery liny. */
function createHook(): Object3D {
  const { hook, steel } = COLORS;
  return new SolidBuilder()
    .box([1.3, 1.1, 0.7], [0, 1.05, 0], hook)
    .box([1.32, 0.2, 0.72], [0, 1.28, 0], steel)
    .box([1.32, 0.2, 0.72], [0, 0.82, 0], steel)
    .rod([-0.35, 1.55, 0.2], [-0.35, 1.55, -0.2], 0.22, steel, 12)
    .rod([0.35, 1.55, 0.2], [0.35, 1.55, -0.2], 0.22, steel, 12)
    .rod([0, 0.1, 0], [0, 0.55, 0], 0.13, steel)
    .beam([0, 0.14, 0], [0.24, -0.02, 0], 0.17, steel)
    .beam([0.24, -0.04, 0], [0.12, -0.26, 0], 0.17, steel)
    .beam([0.14, -0.26, 0], [-0.16, -0.24, 0], 0.17, steel)
    .beam([-0.16, -0.26, 0], [-0.28, 0, 0], 0.14, steel)
    .build();
}

/** Dwie liny o długości 1 m, zwisające z czubka wysięgnika. Długość ustawia skala. */
function createRopes(): Object3D {
  const { steel } = COLORS;
  return new SolidBuilder()
    .box([0.09, 1, 0.09], [-0.35, -0.5, 0], steel)
    .box([0.09, 1, 0.09], [0.35, -0.5, 0], steel)
    .build();
}

/** Kratownica skierowana wzdłuż −Z: szeroka przy stopie, wąska na końcu, z krążkiem lin. */
function createBoom(): Object3D {
  const { boom, rust, steel } = COLORS;
  const solid = new SolidBuilder();
  const corner = (share: number, side: number, level: number): Point3 => {
    const half = 0.75 - 0.4 * share;
    return [side * half, level * half, -BOOM_M * share];
  };
  const bays = 12;
  for (const side of [-1, 1]) {
    for (const level of [-1, 1]) {
      solid.beam(corner(0, side, level), corner(1, side, level), 0.16, boom);
    }
    for (let bay = 0; bay < bays; bay++) {
      const [from, to] = [bay / bays, (bay + 1) / bays];
      const level = bay % 2 === 0 ? 1 : -1;
      solid
        .beam(corner(from, side, -level), corner(to, side, level), 0.09, boom)
        .beam(corner(from, -level, side), corner(to, level, side), 0.08, boom);
    }
  }
  for (const side of [-0.35, 0.35]) {
    solid.rod([side - 0.12, 0.1, -BOOM_M], [side + 0.12, 0.1, -BOOM_M], 0.62, rust, 18);
  }
  return solid.rod([-0.6, 0.1, -BOOM_M], [0.6, 0.1, -BOOM_M], 0.12, steel).build();
}

/** Obrotnica nad dachem kabiny, a za nią maszynownia. Gracz widzi je przez dach i za plecami. */
function createTurntable(): Object3D {
  const { crane, craneDark, rust } = COLORS;
  return new SolidBuilder()
    .rod([0, 2.32, 0], [0, 2.62, 0], 2.5, rust, 24)
    .rod([0, 2.6, 0], [0, 2.95, 0], 2.1, craneDark, 24)
    .box([4.6, 3.4, 5.6], [0, 4.6, 4], crane)
    .box([4.8, 0.2, 5.8], [0, 6.4, 4], craneDark)
    .beam([-0.75, 2.9, -BOOM_FOOT.r], [-0.75, 2.9, 1.4], 0.35, craneDark)
    .beam([0.75, 2.9, -BOOM_FOOT.r], [0.75, 2.9, 1.4], 0.35, craneDark)
    .rod([-1, BOOM_FOOT.y, -BOOM_FOOT.r], [1, BOOM_FOOT.y, -BOOM_FOOT.r], 0.22, rust, 12)
    .build();
}
