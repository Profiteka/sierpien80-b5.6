import { DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry } from '@iwsdk/core';
import scena1 from '../../../../content/scena1.json' with { type: 'json' };
import { type Point3, SolidBuilder } from '../../solidBuilder.ts';
import { CAB, type CraneCommand } from '../craneState.ts';
import { COLORS } from '../palette.ts';
import { SHOULDER_M } from './figure.ts';

const { x_m: X, z_m: Z, wzrost_wzgledem_innych: SCALE } = scena1.ludzie.sygnalista;

/** Wychylenie ręki od tułowia w stopniach: w spoczynku, przy pokazywaniu strony i przy opuszczaniu. */
const ARM_DEG = { rest: 7, side: 84, down: 34 } as const;
/** Ruch wskazującej ręki w górę i w dół. */
const WAVE_DEG = 15;
const WAVE_PER_S = 0.75;
const ARM_SPEED = 6;

/**
 * Sygnalista na dole. Pokazuje rękami ruch, o który prosi polecenie: rękę wyciągniętą w stronę, w którą
 * ma się obrócić żuraw, albo obie ręce opuszczone, gdy trzeba opuścić ładunek. Jest trochę wyższy
 * od innych i stoi w żółtym okręgu, żeby gracz znalazł go z góry.
 */
export class Signalman {
  readonly object = new Group();

  private readonly arms: Record<-1 | 1, Mesh>;
  private readonly ring = new Mesh(
    new RingGeometry(1.75, 2.15, 40),
    new MeshBasicMaterial({ color: COLORS.hint, side: DoubleSide, toneMapped: false }),
  );
  private clockS = 0;

  constructor() {
    this.arms = { '-1': createArm(-1), 1: createArm(1) } as Record<-1 | 1, Mesh>;
    const figure = new Group();
    figure.add(createBody(), this.arms[-1], this.arms[1]);
    figure.scale.setScalar(SCALE);
    // Stoi twarzą do kabiny, więc jego oś X zgadza się z prawą stroną gracza.
    this.object.position.set(X, 0, Z);
    this.object.rotation.y = Math.atan2(-X, -CAB.przed_osia_zurawia_m - Z);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.12;
    this.object.add(figure, this.ring);
  }

  update(deltaS: number, { slew, hoist }: CraneCommand): void {
    this.clockS += deltaS;
    const wave = WAVE_DEG * Math.sin(this.clockS * WAVE_PER_S * 2 * Math.PI);
    for (const side of [-1, 1] as const) {
      // Dodatni obrót to lewa strona gracza.
      const isPointing = slew !== 0 && Math.sign(slew) === -side;
      const degrees = hoist < 0 ? ARM_DEG.down + wave : isPointing ? ARM_DEG.side + wave : ARM_DEG.rest;
      const { rotation } = this.arms[side];
      rotation.z += (side * ((degrees * Math.PI) / 180) - rotation.z) * Math.min(1, deltaS * ARM_SPEED);
    }
    this.ring.visible = slew !== 0 || hoist !== 0;
    this.ring.scale.setScalar(1 + 0.08 * Math.sin(this.clockS * Math.PI));
  }
}

function createBody(): Mesh {
  const { suit, suitDark, skin, white, rubber } = COLORS;
  const solid = new SolidBuilder()
    .box([0.46, 0.6, 0.3], [0, 1.15, 0], suit)
    .box([0.42, 0.1, 0.29], [0, 0.86, 0], suitDark)
    .box([0.48, 0.09, 0.31], [0, 1.02, 0], white)
    .box([0.2, 0.2, 0.2], [0, 1.56, 0.01], skin)
    .rod([0, 1.63, 0.03], [0, 1.66, 0.03], 0.21, white, 12)
    .rod([0, 1.65, 0], [0, 1.72, 0], 0.175, white, 12)
    .rod([0, 1.72, 0], [0, 1.79, 0], 0.13, white, 12);
  for (const side of [-1, 1]) {
    solid.box([0.18, 0.76, 0.2], [side * 0.14, 0.48, 0], suit).box([0.18, 0.13, 0.3], [side * 0.14, 0.065, 0.03], rubber);
  }
  return solid.build();
}

/** Ręka zwisająca od barku, z białą rękawicą. */
function createArm(side: number): Mesh {
  const { suit, white } = COLORS;
  const hang = (y: number): Point3 => [side * 0.05, y, 0];
  const arm = new SolidBuilder()
    .box([0.14, 0.5, 0.16], hang(-0.25), suit)
    .box([0.17, 0.26, 0.19], hang(-0.62), white)
    .build();
  arm.position.set(side * 0.26, SHOULDER_M, 0);
  return arm;
}
