import { type CanvasTexture, Mesh, MeshBasicMaterial, Shape, ShapeGeometry } from '@iwsdk/core';
import { canvasTexture, createCanvas } from './canvas.ts';
import { FONT_DISPLAY, FONT_TEXT } from './fonts.ts';
import { wrapText } from './textLayout.ts';

export interface TextStyle {
  font: string;
  weight: number;
  /** Wysokość firetu w metrach. */
  sizeM: number;
  color: string;
  lineHeight: number;
}

export interface TextBlock {
  text: string;
  style: TextStyle;
  /** Znak lub numer przed pierwszym wierszem; tekst dostaje wtedy wcięcie. */
  marker?: string;
  /** Własne pismo znaku. Wcięcie ma wtedy szerokość znaku, więc może nim być kilka słów. */
  markerStyle?: TextStyle;
  spaceAfterM?: number;
}

export interface TextPanelOptions {
  widthM: number;
  /** Stała wysokość. Bez niej panel dopasowuje się do treści. */
  heightM?: number;
  paddingM: number;
  /** Margines z lewej i z prawej, gdy ma być inny niż u góry i u dołu. */
  sidePaddingM?: number;
  background: string;
  align?: 'left' | 'center';
  /** Gęstość tekstury w pikselach na metr. */
  density?: number;
  cornerRadiusM?: number;
}

export const INK = '#f6f1e7';
export const INK_MUTED = '#c3ccd1';
export const INK_TASK = '#ffd48a';
export const PLATE = '#16232c';

const DEFAULT_DENSITY = 900;
const MAX_TEXTURE_SIZE = 2048;
const MARKER_INDENT_EM = 1.35;
const SPACE_EM = 0.28;

/** Wysokość pisma w metrach, która z danej odległości zajmuje podany kąt widzenia. */
export function sizeForAngle(degrees: number, distanceM: number): number {
  return 2 * distanceM * Math.tan((degrees * Math.PI) / 360);
}

export function displayStyle(sizeM: number, color = INK): TextStyle {
  return { font: FONT_DISPLAY, weight: 700, sizeM, color, lineHeight: 1.1 };
}

export function textStyle(sizeM: number, color = INK): TextStyle {
  return { font: FONT_TEXT, weight: 500, sizeM, color, lineHeight: 1.38 };
}

const ruler = document.createElement('canvas').getContext('2d')!;
const RULER_PX = 100;

/** Szerokość jednego wiersza tekstu w metrach. */
export function textWidthM(text: string, style: TextStyle): number {
  ruler.font = `${style.weight} ${RULER_PX}px "${style.font}"`;
  return (ruler.measureText(text).width / RULER_PX) * style.sizeM;
}

interface PlacedLine {
  text: string;
  x: number;
  baseline: number;
  style: TextStyle;
}

/** Tablica z tekstem: jedna płaszczyzna, jedna tekstura, jedno wywołanie rysowania. */
export class TextPanel {
  readonly mesh: Mesh<ShapeGeometry, MeshBasicMaterial>;
  readonly widthM: number;
  readonly heightM: number;

  private readonly options: TextPanelOptions;
  private readonly density: number;
  private readonly context: CanvasRenderingContext2D;
  private readonly texture: CanvasTexture;

  constructor(options: TextPanelOptions, blocks: TextBlock[]) {
    this.options = options;
    this.context = createCanvas(1, 1);
    this.widthM = options.widthM;
    this.density = Math.min(options.density ?? DEFAULT_DENSITY, MAX_TEXTURE_SIZE / options.widthM);
    this.heightM = options.heightM ?? this.layOut(blocks).heightPx / this.density;

    this.context.canvas.width = Math.round(this.widthM * this.density);
    this.context.canvas.height = Math.min(MAX_TEXTURE_SIZE, Math.round(this.heightM * this.density));
    this.texture = canvasTexture(this.context);

    const geometry = roundedPlate(this.widthM, this.heightM, options.cornerRadiusM ?? 0.02);
    this.mesh = new Mesh(geometry, new MeshBasicMaterial({ map: this.texture, toneMapped: false, fog: false }));
    this.draw(blocks);
  }

