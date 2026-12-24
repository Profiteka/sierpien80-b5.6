import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Euler, Object3D, Quaternion, Vector3 } from 'three';
import { headYaw, placePlayer } from '../../src/xr/playerStart.ts';

const RADIANS = Math.PI / 180;

function head(x: number, y: number, z: number, yawDeg: number, pitchDeg = 0): Object3D {
  const object = new Object3D();
  object.position.set(x, y, z);
  object.quaternion.setFromEuler(new Euler(pitchDeg * RADIANS, yawDeg * RADIANS, 0, 'YXZ'));
  return object;
}

function assertClose(actual: number, expected: number, message: string): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: ${actual} zamiast ${expected}`);
}

test('kierunek głowy nie zależy od pochylenia', () => {
  for (const pitch of [-80, -45, 0, 45, 80]) {
    assertClose(headYaw(head(0, 1.6, 0, 50, pitch).quaternion), 50 * RADIANS, `pochylenie ${pitch}`);
  }
});

test('gracz staje na miejscu startu i patrzy na scenę, gdziekolwiek jest w pokoju', () => {
  const origin = new Object3D();
  const headInRoom = head(1.3, 1.62, -0.7, 130, -20);
  origin.add(headInRoom);

  placePlayer(origin, headInRoom, { position: [4, 2, -9], yaw: 0.6 });
  origin.updateMatrixWorld(true);

  const position = headInRoom.getWorldPosition(new Vector3());
  assertClose(position.x, 4, 'x');
  assertClose(position.y, 2 + 1.62, 'wysokość oczu nad podłogą sceny');
  assertClose(position.z, -9, 'z');
  assertClose(headYaw(headInRoom.getWorldQuaternion(new Quaternion())), 0.6, 'kierunek');
});

test('ponowne ustawienie po wyśrodkowaniu widoku nie sumuje przesunięć', () => {
  const origin = new Object3D();
  const start = { position: [0, 0, 0], yaw: 0 } as const;
  placePlayer(origin, head(2, 1.6, 2, 90), start);
  placePlayer(origin, head(0, 1.6, 0, 0), start);
  assertClose(origin.position.length(), 0, 'przesunięcie');
  assertClose(origin.quaternion.angleTo(new Quaternion()), 0, 'obrót');
});
