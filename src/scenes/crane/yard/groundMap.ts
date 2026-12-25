import { Mesh, MeshBasicMaterial, PlaneGeometry } from '@iwsdk/core';
import { canvasTexture, createCanvas } from '../../../ui/canvas.ts';
import type { Point2 } from '../../solidBuilder.ts';

/** Prostokąt ziemi w metrach. */
export interface GroundArea {
  x: readonly [from: number, to: number];
  z: readonly [from: number, to: number];
  pixelsPerMeter: number;
}

/**
 * Malowana ziemia: rysunek w metrach, w którym cienie są już namalowane. Dzięki temu gogle nie liczą
 * cieni w każdej klatce. Góra rysunku to strona bramy.
 */
export class GroundMap {
  /** Pędzel w metrach sceny: x w prawo, z w stronę gracza. */
  readonly brush: CanvasRenderingContext2D;

  private readonly area: GroundArea;

  constructor(area: GroundArea) {
    this.area = area;
    this.brush = this.createSheet();
  }

  /** Przyciemnia ziemię wewnątrz wielokątów. Nakładające się cienie nie robią się ciemniejsze. */
  shade(outlines: readonly (readonly Point2[])[], color: string, blurM: number): void {
    const sheet = this.createSheet();
    const { x, z } = this.area;
    sheet.fillStyle = '#ffffff';
    sheet.fillRect(x[0], z[0], x[1] - x[0], z[1] - z[0]);
    sheet.fillStyle = color;
    for (const outline of outlines) {
      sheet.beginPath();
      outline.forEach((point) => sheet.lineTo(...point));
      sheet.fill();
    }
    const { brush } = this;
    brush.save();
    brush.resetTransform();
    brush.globalCompositeOperation = 'multiply';
    brush.filter = `blur(${blurM * this.area.pixelsPerMeter}px)`;
    brush.drawImage(sheet.canvas, 0, 0);
    brush.restore();
  }

  build(): Mesh {
    const { x, z } = this.area;
    const ground = new Mesh(
      new PlaneGeometry(x[1] - x[0], z[1] - z[0]),
      new MeshBasicMaterial({ map: canvasTexture(this.brush) }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set((x[0] + x[1]) / 2, 0, (z[0] + z[1]) / 2);
    return ground;
  }

  private createSheet(): CanvasRenderingContext2D {
    const { x, z, pixelsPerMeter: scale } = this.area;
    const sheet = createCanvas(Math.round((x[1] - x[0]) * scale), Math.round((z[1] - z[0]) * scale));
    sheet.setTransform(scale, 0, 0, scale, -x[0] * scale, -z[0] * scale);
    return sheet;
  }
}
