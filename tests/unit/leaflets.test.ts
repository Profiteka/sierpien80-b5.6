import assert from 'node:assert/strict';
import { test } from 'node:test';
import scena2 from '../../content/scena2.json' with { type: 'json' };
import { getScene } from '../../src/content/scenes.ts';
import { barsOfWing, playerPlace, SPACE } from '../../src/scenes/gate/gateSpace.ts';
import { LEAFLET_MOVES, LeafletChain } from '../../src/scenes/gate/people/leafletChain.ts';
import { distance, PASSERS } from '../../src/scenes/gate/people/layout.ts';
import type { Crowd } from '../../src/scenes/people/crowd.ts';
import { PASS_M } from '../../src/scenes/people/gateMoves.ts';
import { MoveLibrary, type MoveName, MOVES } from '../../src/scenes/people/moveLibrary.ts';
import { mix, mixPoint } from '../../src/scenes/people/moves.ts';
import { Performer } from '../../src/scenes/people/performer.ts';
import type { Point2, Point3 } from '../../src/scenes/solidBuilder.ts';

const { lancuch: CHAIN, odstep_m: APART_M } = scena2.ludzie.kartki;
const PLACES = CHAIN.map(({ id }): Point2 => {
  const speaker = scena2.ludzie.rozmowcy.find((one) => one.id === id);
  return speaker ? [speaker.x_m, speaker.z_m] : PASSERS.find((one) => one.id === id)!.place;
});
const FRAME_S = 1 / 72;
/** Tyle zostaje do końca etapu, gdy kartki ruszają: przerwa i kwestia lektora, która o nich mówi. */
const STAGE_LEFT_S = (() => {
  const { etapy, kwestie } = getScene(2);
  const steps = etapy.flatMap(({ przebieg }) => przebieg);
  const { kwestia, po_s = 0 } = steps[steps.findIndex(({ zdarzenie }) => zdarzenie === 'kartki') + 1];
  return po_s + kwestie.find(({ id }) => id === kwestia)!.czas_s;
})();

/** Zapis tłumu bez karty graficznej: wystarczy, żeby policzyć, gdzie widać plik kartek. */
class RecordedCrowd {
  private readonly people = new Map<number, { at: Point3; facing: number; moves: [number, number, number] }>();
  private readonly names: readonly MoveName[];

  constructor(names: readonly MoveName[]) {
    this.names = [...new Set(names)];
  }

  place(person: number, x: number, y: number, z: number, facing: number): void {
    this.people.set(person, { moves: [0, 0, 0], ...this.people.get(person), at: [x, y, z], facing });
  }

  move(person: number, current: number, next = current, share = 0): void {
    this.people.get(person)!.moves = [current, next, share];
  }

  copy(source: number, target: number): void {
    this.people.set(target, structuredClone(this.people.get(source)!));
  }

  propOf(person: number): { at: Point3; scale: number } {
    const { at: [x, y, z], facing, moves: [current, next, share] } = this.people.get(person)!;
    const [from, to] = [current, next].map((value) => MOVES[this.names[Math.floor(value)]].pose(value % 1));
    const [aside, up, ahead] = mixPoint(from.prop, to.prop, share);
    const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
    return { at: [x + aside * cos + ahead * sin, y + up, z - aside * sin + ahead * cos], scale: mix(from.propScale, to.propScale, share) };
  }
}

test('sąsiedzi w łańcuchu stoją na odległość dwóch wyciągniętych rąk', () => {
  assert.ok(Math.abs(APART_M - 2 * PASS_M.ahead) < 0.001);
  for (const [index, place] of PLACES.slice(1).entries()) {
    const apart = distance(place, PLACES[index]);
    assert.ok(Math.abs(apart - APART_M) < 0.003, `${CHAIN[index + 1].id} stoi ${apart.toFixed(3)} m od poprzedniej osoby`);
  }
});

test('kartki przechodzą przez bramę w środku przerwy między prętami', () => {
  const inside = PLACES.findLastIndex(([, z]) => z < SPACE.brama.z_m);
  const [[fromX, fromZ], [toX, toZ]] = [PLACES[inside], PLACES[inside + 1]];
  const x = fromX + ((SPACE.brama.z_m - fromZ) / (toZ - fromZ)) * (toX - fromX);
  const nearestBar = Math.min(...barsOfWing().flatMap((bar) => [Math.abs(x - bar), Math.abs(x + bar)]));
  assert.ok(Math.abs(nearestBar - SPACE.brama.odstep_pretow_m / 2) < 0.005, `do najbliższego pręta jest ${nearestBar.toFixed(3)} m`);
});

test('ludzie z kartkami nie stoją tuż przy graczu', () => {
  for (const place of ['przed_krata', 'przy_kracie'] as const) {
    for (const { id, place: spot } of PASSERS) {
      const awayM = distance(spot, playerPlace(place));
      assert.ok(awayM > SPACE.miejsca_gracza[place].wolne_wokol_m, `${id} stoi za blisko miejsca „${place}”`);
    }
  }
});

test('plik obchodzi wszystkich, nie skacze i zdąży przed końcem etapu', () => {
  const names: MoveName[] = [...LEAFLET_MOVES, 'drepcze', 'stoi'];
  const recorded = new RecordedCrowd(names);
  const crowd = recorded as unknown as Crowd;
  const moves = new MoveLibrary(names);
  const people = PLACES.map(([x, z], person) => {
    const facing = z < SPACE.brama.z_m ? 0 : Math.PI;
    return new Performer(crowd, moves, person, { x, z, facing }, person === 0 ? 'trzyma_kartki' : 'stoi');
  });
  const stack = people.length;
  const chain = new LeafletChain(crowd, people, stack);

  const advance = () => {
    people.forEach((one) => one.update(FRAME_S));
    return chain.update(FRAME_S);
  };
  for (let i = 0; i < 3 / FRAME_S; i++) {
    assert.equal(advance(), null, 'przed sygnałem nikt nie podaje kartek');
  }
  chain.start();
  let [clockS, passes, last] = [0, 0, recorded.propOf(stack)];
  while (passes < people.length - 1) {
    clockS += FRAME_S;
    assert.ok(clockS < STAGE_LEFT_S - 1, 'kartki idą za wolno');
    if (advance()) {
      passes++;
    }
    const now = recorded.propOf(stack);
    assert.ok(Math.hypot(...now.at.map((value, axis) => value - last.at[axis])) < 0.03, `plik przeskoczył po ${clockS.toFixed(2)} s`);
    assert.ok(now.scale > 0.999, `plik zmalał po ${clockS.toFixed(2)} s`);
    last = now;
  }
  assert.equal(advance(), null, 'reszta pliku zostaje u ostatniej osoby');
});
