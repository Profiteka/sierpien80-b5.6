import scena2 from '../../../../content/scena2.json' with { type: 'json' };
import { Actor } from '../../people/actor.ts';
import type { Crowd } from '../../people/crowd.ts';
import { towards, turnBetween } from '../../people/journey.ts';
import type { MoveLibrary, MoveName } from '../../people/moveLibrary.ts';
import type { Point2, Point3 } from '../../solidBuilder.ts';
import { playerPlace, SPACE } from '../gateSpace.ts';

/** Do kogo zwraca się gracz. Od tego zależy, którą kwestię usłyszy. */
export type Addressee = 'kobieta' | 'mezczyzna' | 'stoczniowiec';

const PLAYER = playerPlace('w_tlumie');
const GATE: Point2 = [0, SPACE.brama.z_m];
/** Mieszkańcy, których można zapytać, stoją półbokiem: widzą i bramę, i gracza. */
const HALF_TURNED = 0.55;

const POINTING = ['pokazuje_w_lewo', 'pokazuje_w_prawo', 'pokazuje_przed_siebie_w_lewo', 'pokazuje_przed_siebie_w_prawo'] as const;
export const SPEAKER_MOVES: readonly MoveName[] = [...POINTING, 'rozmawia', 'macha', ...scena2.ludzie.rozmowcy.map(({ ruch }) => ruch as MoveName)];

/** Osoba, którą gracz może wskazać i zapytać. */
export class Speaker {
  readonly kind: Addressee;
  readonly place: Point2;
  readonly actor: Actor;
  /** Czy gracz ją właśnie wskazuje. Wtedy na niego patrzy, jak ktoś, kto czuje na sobie czyjś wzrok. */
  isNoticed = false;

  private readonly crowd: Crowd;
  private readonly restingMove: MoveName;
  /** Zwrot, gdy nikt o nic nie pyta, i gdy gracz szuka rozmówcy. */
  private readonly facings: { alone: number; open: number; answering: number };
  private readonly gesture: MoveName;
  private isOpen = false;
  private isFacingPlayer = false;

  constructor(crowd: Crowd, moves: MoveLibrary, person: number, { kogo, x_m, z_m, ruch }: (typeof scena2.ludzie.rozmowcy)[number]) {
    this.crowd = crowd;
    this.kind = kogo as Addressee;
    this.place = [x_m, z_m];
    this.restingMove = ruch as MoveName;
    const isWorker = this.kind === 'stoczniowiec';
    const answering = towards(this.place, PLAYER);
    const alone = isWorker ? 0 : towards(this.place, GATE);
    this.facings = { alone, answering, open: turnBetween(alone, answering, isWorker ? 0.4 : HALF_TURNED) };
    this.gesture = isWorker ? 'rozmawia' : pointingAt(this.place, answering);
    this.actor = new Actor(crowd, moves, person, { x: x_m, z: z_m, facing: alone }, this.restingMove, (person * 0.37) % 1);
  }

  /** Mieszkańcy zwracają się trochę do gracza, gdy może ich zapytać. */
  setOpen(isOpen: boolean): void {
    this.isOpen = isOpen;
    this.rest();
  }

  /** Odwraca się do gracza i odpowiada: mieszkaniec pokazuje przy tym bramę. */
  answer(): void {
    this.facePlayer(this.gesture);
  }

  /** Macha do gracza, żeby zwrócić jego uwagę. */
  beckon(): void {
    this.facePlayer('macha');
  }

  rest(): void {
    this.isFacingPlayer = false;
    this.actor.turnTo(this.isOpen ? this.facings.open : this.facings.alone);
    this.actor.perform(this.restingMove);
  }

  highlight(strength: number): void {
    this.crowd.highlight(this.actor.person, strength);
  }

  /** @param playersEyes oczy gracza, na które patrzy, gdy z nim rozmawia. `null` zostawia wzrok komuś innemu. */
  update(deltaS: number, playersEyes: Point3 | null): void {
    if (playersEyes) {
      this.actor.lookAt(this.isFacingPlayer || this.isNoticed ? playersEyes : null);
    }
    this.actor.update(deltaS);
  }

  private facePlayer(move: MoveName): void {
    this.isFacingPlayer = true;
    this.actor.turnTo(this.facings.answering);
    this.actor.perform(move);
  }
}

/** Wybiera rękę i kierunek gestu zależnie od tego, gdzie jest brama względem kogoś, kto patrzy na gracza. */
function pointingAt(place: Point2, facing: number): MoveName {
  const turn = turnBetween(0, towards(place, GATE) - facing, 1);
  const isAhead = Math.abs(turn) < 1.2;
  return POINTING[(isAhead ? 2 : 0) + (turn > 0 ? 0 : 1)];
}
