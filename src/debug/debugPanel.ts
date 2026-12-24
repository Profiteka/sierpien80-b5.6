import type { Object3D } from '@iwsdk/core';
import { PLATE, TextPanel, textStyle } from '../ui/textPanel.ts';
import type { Monitor } from './monitor.ts';

const REFRESH_S = 0.5;
const TEXT_SIZE_M = 0.0095;

/** Nakładka diagnostyczna w VR: mała tabliczka nad lewym kontrolerem. */
export class DebugPanel {
  private readonly monitor: Monitor;
  private readonly panel = new TextPanel(
    { widthM: 0.26, heightM: 0.13, paddingM: 0.008, background: PLATE, density: 2400, cornerRadiusM: 0.006 },
    [],
  );
  private sinceRefreshS = REFRESH_S;

  constructor(hand: Object3D, monitor: Monitor) {
    this.monitor = monitor;
    this.panel.mesh.position.set(0, 0.11, 0.02);
    this.panel.mesh.rotation.x = -0.7;
    hand.add(this.panel.mesh);
  }

  update(deltaS: number): void {
    this.sinceRefreshS += deltaS;
    if (this.sinceRefreshS < REFRESH_S) {
      return;
    }
    this.sinceRefreshS = 0;
    this.panel.setBlocks(this.monitor.lines().map((text) => ({ text, style: textStyle(TEXT_SIZE_M) })));
  }
}
