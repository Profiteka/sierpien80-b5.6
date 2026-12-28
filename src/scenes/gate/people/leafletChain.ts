import type { Crowd } from '../../people/crowd.ts';
import { PASS_M } from '../../people/gateMoves.ts';
import { towards } from '../../people/journey.ts';
import type { MoveName } from '../../people/moveLibrary.ts';
import type { Performer } from '../../people/performer.ts';
import type { Point3 } from '../../solidBuilder.ts';

export const LEAFLET_MOVES: readonly MoveName[] = [
  'trzyma_kartki',
  'siega_po_kartki',
  'podaje_kartki',
  'drepcze_z_kartkami',
  'czyta_kartke',
];

/** Tyle każdy trzyma plik, zanim poda go dalej. */
const HOLDS_S = 0.5;

/**
 * Plik kartek z komunikatami idzie z rąk do rąk (F2-08): od stoczniowca, między prętami bramy, w głąb tłumu.
 * Każdy bierze jedną kartkę i podaje resztę sąsiadowi. Następny krok zaczyna się dopiero wtedy, gdy obie osoby
 * skończyły ruch, więc plik nie przeskakuje między dłońmi.
 */
export class LeafletChain {
  private readonly crowd: Crowd;
  private readonly people: readonly Performer[];
  /** Plik jest osobną postacią, która naśladuje tego, kto go trzyma. */
  private readonly stack: number;
  private holder = 0;
  private heldS = 0;
  private step: 'waiting' | 'holding' | 'reaching' | 'gripping' | 'finished' = 'waiting';

  constructor(crowd: Crowd, people: readonly Performer[], stack: number) {
    this.crowd = crowd;
    this.people = people;
    this.stack = stack;
    const [first, second] = people;
    first.turnTo(towards(first.place, second.place));
  }

  start(): void {
    if (this.step === 'waiting') {
      this.step = 'holding';
    }
  }

  /** Wywołuj po ustawieniu ludzi. Zwraca miejsce, w którym plik właśnie zmienił właściciela. */
  update(deltaS: number): Point3 | null {
    const [giver, receiver] = [this.people[this.holder], this.people[this.holder + 1]];
    let passedAt: Point3 | null = null;
    if (this.step === 'holding') {
      this.heldS += deltaS;
      if (this.heldS > HOLDS_S) {
        this.reach();
      }
    } else if (this.step === 'reaching' && giver.isSettled && receiver.isSettled) {
      // Kartka, którą odbiorca zostawi dla siebie, pojawia się w jego dłoni schowana w pliku.
      receiver.perform('podaje_kartki', 'drepcze_z_kartkami');
      this.step = 'gripping';
    } else if (this.step === 'gripping' && receiver.isSettled) {
      giver.perform('czyta_kartke');
      receiver.perform('trzyma_kartki');
      passedAt = between(giver, receiver);
      this.holder++;
      this.heldS = 0;
      // Reszta pliku zostaje u ostatniej osoby.
      this.step = this.holder + 1 < this.people.length ? 'holding' : 'finished';
    }
    this.crowd.copy(this.people[this.holder].person, this.stack);
    return passedAt;
  }

  /** Obie osoby odwracają się do siebie i wyciągają ręce, a następna w kolejce już na nie patrzy. */
  private reach(): void {
    const [giver, receiver, following] = this.people.slice(this.holder);
    giver.turnTo(towards(giver.place, receiver.place));
    giver.perform('podaje_kartki', 'drepcze_z_kartkami');
    receiver.turnTo(towards(receiver.place, giver.place));
    receiver.perform('siega_po_kartki');
    following?.turnTo(towards(following.place, receiver.place));
    this.step = 'reaching';
  }
}

function between(giver: Performer, receiver: Performer): Point3 {
  return [(giver.place[0] + receiver.place[0]) / 2, PASS_M.height, (giver.place[1] + receiver.place[1]) / 2];
}
