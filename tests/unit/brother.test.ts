import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Brother, BROTHER_MOVES, BROTHER_PLACE, HANDOVER } from '../../src/scenes/gate/people/brother.ts';
import { MoveLibrary } from '../../src/scenes/people/moveLibrary.ts';
import type { Point3 } from '../../src/scenes/solidBuilder.ts';
import { JumpWatch, RecordedCrowd } from './recordedCrowd.ts';

const FRAME_S = 1 / 72;
const EYES: Point3 = [0.7, 1.6, -4.4];
const FAR_PARCEL: Point3 = [0.7, 1.1, -4];
/** Dłużej gracz nie powinien patrzeć, jak brat idzie. */
const ARRIVES_S = 11;
/** Odcinek drogi, na którym sprawdzamy stopy: od wejścia do ostatnich kroków przed kratą. */
const STEADY_S = [1, 7] as const;

function brotherAtWork() {
  const recorded = new RecordedCrowd(BROTHER_MOVES);
  const brother = new Brother(recorded.asCrowd, new MoveLibrary(BROTHER_MOVES), 0);
  brother.approach();
  const watch = new JumpWatch(recorded, 0);
  const advance = (parcel: Point3, what: string) => {
    brother.update(FRAME_S, EYES, parcel);
    watch.check(FRAME_S, what);
  };
  return { recorded, brother, advance };
}

test('brat idzie do kraty bez poślizgu i skoków, a potem wyciąga rękę między pręty', () => {
  const { recorded, brother, advance } = brotherAtWork();
  const soles = () => [recorded.pointOf(0, 'footL', [0.095, 0, 0]), recorded.pointOf(0, 'footR', [-0.095, 0, 0])];
  let [clockS, slidM, goneM] = [0, 0, 0];
  let last = null as Point3[] | null;
  while (!brother.isReaching) {
    advance(FAR_PARCEL, 'droga do kraty');
    clockS += FRAME_S;
    assert.ok(clockS < ARRIVES_S, 'brat idzie za długo');
    const now = soles();
    if (last && clockS > STEADY_S[0] && clockS < STEADY_S[1]) {
      const support = now[0][1] < now[1][1] ? 0 : 1;
      slidM += Math.hypot(now[support][0] - last[support][0], now[support][2] - last[support][2]);
      goneM += Math.hypot((now[0][0] + now[1][0] - last[0][0] - last[1][0]) / 2, (now[0][2] + now[1][2] - last[0][2] - last[1][2]) / 2);
    }
    last = now;
  }
  assert.ok(slidM / goneM < 0.15, `stopa, która podpiera, przesuwa się o ${((slidM / goneM) * 100).toFixed(0)}% drogi`);
  const palm = recorded.pointOf(0, 'handR', [-0.185, 0.8, 0]);
  assert.ok(palm[2] > HANDOVER[2] - 0.12 && Math.abs(palm[0] - HANDOVER[0]) < 0.12, 'dłoń nie wystaje za kratę');
});

test('brat wychodzi dłonią naprzeciw paczce, zabiera ją i trzyma przy sobie', () => {
  const { recorded, brother, advance } = brotherAtWork();
  while (!brother.isReaching) {
    advance(FAR_PARCEL, 'droga do kraty');
  }
  const offered: Point3 = [HANDOVER[0] + 0.12, HANDOVER[1] + 0.1, HANDOVER[2] + 0.06];
  const palmToParcel = () => {
    const [x, y, z] = recorded.pointOf(0, 'handR', [-0.185, 0.8, 0]);
    return Math.hypot(x - offered[0], y - offered[1], z - offered[2]);
  };
  const before = palmToParcel();
  for (let passedS = 0; passedS < 1; passedS += FRAME_S) {
    advance(offered, 'podsuwanie paczki');
  }
  assert.ok(palmToParcel() < before - 0.05, 'dłoń nie idzie w stronę paczki');
  assert.ok(!brother.showsParcel);
  brother.takeParcel();
  for (let passedS = 0; passedS < 4; passedS += FRAME_S) {
    advance(offered, 'zabieranie paczki');
  }
  assert.ok(brother.showsParcel);
  const [x, y, z] = recorded.pointOf(0, 'prop', [0, 0, 0]);
  assert.ok(Math.hypot(x - BROTHER_PLACE[0], z - BROTHER_PLACE[1]) < 0.5 && y > 0.9 && y < 1.3, 'paczka nie jest przy bracie');
});
