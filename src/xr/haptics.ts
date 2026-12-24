import type { World } from '@iwsdk/core';

/** Krótkie drgnięcie tych kontrolerów, na których gracz trzyma spust. */
export function pulsePressedHands(world: World, strength = 0.5, durationMs = 40): void {
  for (const hand of ['left', 'right'] as const) {
    const stateful = world.input.xr.gamepads[hand];
    if (stateful?.getSelecting()) {
      void stateful.gamepad.hapticActuators?.[0]?.pulse(strength, durationMs);
    }
  }
}
