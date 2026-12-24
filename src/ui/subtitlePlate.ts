import type { Object3D } from '@iwsdk/core';
import { TextPanel, textStyle, PLATE } from './textPanel.ts';

/** Tabliczka z napisami zakotwiczona w scenie. Znika, gdy nikt nie mówi. */
export class SubtitlePlate {
  readonly object: Object3D;

  private readonly panel: TextPanel;
  private readonly textSizeM: number;
  private shown: string | null = null;

  constructor(widthM: number, textSizeM: number) {
    this.textSizeM = textSizeM;
    this.panel = new TextPanel(
      { widthM, heightM: textSizeM * 3.7, paddingM: textSizeM * 0.45, background: PLATE, align: 'center' },
      [],
    );
    this.object = this.panel.mesh;
    this.object.visible = false;
  }

  show(text: string | null): void {
    if (text === this.shown) {
      return;
    }
    this.shown = text;
    this.object.visible = text !== null;
    if (text !== null) {
      this.panel.setBlocks([{ text, style: textStyle(this.textSizeM) }]);
    }
  }
}
