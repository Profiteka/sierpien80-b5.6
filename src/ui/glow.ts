import type { CanvasTexture } from '@iwsdk/core';
import { canvasTexture, createCanvas } from './canvas.ts';

const SIZE_PX = 256;

/** Miękka okrągła plama. Kolejne przezroczystości są w równych odstępach od środka do brzegu. */
export function createGlowTexture(rgb: string, alphas: readonly number[]): CanvasTexture {
  const brush = createCanvas(SIZE_PX, SIZE_PX);
  const middle = SIZE_PX / 2;
  const glow = brush.createRadialGradient(middle, middle, 0, middle, middle, middle);
  alphas.forEach((alpha, index) => glow.addColorStop(index / (alphas.length - 1), `rgba(${rgb}, ${alpha})`));
  brush.fillStyle = glow;
  brush.fillRect(0, 0, SIZE_PX, SIZE_PX);
  return canvasTexture(brush);
}
