import type { World } from '@iwsdk/core';
import { Group } from 'three';
import { TEXT_DEG } from '../config.ts';
import type { EndBoardSection, SceneContent } from '../content/scenes.ts';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, PanelButton } from './panelButton.ts';
import { displayStyle, INK_MUTED, PLATE, sizeForAngle, type TextBlock, TextPanel, textStyle } from './textPanel.ts';

export interface EndBoardOptions {
  content: SceneContent['plansza'];
  /** Co robią kolejne przyciski z treści planszy. */
  actions: (() => void)[];
  /** Wiersze z wynikiem pomiarów. Puste nie zostawiają śladu. */
  measurements: string[];
  /** Wysokość środka planszy i odległość od gracza. */
  heightM: number;
  distanceM: number;
}

const WIDTH_M = 1;
const GAP_M = 0.03;

/** Plansza końcowa sceny na wprost gracza: fakty i fikcja, pod nimi przyciski, a niżej wynik pomiarów. */
export function addEndBoard(world: World, options: EndBoardOptions): void {
  const { content, actions, measurements, heightM, distanceM } = options;
  const root = new Group();
  world.activeLevel.value.object3D!.add(root);

  const bodyM = sizeForAngle(TEXT_DEG.body, distanceM);
  const panel = new TextPanel(
    { widthM: WIDTH_M, paddingM: 0.04, background: PLATE },
    content.sekcje.flatMap((section) => sectionBlocks(section, bodyM, sizeForAngle(TEXT_DEG.heading, distanceM))),
  );
  panel.mesh.position.set(0, heightM, -distanceM);
  root.add(panel.mesh);

  const buttons = content.przyciski.map(
    (label, index) =>
      new PanelButton(world, {
        label,
        textSizeM: sizeForAngle(TEXT_DEG.button, distanceM),
        minWidthM: 0.3,
        background: index === 0 ? BUTTON_PRIMARY : BUTTON_SECONDARY,
        onSelect: actions[index],
      }),
  );
  const rowM = buttons.reduce((sum, { widthM }) => sum + widthM, (buttons.length - 1) * GAP_M);
  const rowY = heightM - panel.heightM / 2 - GAP_M - buttons[0].heightM / 2;
  let left = -rowM / 2;
  for (const { object, widthM } of buttons) {
    object.position.set(left + widthM / 2, rowY, -distanceM + 0.01);
    left += widthM + GAP_M;
  }

  if (measurements.length > 0) {
    const note = new TextPanel(
      { widthM: WIDTH_M, paddingM: 0.015, background: PLATE, align: 'center' },
      measurements.map((text) => ({ text, style: textStyle(bodyM, INK_MUTED) })),
    );
    note.mesh.position.set(0, rowY - buttons[0].heightM / 2 - GAP_M - note.heightM / 2, -distanceM);
    root.add(note.mesh);
  }
}

function sectionBlocks({ naglowek, uklad, punkty }: EndBoardSection, bodyM: number, headingM: number): TextBlock[] {
  const style = textStyle(bodyM);
  if (uklad === 'w_wierszu') {
    return punkty.map(({ tekst }) => ({ text: tekst, style, marker: naglowek, markerStyle: { ...style, weight: 700 } }));
  }
  return [
    { text: naglowek, style: displayStyle(headingM), spaceAfterM: bodyM * 0.2 },
    ...punkty.map(({ tekst }, index) => ({
      text: tekst,
      style,
      marker: '•',
      spaceAfterM: bodyM * (index === punkty.length - 1 ? 0.6 : 0.12),
    })),
  ];
}
