import type { Object3D } from '@iwsdk/core';
import { INK, INK_TASK, PLATE, type TextBlock, TextPanel, textStyle } from './textPanel.ts';

/** Napisy na tę chwilę. */
export interface Subtitle {
  text: string;
  /** Kto mówi. Lektora nie podpisujemy. */
  speaker?: string;
}

/** Wysokość tabliczki względem wielkości pisma: dwa wiersze napisów i miejsce na podpis. */
const HEIGHT_EM = { plain: 3.7, withSpeaker: 4.7 } as const;
const SPEAKER_SIZE = 0.72;

/** Tabliczka zakotwiczona w scenie: napisy do mowy i polecenia dla gracza. Bez tekstu znika. */
export class SubtitlePlate {
  readonly object: Object3D;

  private readonly panel: TextPanel;
  private readonly textSizeM: number;
  private shown: string | null = null;

  constructor(widthM: number, textSizeM: number, { hasSpeakers = false } = {}) {
    this.textSizeM = textSizeM;
    const heightM = textSizeM * (hasSpeakers ? HEIGHT_EM.withSpeaker : HEIGHT_EM.plain);
    this.panel = new TextPanel({ widthM, heightM, paddingM: textSizeM * 0.45, background: PLATE, align: 'center' }, []);
    this.object = this.panel.mesh;
    this.object.visible = false;
  }

  /** Napis ma pierwszeństwo. Polecenie widać, gdy nikt nie mówi, i ma inny kolor. */
  show(subtitle: Subtitle | null, task: string | null = null): void {
    const text = subtitle?.text ?? task;
    if (text === this.shown) {
      return;
    }
    this.shown = text;
    this.object.visible = text !== null;
    if (text !== null) {
      this.panel.setBlocks([
        ...this.signature(subtitle?.speaker),
        { text, style: textStyle(this.textSizeM, subtitle === null ? INK_TASK : INK) },
      ]);
    }
  }

  private signature(speaker: string | undefined): TextBlock[] {
    return speaker ? [{ text: speaker, style: textStyle(this.textSizeM * SPEAKER_SIZE, INK_TASK) }] : [];
  }
}
