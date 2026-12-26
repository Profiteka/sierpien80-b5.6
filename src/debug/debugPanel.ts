import type { Object3D } from '@iwsdk/core';
import { TEXT_DEG } from '../config.ts';
import type { VrScene } from '../scenes/scene.ts';
import { PLATE, sizeForAngle, TextPanel, textStyle } from '../ui/textPanel.ts';
import type { PlayerStart } from '../xr/playerStart.ts';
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
  private scene: VrScene | null = null;
  private placedFor: PlayerStart | null = null;
  private sinceRefreshS = 0;

  constructor(parent: Object3D, monitor: Monitor) {
    this.monitor = monitor;
    this.panel.mesh.visible = false;
    parent.add(this.panel.mesh);
  }

  /** Tabliczka staje w nowej scenie, a potem idzie za graczem, gdy zmienia on miejsce. */
  follow(scene: VrScene): void {
    this.scene = scene;
    this.placedFor = null;
  }

  update(deltaS: number): void {
    if (this.scene && this.scene.start !== this.placedFor) {
      this.place(this.scene);
    }
    this.sinceRefreshS += deltaS;
    if (this.sinceRefreshS >= REFRESH_S) {
      this.refresh();
    }
  }

  /** Tabliczka jest zwrócona do gracza. */
  private place({ start, debugPanelAt: [x, y, z] }: VrScene): void {
    const { mesh } = this.panel;
    mesh.position.set(x, y, z).applyAxisAngle(mesh.up, start.yaw);
    mesh.position.x += start.position[0];
    mesh.position.z += start.position[2];
    mesh.rotation.y = start.yaw + Math.atan2(-x, -z);
    mesh.visible = true;
    this.placedFor = start;
    this.refresh();
  }

  private refresh(): void {
    this.sinceRefreshS = 0;
    const style = textStyle(sizeForAngle(TEXT_DEG.body, VIEW_DISTANCE_M));
    this.panel.setBlocks(this.monitor.lines().map((text) => ({ text, style })));
  }
}
