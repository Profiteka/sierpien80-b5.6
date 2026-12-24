import {
  AssetManager,
  type Group,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
  type VisualImplementation,
  type World,
  XRInputVisualAdapter,
} from '@iwsdk/core';

const MODELS = {
  left: 'assets/models/kontroler-lewy.glb',
  right: 'assets/models/kontroler-prawy.glb',
} as const;

const TRIGGER_TURN = 0.3;
const GRIP_TRAVEL_M = 0.003;

/** Neutralny kontroler z ruchomym spustem i przyciskiem uchwytu. */
class NeutralController implements VisualImplementation {
  static readonly assetKeyPrefix = 'neutralny';
  static readonly assetProfileId = 'kontroler';

  readonly model: Group;

  private readonly trigger: Object3D;
  private readonly grip: Object3D;
  private readonly gripRestX: number;
  private gamepad: Gamepad | undefined;

  constructor(_scene: Scene, _camera: PerspectiveCamera, model: Group) {
    this.model = model;
    this.trigger = model.getObjectByName('spust')!;
    this.grip = model.getObjectByName('uchwyt')!;
    this.gripRestX = this.grip.position.x;
  }

  init(): void {}

  connect(source: XRInputSource, visible: boolean): void {
    this.gamepad = source.gamepad;
    this.toggle(visible);
  }

  disconnect(): void {
    this.gamepad = undefined;
  }

  toggle(visible: boolean): void {
    this.model.visible = visible;
  }

  update(): void {
    const [trigger, grip] = this.gamepad?.buttons ?? [];
    this.trigger.rotation.x = TRIGGER_TURN * (trigger?.value ?? 0);
    this.grip.position.x = this.gripRestX - Math.sign(this.gripRestX) * GRIP_TRAVEL_M * (grip?.value ?? 0);
  }
}

/**
 * Pokazuje w VR własne modele kontrolerów. Biblioteka zagląda najpierw do pamięci podręcznej,
 * a dopiero potem do katalogu producenta w internecie, więc wkładamy tam nasze modele.
 */
export async function useNeutralControllers(world: World): Promise<void> {
  const { assetKeyPrefix, assetProfileId } = NeutralController;
  await Promise.all(
    (['left', 'right'] as const).map(async (hand) => {
      const { scene: model } = await AssetManager.loadGLTF(MODELS[hand]);
      const visual = new NeutralController(world.scene, world.camera, model);
      XRInputVisualAdapter.visualCache.set(`${assetKeyPrefix}-${assetProfileId}-${hand}`, visual);
      world.input.xr.visualAdapters.controller[hand].updateVisualImplementation(NeutralController);
    }),
  );
}
