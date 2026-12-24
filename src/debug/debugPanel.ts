import type { Object3D } from '@iwsdk/core';
import { TEXT_DEG } from '../config.ts';
import { PLATE, sizeForAngle, TextPanel, textStyle } from '../ui/textPanel.ts';
import type { Monitor } from './monitor.ts';

/** Rysowanie tabliczki też kosztuje czas. Co dwie sekundy nie psuje pomiaru najgorszego 1% klatek. */
const REFRESH_S = 2;
const VIEW_DISTANCE_M = 0.9;

/** Nakładka diagnostyczna w VR: tabliczka stojąca w scenie, po lewej stronie gracza. */
export class DebugPanel {
  private readonly monitor: Monitor;
  private readonly panel = new TextPanel(
    { widthM: 0.5, heightM: 0.23, paddingM: 0.016, background: PLATE, density: 1500, cornerRadiusM: 0.01 },
    [],
  );
  private sinceRefreshS = 0;

  constructor(parent: Object3D, monitor: Monitor) {
    this.monitor = monitor;
    this.panel.mesh.visible = false;
    parent.add(this.panel.mesh);
  }

  /** Ustawia tabliczkę w nowej scenie, przodem do gracza stojącego w środku układu. */
  placeAt([x, y, z]: readonly number[]): void {
    const { mesh } = this.panel;
    mesh.position.set(x, y, z);
    mesh.rotation.y = Math.atan2(-x, -z);
    mesh.visible = true;
    this.refresh();
  }

  update(deltaS: number): void {
    this.sinceRefreshS += deltaS;
    if (this.sinceRefreshS >= REFRESH_S) {
      this.refresh();
    }
  }

  private refresh(): void {
    this.sinceRefreshS = 0;
    const style = textStyle(sizeForAngle(TEXT_DEG.body, VIEW_DISTANCE_M));
    this.panel.setBlocks(this.monitor.lines().map((text) => ({ text, style })));
  }
}
