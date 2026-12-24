import type { Object3D } from '@iwsdk/core';
import { INK, INK_TASK, PLATE, TextPanel, textStyle } from './textPanel.ts';

/** Tabliczka zakotwiczona w scenie: napisy do mowy i polecenia dla gracza. Bez tekstu znika. */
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

  /** Napis ma pierwszeństwo. Polecenie widać, gdy nikt nie mówi, i ma inny kolor. */
  show(subtitle: string | null, task: string | null = null): void {
    const text = subtitle ?? task;
    if (text === this.shown) {
      return;
    }
    this.shown = text;
    this.object.visible = text !== null;
    if (text !== null) {
      this.panel.setBlocks([{ text, style: textStyle(this.textSizeM, subtitle === null ? INK_TASK : INK) }]);
    }
  }
}
