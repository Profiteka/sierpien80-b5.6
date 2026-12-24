import { type Object3D, Quaternion, Vector3 } from 'three';

/** Miejsce gracza w scenie: punkt na podłodze i kierunek patrzenia (0 to strona −Z). */
export interface PlayerStart {
  position: readonly [number, number, number];
  yaw: number;
}

const FORWARD = new Vector3(0, 0, -1);
const UP = new Vector3(0, 1, 0);
/** Poniżej tej długości rzut wzroku na podłogę nie mówi, dokąd zwrócona jest twarz. */
const MIN_HORIZONTAL = 0.3;

/** Kierunek, w którym zwrócona jest głowa, jako obrót wokół osi pionowej. */
export function headYaw(orientation: Quaternion): number {
  const look = FORWARD.clone().applyQuaternion(orientation);
  if (Math.hypot(look.x, look.z) < MIN_HORIZONTAL) {
    // Gracz patrzy w podłogę albo w sufit. Kierunek twarzy pokazuje wtedy czubek głowy:
    // przy patrzeniu w dół wychyla się do przodu, przy patrzeniu w górę do tyłu.
    const towardsFace = look.y < 0 ? 1 : -1;
    look.copy(UP).applyQuaternion(orientation).multiplyScalar(towardsFace);
  }
  return Math.atan2(-look.x, -look.z);
}

/**
 * Przesuwa i obraca początek układu gracza tak, żeby głowa znalazła się nad punktem startu
 * i patrzyła w kierunku sceny. Gracz może stać w dowolnym miejscu pokoju.
 * Wysokość zostaje bez zmian: podłoga sceny pokrywa się z prawdziwą.
 */
export function placePlayer(origin: Object3D, head: Object3D, start: PlayerStart): void {
  const rotation = new Quaternion().setFromAxisAngle(UP, start.yaw - headYaw(head.quaternion));
  const offset = new Vector3(head.position.x, 0, head.position.z).applyQuaternion(rotation);
  origin.quaternion.copy(rotation);
  origin.position.set(...start.position).sub(offset);
}
