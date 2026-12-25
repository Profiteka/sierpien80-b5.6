import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAB, CraneState, SPACE } from '../../src/scenes/crane/craneState.ts';
import { isOnLand } from '../../src/scenes/crane/yard/shore.ts';

const FRAME_S = 1 / 72;

function distance({ promien_m, kat_deg }: { promien_m: number; kat_deg: number }): [number, number] {
  const angle = (kat_deg * Math.PI) / 180;
  return [-Math.sin(angle) * promien_m, -Math.cos(angle) * promien_m];
}

test('układ sceny 1 trzyma się wymiarów z dokumentacji', () => {
  const { plac, podpory, ladunek, tolerancja, hale, brama, zuraw_z_syrena: siren } = SPACE;
  for (const eyesM of [1.1, 1.75]) {
    const height = CAB.podloga_nad_ziemia_m + eyesM;
    assert.ok(height >= 30 && height <= 35, `oczy na wysokości ${height} m`);
  }
  assert.deepEqual([plac.promien_m, podpory.promien_m], [28, 30]);
  assert.ok(distance(plac)[0] < 0, 'plac jest po lewej');
  assert.ok(distance(podpory)[0] > 0, 'podpory są po prawej');
  assert.deepEqual([ladunek.dlugosc_m, ladunek.szerokosc_m, ladunek.wysokosc_m], [10, 6, 4]);
  assert.deepEqual([tolerancja.polozenie_m, tolerancja.kat_deg], [1.5, 10]);
  assert.equal(hale[0].x_m + hale[0].szerokosc_m / 2, -80);
  assert.equal(brama.z_m, -250);
  const [x, z] = distance(siren);
  const toPlayer = Math.hypot(x, z + CAB.przed_osia_zurawia_m);
  assert.ok(toPlayer >= 80 && toPlayer <= 150, `syrena ${toPlayer} m od gracza`);
});

test('hale, droga i żurawie stoją na lądzie, a statek ma przed sobą wodę', () => {
  const { hale, droga, plac_przy_bramie: square, zuraw_z_syrena, drugi_zuraw, podpory, nabrzeze } = SPACE;
  for (const { x_m: x, z_m: z, szerokosc_m: width, dlugosc_m: length } of hale) {
    for (const side of [-0.5, 0.5]) {
      assert.ok(isOnLand(x + side * width, z - length / 2) && isOnLand(x + side * width, z + length / 2));
    }
    assert.ok(z - length / 2 > square.do_z_m && Math.abs(x) - width / 2 > droga.szerokosc_m / 2);
  }
  for (const crane of [zuraw_z_syrena, drugi_zuraw, podpory]) {
    assert.ok(isOnLand(...distance(crane)));
  }
  assert.equal(isOnLand(...distance({ promien_m: nabrzeze.od_osi_m + 5, kat_deg: podpory.kat_deg })), false);
});

test('pomoc sceny odkłada ładunek z każdego położenia w zapowiedzianym czasie', () => {
  for (const travelled of [-0.09, 0, 0.5, 0.97, 1.09]) {
    const crane = new CraneState();
    crane.isLandingAllowed = true;
    crane.jumpTo(travelled);
    const expectedS = crane.secondsToPlace;
    let seconds = 0;
    while (!crane.isPlaced && seconds < 60) {
      crane.update(FRAME_S, crane.nextMove(), true);
      seconds += FRAME_S;
    }
    assert.ok(crane.isPlaced && crane.isAligned);
    assert.ok(seconds <= expectedS + 0.2, `droga ${travelled}: ${seconds.toFixed(1)} s zamiast ${expectedS.toFixed(1)} s`);
  }
});

test('poza podporami ładunku nie da się opuścić na ziemię', () => {
  const crane = new CraneState();
  crane.isLandingAllowed = true;
  for (let i = 0; i < 3000; i++) {
    crane.update(FRAME_S, { slew: 0, hoist: -2 });
  }
  assert.equal(crane.isPlaced, false);
  assert.ok(crane.loadBottomM >= 6);
  assert.deepEqual(crane.motion, { slew: 0, hoist: 0 });
});

test('nisko opuszczony ładunek nie wyjeżdża poza podpory', () => {
  const crane = new CraneState();
  crane.isLandingAllowed = true;
  crane.jumpTo(0.98);
  crane.loadBottomM = 3;
  for (let i = 0; i < 1000; i++) {
    crane.update(FRAME_S, { slew: 2, hoist: 0 });
  }
  assert.ok(crane.isAligned);
});

test('ładunek odłożony na granicy tolerancji jest najwyżej 1,5 m od środka podpór', () => {
  const crane = new CraneState();
  crane.jumpTo(1);
  crane.loadBottomM = 10;
  while (crane.isAligned) {
    crane.update(FRAME_S, { slew: 1, hoist: 0 });
  }
  const [x, z] = distance({ promien_m: crane.radiusM, kat_deg: crane.slewDeg });
  const [targetX, targetZ] = distance(SPACE.podpory);
  assert.ok(Math.abs(Math.hypot(x - targetX, z - targetZ) - 1.5) < 0.1);
});
