import type { World } from '@iwsdk/core';

export type Hand = 'left' | 'right';

export const HANDS: readonly Hand[] = ['left', 'right'];

/** Drgnięcia używane w aplikacji: siła od 0 do 1 i czas w milisekundach. */
const PULSES = {
  /** Dłoń jest w zasięgu przedmiotu, który da się chwycić. */
  hover: [0.3, 20],
  /** Dźwignia wskoczyła na inny bieg. */
  gear: [0.5, 35],
  /** Przycisk albo chwyt zadziałał. */
  press: [0.9, 70],
  /** Zadanie wykonane. */
  success: [1, 180],
} as const;

export function pulse(world: World, hand: Hand, kind: keyof typeof PULSES): void {
  const [strength, durationMs] = PULSES[kind];
  void world.input.xr.gamepads[hand]?.gamepad.hapticActuators?.[0]?.pulse(strength, durationMs);
}

/** Drgnięcie tych kontrolerów, na których gracz trzyma spust. */
export function pulsePressedHands(world: World): void {
  for (const hand of HANDS) {
    if (world.input.xr.gamepads[hand]?.getSelecting()) {
      pulse(world, hand, 'press');
    }
  }
}
