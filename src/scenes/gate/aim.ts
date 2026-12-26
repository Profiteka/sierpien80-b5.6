import { type Ray, Vector3 } from 'three';
import { radians } from '../../angles.ts';
import type { Point2 } from '../solidBuilder.ts';

/** Osoba jako cel: pionowy odcinek od kolan do dymku nad głową i połowa szerokości ciała. */
const BODY = { bottomM: 0.4, topM: 2.2, radiusM: 0.24 } as const;
/** O tyle można chybić. Dłoń zawsze trochę drży, a dalsza osoba jest mała. */
const MOST_MISSED = Math.tan(radians(4));

export interface Aim {
  /** Numer osoby na liście. */
  target: number;
  /** Miejsce na osobie, na którym kończy się promień. */
  point: Vector3;
}

const scratch = { knees: new Vector3(), top: new Vector3(), onRay: new Vector3(), onBody: new Vector3() };

/** Wybiera osobę, w którą celuje promień: najbliższą z trafionych, a bez nich tę, od której chybił najmniej. */
export function aimAt(ray: Ray, places: readonly Point2[]): Aim | null {
  const { knees, top, onRay, onBody } = scratch;
  let best: (Aim & { missed: number; reachM: number }) | null = null;
  for (const [target, [x, z]] of places.entries()) {
    knees.set(x, BODY.bottomM, z);
    top.set(x, BODY.topM, z);
    // Przy idealnym trafieniu wynik bywa odrobinę mniejszy od zera.
    const missM = Math.sqrt(Math.max(0, ray.distanceSqToSegment(knees, top, onRay, onBody)));
    const reachM = onRay.distanceTo(ray.origin);
    // Do kogoś za plecami kontrolera zasięg wynosi zero, więc wychodzi nieskończoność.
    const missed = Math.max(0, missM - BODY.radiusM) / reachM;
    const isBetter = best === null || missed < best.missed || (missed === best.missed && reachM < best.reachM);
    if (missed < MOST_MISSED && isBetter) {
      best = { target, missed, reachM, point: onBody.clone().lerp(ray.origin, BODY.radiusM / reachM) };
    }
  }
  return best;
}
