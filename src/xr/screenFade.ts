import { BackSide, Mesh, MeshBasicMaterial, type Object3D, SphereGeometry } from '@iwsdk/core';

/** Wygaszanie i rozjaśnianie obrazu. Czarna kula wokół głowy gracza, bez błysków. */
export class ScreenFade {
  private readonly mesh = new Mesh(
    new SphereGeometry(0.4, 16, 12),
    new MeshBasicMaterial({
      color: 0x000000,
      side: BackSide,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  private opacity = 0;
  private target = 0;
  private speed = 0;
  private onDone: (() => void) | null = null;

  constructor(camera: Object3D) {
    this.mesh.renderOrder = 10_000;
    this.mesh.frustumCulled = false;
    camera.add(this.mesh);
    this.apply();
  }

  /** Natychmiast zasłania cały obraz. */
  cover(): void {
    this.opacity = 1;
    this.target = 1;
    this.onDone = null;
    this.apply();
  }

  /** Od razu kończy trwającą zmianę i wykonuje to, co miało się stać po niej. */
  finish(): void {
    const done = this.onDone;
    this.onDone = null;
    this.opacity = this.target;
    this.apply();
    done?.();
  }

  fadeIn(seconds: number): void {
    this.moveTo(0, seconds, null);
  }

  fadeOut(seconds: number, onDone: () => void): void {
    this.moveTo(1, seconds, onDone);
  }

  update(deltaS: number): void {
    if (this.opacity === this.target) {
      return;
    }
    const step = this.speed * deltaS;
    this.opacity =
      this.target > this.opacity
        ? Math.min(this.target, this.opacity + step)
        : Math.max(this.target, this.opacity - step);
    this.apply();
    if (this.opacity === this.target) {
      this.finish();
    }
  }

  private moveTo(target: number, seconds: number, onDone: (() => void) | null): void {
    this.target = target;
    this.speed = 1 / seconds;
    this.onDone = onDone;
  }

  private apply(): void {
    this.mesh.material.opacity = this.opacity;
    this.mesh.visible = this.opacity > 0;
  }
}
