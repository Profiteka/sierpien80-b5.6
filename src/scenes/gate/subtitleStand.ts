import { Group } from '@iwsdk/core';
import { radians, shorterWay } from '../../angles.ts';
import { TEXT_DEG } from '../../config.ts';
import { GazeFollower } from '../../ui/gazeFollower.ts';
import { type Subtitle, SubtitlePlate } from '../../ui/subtitlePlate.ts';
import { sizeForAngle } from '../../ui/textPanel.ts';
import type { Point2 } from '../solidBuilder.ts';
import { type PlayerPlace, playerPlace, SPACE } from './gateSpace.ts';

/** Tabliczka, która krąży wokół gracza, trochę poniżej wzroku. Przed kratą wisi niżej, żeby nie zasłaniać dłoni z kartkami. */
const AROUND = { widthM: 1.1, distanceM: 1.2, pitch: radians(-13), pitchBelowHands: radians(-20) } as const;
/** Przy kracie nie ma na nią miejsca, więc inna tabliczka wisi na prętach, z lewej strony brata. */
const AT_BARS = { widthM: 0.44, asideM: 0.33, beforeBarsM: 0.12, aboveEyesM: 0.06, yaw: radians(20), textDeg: 1.4 } as const;
/** Tabliczka staje pod osobą, która mówi, jeśli gracz ma ją w polu widzenia. */
const IN_VIEW = radians(42);

/** Napisy i polecenia w scenie 2: pod osobą, która mówi, albo tam, gdzie gracz patrzy. */
export class SubtitleStand {
  readonly object = new Group();

  private readonly around = createPlate(AROUND.widthM, AROUND.distanceM, TEXT_DEG.subtitle);
  private readonly atBars = createPlate(AT_BARS.widthM, Math.hypot(AT_BARS.asideM, playerToBarsM()), AT_BARS.textDeg);
  private readonly direction = new GazeFollower();
  private player: Point2 = [0, 0];
  private eyesM = 0;
  private isAtBars = false;
  private pitch: number = AROUND.pitch;
  private hasMoved = false;

  constructor() {
    this.object.add(this.around.object, this.atBars.object);
  }

  /** Nowy etap: gracz mógł zmienić miejsce i patrzeć teraz gdzie indziej. */
  begin(place: PlayerPlace, eyesM: number): void {
    this.hasMoved = true;
    this.player = playerPlace(place);
    this.eyesM = eyesM;
    this.isAtBars = place === 'przy_kracie';
    this.pitch = place === 'przed_krata' ? AROUND.pitchBelowHands : AROUND.pitch;
    const [x] = this.player;
    this.atBars.object.position.set(x - AT_BARS.asideM, eyesM + AT_BARS.aboveEyesM, SPACE.brama.z_m + AT_BARS.beforeBarsM);
    this.atBars.object.rotation.y = AT_BARS.yaw;
  }

  /**
   * @param gazeYaw kierunek, w którym patrzy gracz
   * @param voice miejsce osoby, która mówi, albo `null`, gdy to lektor
   */
  update(deltaS: number, gazeYaw: number, voice: Point2 | null, subtitle: Subtitle | null, task: string | null): void {
    const [used, unused] = this.isAtBars ? [this.atBars, this.around] : [this.around, this.atBars];
    unused.show(null);
    const wasHidden = !used.object.visible;
    used.show(subtitle, task);
    const wanted = this.wantedYaw(gazeYaw, voice);
    if (wasHidden || this.hasMoved) {
      this.hasMoved = false;
      this.direction.jumpTo(wanted);
    } else {
      this.direction.update(deltaS, wanted);
    }
    this.placeAround(this.direction.yaw);
  }

  private wantedYaw(gazeYaw: number, voice: Point2 | null): number {
    if (voice === null) {
      return gazeYaw;
    }
    const [x, z] = this.player;
    const voiceYaw = Math.atan2(x - voice[0], z - voice[1]);
    return Math.abs(shorterWay(voiceYaw - gazeYaw)) < IN_VIEW ? voiceYaw : gazeYaw;
  }

  private placeAround(yaw: number): void {
    const { pitch } = this;
    const { distanceM } = AROUND;
    const [x, z] = this.player;
    const forwardM = distanceM * Math.cos(pitch);
    const { object } = this.around;
    object.position.set(x - Math.sin(yaw) * forwardM, this.eyesM + distanceM * Math.sin(pitch), z - Math.cos(yaw) * forwardM);
    object.rotation.set(pitch, yaw, 0, 'YXZ');
  }
}

function createPlate(widthM: number, distanceM: number, textDeg: number): SubtitlePlate {
  return new SubtitlePlate(widthM, sizeForAngle(textDeg, distanceM), { hasSpeakers: true });
}

function playerToBarsM(): number {
  return playerPlace('przy_kracie')[1] - SPACE.brama.z_m - AT_BARS.beforeBarsM;
}
