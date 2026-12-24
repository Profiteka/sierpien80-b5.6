import { type Entity, Group, Mesh, MeshBasicMaterial, RayInteractable, type World } from '@iwsdk/core';
import { INK, roundedPlate, TextPanel, textStyle } from './textPanel.ts';
import { pulsePressedHands } from '../xr/haptics.ts';

export interface PanelButtonOptions {
  label: string;
  widthM: number;
  heightM: number;
  textSizeM: number;
  background: string;
  onSelect: () => void;
}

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

  private readonly plate: TextPanel;
  private readonly outline: Mesh;
  private readonly pressedBy = new Set<number>();
  private readonly hoveredBy = new Set<number>();

  constructor(world: World, options: PanelButtonOptions) {
    this.plate = new TextPanel(
      {
        widthM: options.widthM,
        heightM: options.heightM,
        paddingM: options.textSizeM * 0.4,
        background: options.background,
        align: 'center',
      },
      [{ text: options.label, style: { ...textStyle(options.textSizeM), weight: 650 } }],
    );
    this.outline = new Mesh(
      roundedPlate(options.widthM + 2 * OUTLINE_M, options.heightM + 2 * OUTLINE_M, 0.02 + OUTLINE_M),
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

  private refresh(): void {
    const hovered = this.hoveredBy.size > 0;
    this.outline.visible = hovered;
    this.object.scale.setScalar(hovered ? HOVER_SCALE : 1);
    this.plate.mesh.material.color.setHex(this.pressedBy.size > 0 ? PRESSED_SHADE : 0xffffff);
  }
}
