import { Color, MeshBasicMaterial, RepeatWrapping } from 'three';
import { SeededRandom } from '../../../random.ts';
import { canvasTexture, createCanvas } from '../../../ui/canvas.ts';
import type { Point2 } from '../../solidBuilder.ts';

const SIZE_PX = 1024;
/** Taki kawałek blachy mieści się na rysunku. */
export const PAINT_TILE_M = 1.2;

type Tone = readonly [red: number, green: number, blue: number];
/** Ile razy zmienia się kolor bryły. Jedynka zostawia go bez zmian. */
const BARE: Tone = [1, 1, 1];
const CHIP_EDGE: Tone = [1.75, 1.15, 0.62];
const CHIP_RUST: Tone = [1.75, 0.6, 0.32];

/**
 * Stara farba na blasze: ślady pędzla, zacieki i odpryski z rdzą, jak na R2. Rysunek mnoży kolor bryły,
 * więc jeden wystarcza na ramy, ściany, pulpity i podłogę.
 */
export function createWornPaint(): MeshBasicMaterial {
  const brush = createCanvas(SIZE_PX, SIZE_PX);
  const random = new SeededRandom(34);
  brush.fillStyle = css(BARE);
  brush.fillRect(0, 0, SIZE_PX, SIZE_PX);
  repeat(120, () => paintStroke(brush, random));
  repeat(34, () => paintRunoff(brush, random));
  repeat(11, () => paintChip(brush, random));
  const map = canvasTexture(brush);
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  // Rysunek jest o połowę ciemniejszy, a kolor materiału wyrównuje to z zapasem na miejsca jaśniejsze od farby.
  return new MeshBasicMaterial({ map, vertexColors: true, color: new Color(2, 2, 2) });
}

/** Szerokie, prawie niewidoczne pociągnięcie pędzla. */
function paintStroke(brush: CanvasRenderingContext2D, random: SeededRandom): void {
  const shade = random.between(0.86, 1.12);
  const [length, width] = [random.between(120, 420), random.between(24, 90)];
  const turn = (random.between(0, 1) < 0.4 ? Math.PI / 2 : 0) + random.between(-0.06, 0.06);
  everywhere(brush, random, () => {
    brush.rotate(turn);
    brush.fillStyle = css([shade, shade, shade * 0.98], 0.34);
    brush.beginPath();
    brush.roundRect(-width / 2, -length / 2, width, length, width * 0.3);
    brush.fill();
  });
}

/** Ciemny zaciek, który blednie ku dołowi. */
function paintRunoff(brush: CanvasRenderingContext2D, random: SeededRandom): void {
  const [length, width, strength] = [random.between(90, 420), random.between(3, 16), random.between(0.12, 0.34)];
  const fade = brush.createLinearGradient(0, 0, 0, length);
  fade.addColorStop(0, css([0.62, 0.52, 0.46], strength));
  fade.addColorStop(1, css([0.62, 0.52, 0.46], 0));
  everywhere(brush, random, () => {
    brush.fillStyle = fade;
    brush.fillRect(-width / 2, 0, width, length);
  });
}

/** Odprysk: kanciasty płat podkładu, a w środku rdza. */
function paintChip(brush: CanvasRenderingContext2D, random: SeededRandom): void {
  const size = random.between(12, 48);
  const shape = shard(random, size);
  const rust = shape.map(([x, y]): Point2 => [x * 0.62 + size * 0.06, y * 0.6 - size * 0.05]);
  const crumbs = Array.from({ length: 3 }, () => ({
    at: [random.between(-1.7, 1.7) * size, random.between(-1.7, 1.7) * size] as Point2,
    shape: shard(random, size * random.between(0.1, 0.24)),
  }));
  everywhere(brush, random, () => {
    fill(brush, shape, css(CHIP_EDGE, 0.85));
    fill(brush, rust, css(CHIP_RUST, 0.95));
    for (const { at: [x, y], shape: crumb } of crumbs) {
      fill(brush, crumb.map(([dx, dy]): Point2 => [x + dx, y + dy]), css(CHIP_EDGE, 0.8));
    }
  });
}

/** Nierówny wielokąt wyciągnięty w pionie. */
function shard(random: SeededRandom, size: number): Point2[] {
  return Array.from({ length: 9 }, (_, i): Point2 => {
    const angle = (i / 9) * 2 * Math.PI;
    const reach = size * random.between(0.45, 1.15);
    return [Math.cos(angle) * reach * 0.62, Math.sin(angle) * reach * 1.35];
  });
}

function fill(brush: CanvasRenderingContext2D, outline: readonly Point2[], color: string): void {
  brush.fillStyle = color;
  brush.beginPath();
  outline.forEach((point) => brush.lineTo(...point));
  brush.fill();
}

/** Rysuje w losowym miejscu, a to, co wystaje za brzeg, dorysowuje z drugiej strony. Dzięki temu rysunek nie ma szwów. */
function everywhere(brush: CanvasRenderingContext2D, random: SeededRandom, draw: () => void): void {
  const [x, y] = [random.between(0, SIZE_PX), random.between(0, SIZE_PX)];
  for (const right of [-SIZE_PX, 0, SIZE_PX]) {
    for (const down of [-SIZE_PX, 0, SIZE_PX]) {
      brush.save();
      brush.translate(x + right, y + down);
      draw();
      brush.restore();
    }
  }
}

function repeat(times: number, draw: () => void): void {
  Array.from({ length: times }, draw);
}

/** Kolor na rysunku. Połowa jasności oznacza „bez zmian”. */
function css([red, green, blue]: Tone, alpha = 1): string {
  const [r, g, b] = new Color(red / 2, green / 2, blue / 2).convertLinearToSRGB().toArray().map((value) => Math.round(value * 255));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
