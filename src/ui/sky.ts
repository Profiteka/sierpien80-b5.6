import { BackSide, BufferAttribute, Color, Mesh, MeshBasicMaterial, SphereGeometry } from '@iwsdk/core';

/** Kolor nieba na danej wysokości: 0 to horyzont, 1 to zenit. */
export interface SkyStop {
  height: number;
  color: string;
}

/** Tuż przed daleką granicą rysowania, żeby niebo nie zasłaniało odległych budynków. */
const RADIUS_M = 900;

/** Kopuła nieba z łagodnym przejściem kolorów. Rysowana na końcu, tylko tam, gdzie widać niebo. */
export function createSky(stops: SkyStop[]): Mesh {
  const geometry = new SphereGeometry(RADIUS_M, 32, 48);
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    skyColor(stops, Math.max(0, position.getY(i) / RADIUS_M)).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  const material = new MeshBasicMaterial({
    vertexColors: true,
    side: BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    dithering: true,
  });
  const sky = new Mesh(geometry, material);
  sky.renderOrder = 1;
  sky.frustumCulled = false;
  return sky;
}

function skyColor(stops: SkyStop[], height: number): Color {
  const upper = stops.findIndex((stop) => stop.height >= height);
  if (upper <= 0) {
    return new Color(stops[upper === 0 ? 0 : stops.length - 1].color);
  }
  const from = stops[upper - 1];
  const to = stops[upper];
  return new Color(from.color).lerp(new Color(to.color), (height - from.height) / (to.height - from.height));
}
