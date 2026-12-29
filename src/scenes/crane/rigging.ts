import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { BLOCK_M, BOOM_FOOT, BOOM_M, createBoom, createHook, createLoad, createRopes, createTurntable, SLING_M } from './craneParts.ts';
import { CAB, type CraneState, SPACE } from './craneState.ts';

const { dlugosc_m: LENGTH, szerokosc_m: WIDTH, wysokosc_m: HEIGHT } = SPACE.ladunek;
const FLOOR = CAB.podloga_nad_ziemia_m;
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
    const turntable = createTurntable();
    this.pendulum.add(this.ropes, this.hook, this.load);
    this.object.add(turntable, this.boom, this.pendulum, this.shade);
    // Te same nazwy mają części w pliku `scena1-zuraw.glb`.
    const parts = { zuraw: this.object, obrotnica: turntable, wysiegnik: this.boom, wahadlo: this.pendulum, liny: this.ropes, hak: this.hook, ladunek: this.load };
    Object.entries(parts).forEach(([name, part]) => (part.name = name));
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
