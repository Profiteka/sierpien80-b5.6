import { InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from '@iwsdk/core';
import { HINT_COLOR } from '../../config.ts';
import { canvasTexture, createCanvas } from '../../ui/canvas.ts';
import { towards } from '../people/journey.ts';
import { playerPlace } from './gateSpace.ts';
import type { Speaker } from './people/speaker.ts';

const SIZE_M = 0.3;
const HEIGHT_M = 2.08;
/** Stoczniowiec stoi za kratą, więc jego dymek jest wysunięty przed pręty. */
const AHEAD_OF_BARS_M = 0.55;
/** Wielkość dymku: ktoś, kogo można zapytać, ktoś wskazany promieniem i ktoś, kto już odpowiedział. */
const SCALE = { waiting: 1, aimed: 1.35, answered: 0.6 } as const;
/** Dymki, na które gracz ma teraz zwrócić uwagę, są większe i pulsują. */
const URGENT = { scale: 1.3, swing: 0.16 } as const;
const GROWTH_PER_S = 9;

/** Obiekty do obliczeń, wspólne dla wszystkich klatek. */
const scratch = { matrix: new Matrix4(), size: new Vector3() };

/** Żółte dymki nad ludźmi, których można zapytać. */
export class SpeakerMarks {
  readonly object: InstancedMesh;

  private readonly speakers: readonly Speaker[];
  private readonly places: readonly { at: Vector3; turn: Quaternion }[];
  private readonly scales: number[];
  private readonly answered = new Set<Speaker>();
  private clockS = 0;

  constructor(speakers: readonly Speaker[]) {
    const player = playerPlace('w_tlumie');
    this.speakers = speakers;
    this.scales = speakers.map(() => 0);
    this.places = speakers.map(({ kind, place: [x, z] }) => {
      const yaw = towards([x, z], player);
      const ahead = kind === 'stoczniowiec' ? AHEAD_OF_BARS_M : 0;
      return {
        at: new Vector3(x + Math.sin(yaw) * ahead, HEIGHT_M, z + Math.cos(yaw) * ahead),
        turn: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw),
      };
    });
    this.object = new InstancedMesh(
      new PlaneGeometry(SIZE_M, SIZE_M),
      new MeshBasicMaterial({ map: createBubbleTexture(), transparent: true, depthWrite: false, fog: false, toneMapped: false }),
      speakers.length,
    );
    // Dymki są rozrzucone wokół gracza, więc zawsze któryś jest w polu widzenia.
    this.object.frustumCulled = false;
    // Poświaty żarówek rysują się wcześniej, żeby nie prześwitywały przez dymki.
    this.object.renderOrder = 5;
  }

  /** Ta osoba już odpowiedziała. Jej dymek maleje, ale dalej można ją zapytać. */
  setAnswered(speaker: Speaker): void {
    this.answered.add(speaker);
  }

  /**
   * @param isOpen czy teraz można pytać ludzi
   * @param isAimedAt czy gracz celuje w osobę o tym numerze
   * @param isUrgent czy tę osobę trzeba pokazać wyraźniej
   */
  update(deltaS: number, isOpen: boolean, isAimedAt: (person: number) => boolean, isUrgent: (speaker: Speaker) => boolean): void {
    this.clockS += deltaS;
    this.speakers.forEach((speaker, person) => {
      const wanted = isOpen ? this.sizeOf(speaker, isAimedAt(person), isUrgent(speaker)) : 0;
      this.scales[person] += (wanted - this.scales[person]) * Math.min(1, deltaS * GROWTH_PER_S);
      const { at, turn } = this.places[person];
      this.object.setMatrixAt(person, scratch.matrix.compose(at, turn, scratch.size.setScalar(this.scales[person])));
    });
    this.object.instanceMatrix.needsUpdate = true;
    this.object.visible = this.scales.some((scale) => scale > 0.01);
  }

  private sizeOf(speaker: Speaker, isAimed: boolean, isUrgent: boolean): number {
    if (isAimed) {
      return SCALE.aimed;
    }
    if (isUrgent) {
      return URGENT.scale + URGENT.swing * Math.sin(this.clockS * Math.PI * 2);
    }
    return this.answered.has(speaker) ? SCALE.answered : SCALE.waiting;
  }
}

/** Dymek rozmowy z trzema kropkami. Nie ma w nim tekstu, więc nie trzeba go tłumaczyć. */
function createBubbleTexture() {
  const brush = createCanvas(256, 256);
  brush.fillStyle = HINT_COLOR;
  brush.strokeStyle = '#241d3a';
  brush.lineWidth = 13;
  brush.lineJoin = 'round';
  brush.beginPath();
  brush.moveTo(100, 184);
  brush.lineTo(120, 236);
  brush.lineTo(156, 184);
  brush.arcTo(242, 184, 242, 100, 56);
  brush.arcTo(242, 32, 128, 32, 56);
  brush.arcTo(14, 32, 14, 110, 56);
  brush.arcTo(14, 184, 100, 184, 56);
  brush.closePath();
  brush.stroke();
  brush.fill();
  brush.fillStyle = '#241d3a';
  for (const x of [76, 128, 180]) {
    brush.beginPath();
    brush.arc(x, 108, 16, 0, 2 * Math.PI);
    brush.fill();
  }
  return canvasTexture(brush);
}
