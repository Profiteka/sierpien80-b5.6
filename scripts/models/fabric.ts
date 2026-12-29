import { type CanvasTexture, Color, RepeatWrapping } from 'three';
import { SeededRandom } from '../../src/random.ts';
import type { Fabric } from '../../src/scenes/people/crowd.ts';
import { PATTERN_M } from '../../src/scenes/people/crowdMaterial.ts';
import { canvasTexture, createCanvas } from '../../src/ui/canvas.ts';

/** Kwiaty rosną w losowych miejscach, więc na rysunku jest ich kilka w rzędzie, żeby wzór nie był widocznie powtarzalny. */
const FLOWERS_IN_ROW = 8;
const CELL_PX = 32;

interface FabricDrawing {
  map: CanvasTexture;
  /** Tyle metrów tkaniny mieści się na rysunku. */
  tileM: number;
}

/** Rysunek tkaniny. W aplikacji te same kraty, paski i kwiaty liczy program cieniujący z `crowdMaterial.ts`. */
export function drawFabric([color, second, pattern]: Fabric): FabricDrawing {
  const cells = pattern === 'kwiaty' ? FLOWERS_IN_ROW : 1;
  const size = cells * CELL_PX;
  const brush = createCanvas(size, size);
  const mixed = (share: number) => `#${new Color(color).lerp(new Color(second), share).getHexString()}`;
  brush.fillStyle = color;
  brush.fillRect(0, 0, size, size);
  const half = size / 2;
  if (pattern === 'krata') {
    brush.fillStyle = mixed(0.5);
    brush.fillRect(0, 0, half, size);
    brush.fillRect(0, 0, size, half);
    brush.fillStyle = second;
    brush.fillRect(0, 0, half, half);
  } else if (pattern === 'paski') {
    brush.fillStyle = second;
    brush.fillRect(0, 0, half, size);
  } else {
    drawFlowers(brush, second);
  }
  const map = canvasTexture(brush);
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  return { map, tileM: cells * (pattern === 'gladki' ? 1 : PATTERN_M[pattern]) };
}

function drawFlowers(brush: CanvasRenderingContext2D, color: string): void {
  const random = new SeededRandom(12);
  brush.fillStyle = color;
  for (let column = 0; column < FLOWERS_IN_ROW; column++) {
    for (let row = 0; row < FLOWERS_IN_ROW; row++) {
      const at = (cell: number) => (cell + 0.32 + random.between(0, 0.36)) * CELL_PX;
      brush.beginPath();
      brush.arc(at(column), at(row), 0.24 * CELL_PX, 0, 2 * Math.PI);
      brush.fill();
    }
  }
}