  /** Podmienia treść. Rozmiar panelu się nie zmienia. */
  setBlocks(blocks: TextBlock[]): void {
    this.draw(blocks);
  }

  private draw(blocks: TextBlock[]): void {
    const { context, options } = this;
    const { width, height } = context.canvas;
    context.fillStyle = options.background;
    context.fillRect(0, 0, width, height);
    context.textBaseline = 'alphabetic';
    const { lines, heightPx } = this.layOut(blocks);
    if (heightPx > height + 1) {
      console.error(`Tekst nie mieści się na tabliczce: „${blocks.map(({ text }) => text).join(' ')}”`);
    }
    const offset = Math.max(0, (height - heightPx) / 2);
    for (const line of lines) {
      this.useFont(line.style);
      context.fillStyle = line.style.color;
      context.fillText(line.text, line.x, line.baseline + offset);
    }
    this.texture.needsUpdate = true;
  }

  private layOut(blocks: TextBlock[]): { lines: PlacedLine[]; heightPx: number } {
    const { context, density } = this;
    const padding = this.options.paddingM * density;
    const left = (this.options.sidePaddingM ?? this.options.paddingM) * density;
    const innerWidth = this.widthM * density - 2 * left;
    const lines: PlacedLine[] = [];
    let y = padding;
    blocks.forEach((block, index) => {
      const { style, marker, markerStyle = style } = block;
      const size = style.sizeM * density;
      const indent = marker === undefined ? 0 : this.markerIndent(marker, size, block.markerStyle);
      this.useFont(style);
      const wrapped = wrapText(block.text, innerWidth - indent, (text) => context.measureText(text).width);
      wrapped.forEach((text, lineIndex) => {
        const lineHeight = size * style.lineHeight;
        const baseline = y + lineHeight / 2 + size * 0.36;
        const free = innerWidth - indent - context.measureText(text).width;
        const x = left + indent + (this.options.align === 'center' ? free / 2 : 0);
        if (lineIndex === 0 && marker !== undefined) {
          lines.push({ text: marker, x: left, baseline, style: markerStyle });
        }
        lines.push({ text, x, baseline, style });
        y += lineHeight;
      });
      if (index < blocks.length - 1) {
        y += (block.spaceAfterM ?? 0) * density;
      }
    });
    return { lines, heightPx: y + padding };
  }

  private markerIndent(marker: string, size: number, markerStyle: TextStyle | undefined): number {
    return markerStyle ? textWidthM(marker, markerStyle) * this.density + size * SPACE_EM : size * MARKER_INDENT_EM;
  }

  private useFont(style: TextStyle): void {
    this.context.font = `${style.weight} ${style.sizeM * this.density}px "${style.font}"`;
  }
}

/** Prostokąt z zaokrąglonymi rogami, środek w początku układu, tekstura rozciągnięta na całość. */
export function roundedPlate(width: number, height: number, radius: number): ShapeGeometry {
  const x = width / 2;
  const y = height / 2;
  const r = Math.min(radius, x, y);
  const shape = new Shape()
    .moveTo(-x + r, -y)
    .lineTo(x - r, -y)
    .absarc(x - r, -y + r, r, -Math.PI / 2, 0)
    .lineTo(x, y - r)
    .absarc(x - r, y - r, r, 0, Math.PI / 2)
    .lineTo(-x + r, y)
    .absarc(-x + r, y - r, r, Math.PI / 2, Math.PI)
    .lineTo(-x, -y + r)
    .absarc(-x + r, -y + r, r, Math.PI, 1.5 * Math.PI) as Shape;
  const geometry = new ShapeGeometry(shape, 5);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / width + 0.5, position.getY(i) / height + 0.5);
  }
  return geometry;
}
