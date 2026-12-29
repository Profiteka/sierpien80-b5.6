import { type Entity, RayInteractable, type World } from '@iwsdk/core';
import { Group, Mesh, MeshBasicMaterial } from 'three';
import { INK, roundedPlate, TextPanel, textStyle, textWidthM } from './textPanel.ts';
import { pulsePressedHands } from '../xr/haptics.ts';

export interface PanelButtonOptions {
  label: string;
  textSizeM: number;
  background: string;
  /** Najmniejsza szerokość, na przykład żeby sąsiednie przyciski były równe. */
  minWidthM?: number;
  onSelect: () => void;
}

/** Tła przycisków: główny wybór i pozostałe. */
export const BUTTON_PRIMARY = '#b8431b';
export const BUTTON_SECONDARY = '#2f5a72';

/** Marginesy wokół napisu względem wielkości pisma. */
const SIDE_PADDING_EM = 1.1;
const PADDING_EM = 0.5;

const OUTLINE_M = 0.008;
const HOVER_SCALE = 1.04;
const PRESSED_SHADE = 0xb8b8b8;

/**
 * Przycisk wybierany promieniem z kontrolera. Działa po puszczeniu spustu nad przyciskiem,
 * bez względu na to, jak długo spust był wciśnięty.
 */
export class PanelButton {
  readonly object = new Group();
  readonly entity: Entity;
  /** Przycisk sam dobiera szerokość do napisu. */
  readonly widthM: number;

  private readonly plate: TextPanel;
  private readonly outline: Mesh;
  private readonly pressedBy = new Set<number>();
  private readonly hoveredBy = new Set<number>();

  constructor(world: World, options: PanelButtonOptions) {
    const { label, textSizeM, background, minWidthM = 0 } = options;
    const style = { ...textStyle(textSizeM), weight: 650 };
    this.widthM = Math.max(minWidthM, textWidthM(label, style) + 2 * SIDE_PADDING_EM * textSizeM);
    this.plate = new TextPanel(
      {
        widthM: this.widthM,
        paddingM: textSizeM * PADDING_EM,
        // Trochę mniej niż margines, żeby zaokrąglenia nie złamały napisu na dwa wiersze.
        sidePaddingM: textSizeM * (SIDE_PADDING_EM - 0.2),
        background,
        align: 'center',
      },
      [{ text: label, style }],
    );
    this.outline = new Mesh(
      roundedPlate(this.widthM + 2 * OUTLINE_M, this.plate.heightM + 2 * OUTLINE_M, 0.02 + OUTLINE_M),
      new MeshBasicMaterial({ color: INK, toneMapped: false, fog: false }),
    );
    this.outline.position.z = -0.004;
    this.outline.visible = false;
    this.object.add(this.outline, this.plate.mesh);

    this.entity = world.createTransformEntity(this.object).addComponent(RayInteractable);
    const target = this.entity.object3D!;
    target.addEventListener('pointerenter', (event) => {
      this.hoveredBy.add(event.pointerId);
      this.refresh();
    });
    target.addEventListener('pointerleave', (event) => {
      this.hoveredBy.delete(event.pointerId);
      this.pressedBy.delete(event.pointerId);
      this.refresh();
    });
    target.addEventListener('pointerdown', (event) => {
      this.pressedBy.add(event.pointerId);
      pulsePressedHands(world);
      this.refresh();
    });
    target.addEventListener('pointerup', (event) => {
      const wasPressedHere = this.pressedBy.delete(event.pointerId);
      this.refresh();
      if (wasPressedHere) {
        options.onSelect();
      }
    });
  }

  get heightM(): number {
    return this.plate.heightM;
  }

  private refresh(): void {
    const hovered = this.hoveredBy.size > 0;
    this.outline.visible = hovered;
    this.object.scale.setScalar(hovered ? HOVER_SCALE : 1);
    this.plate.mesh.material.color.setHex(this.pressedBy.size > 0 ? PRESSED_SHADE : 0xffffff);
  }
}
