import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  FloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  type Material,
  Mesh,
  RGBAFormat,
  SRGBColorSpace,
} from 'three';
import type { Point3 } from '../solidBuilder.ts';
import { StillGroup } from '../stillGroup.ts';
import {
  actorMove,
  createContactShadeMaterial,
  createPersonMaterial,
  createSunShadowMaterial,
  type CrowdUniforms,
  DYES_PER_PERSON,
  type Pattern,
  PATTERNS,
  PEOPLE_PER_ROW,
  type PersonMaterialOptions,
  TEXELS_PER_PERSON,
} from './crowdMaterial.ts';
import { type DETAILS, type Dye, DYES } from './figureBuilder.ts';
import type { MoveLibrary } from './moveLibrary.ts';
import { buildPiece, type PieceName } from './pieces.ts';
import { BONES, FLOATS_PER_POSE } from './skeleton.ts';

/** Tkanina wzorzysta: tło, kolor wzoru i jego rodzaj. */
export type Fabric = readonly [color: string, second: string, pattern: Pattern];
/** Kolory części stroju. Gładką tkaninę opisuje sam kolor. */
export type Outfit = Partial<Record<Dye, string | Fabric>>;

/** Jedna postać: z jakich części się składa i jakie mają kolory. Narzędzie odkładane na ziemię też jest postacią. */
export interface Figure {
  pieces: readonly PieceName[];
  detail: keyof typeof DETAILS;
  outfit?: Outfit;
}

/** Cienie ludzi: pełne, w kierunku słońca, albo miękka plama pod stopami. */
export type CrowdShadow =
  | { kind: 'sun'; direction: Point3; color: string; casts(person: number): boolean }
  | { kind: 'contact'; color: string; strength: number };

export interface CrowdOptions extends PersonMaterialOptions {
  shadow?: CrowdShadow;
  /** Osoby, których pozy potrafi liczyć procesor, bo reagują na gracza i na siebie. */
  actors?: readonly number[];
}

/**
 * Tłum. Każda część stroju to jedno wywołanie rysowania dla wszystkich, którzy ją noszą. Scena podaje,
 * kto gdzie stoi i jaki ruch wykonuje, a pozy odczytuje karta graficzna: z biblioteki ruchów albo,
 * u aktorów, wprost z tego, co policzył procesor.
 */
export class Crowd {
  /** Same bryły nie ruszają się z miejsca. Ludzi ustawia i porusza karta graficzna. */
  readonly object = new StillGroup();

  private readonly state: Float32Array;
  private readonly people: DataTexture;
  private readonly dyes: DataTexture;
  private readonly actors: readonly number[];
  private readonly poses: Float32Array;
  private readonly poseTexture: DataTexture;
  private hasChanged = true;

  constructor(figures: readonly Figure[], moves: MoveLibrary, options: CrowdOptions) {
    const rows = Math.ceil(figures.length / PEOPLE_PER_ROW);
    this.state = new Float32Array(rows * PEOPLE_PER_ROW * TEXELS_PER_PERSON * 4);
    this.people = new DataTexture(this.state, PEOPLE_PER_ROW * TEXELS_PER_PERSON, rows, RGBAFormat, FloatType);
    this.dyes = dyeTexture(figures, rows);
    this.actors = options.actors ?? [];
    // Bez aktorów zostaje jeden pusty wiersz, bo program cieniujący zawsze dostaje tę teksturę.
    const poseRows = Math.max(1, this.actors.length);
    this.poses = new Float32Array(poseRows * FLOATS_PER_POSE);
    this.poseTexture = new DataTexture(this.poses, BONES.length * 3, poseRows, RGBAFormat, FloatType);
    this.poseTexture.needsUpdate = true;
    const shared: CrowdUniforms = {
      uPeople: { value: this.people },
      uMoves: { value: moves.texture },
      uActors: { value: this.poseTexture },
      uDyes: { value: this.dyes },
    };
    const material = createPersonMaterial(shared, options);
    for (const [key, wearers] of groupByPiece(figures)) {
      const [piece, detail] = key.split('/') as [PieceName, Figure['detail']];
      this.addMesh(buildPiece(piece, detail), wearers, material);
    }
    this.addShadow(figures, shared, options.shadow);
  }

  /** Ustawia osobę. Zwrot w radianach, zero to strona +Z. Wielkość zero ją chowa. */
  place(person: number, x: number, floorM: number, z: number, facing: number, scale = 1): void {
    const at = this.offset(person);
    this.state[at] = x;
    this.state[at + 1] = floorM;
    this.state[at + 2] = z;
    this.state[at + 3] = facing;
    this.state[at + 7] = scale;
    this.hasChanged = true;
  }

  /**
   * Wybiera ruch, zapisany tak, jak podaje go `MoveLibrary.at`. `share` od 0 do 1 to udział ruchu następnego,
   * dzięki czemu przejście między nimi jest płynne.
   */
  move(person: number, current: number, next = current, share = 0): void {
    const at = this.offset(person) + 4;
    this.state[at] = current;
    this.state[at + 1] = next;
    this.state[at + 2] = share;
    this.hasChanged = true;
  }

  /**
   * Pokazuje aktora w pozie zapisanej przez `writePose`. `next` i `share` prowadzą go z powrotem do ruchu
   * z biblioteki, który nic już nie kosztuje procesora.
   */
  act(person: number, pose: Float32Array, next?: number, share = 0): void {
    const row = this.actors.indexOf(person);
    if (row < 0) {
      throw new Error(`Osoba ${person} nie jest aktorem`);
    }
    this.poses.set(pose, row * FLOATS_PER_POSE);
    this.poseTexture.needsUpdate = true;
    this.move(person, actorMove(row), next, share);
  }

  /** Prowadzi osobę od obecnego ruchu do następnego, bez zmiany miejsca. */
  blendTo(person: number, next: number, share: number): void {
    const at = this.offset(person) + 5;
    this.state[at] = next;
    this.state[at + 1] = share;
    this.hasChanged = true;
  }

  /** Daje jednej postaci miejsce i ruch drugiej, na przykład narzędziu te, które ma jego właściciel. */
  copy(source: number, target: number): void {
    const from = this.offset(source);
    this.state.copyWithin(this.offset(target), from, from + 8);
    this.hasChanged = true;
  }

  /** Rozjaśnia osobę, na przykład wskazaną przez gracza: 0 to zwykły wygląd. */
  highlight(person: number, strength: number): void {
    this.state[this.offset(person) + 8] = strength;
    this.hasChanged = true;
  }

  /** Wysyła zmiany do karty graficznej. Wywołuj raz na klatkę. */
  commit(): void {
    if (this.hasChanged) {
      this.people.needsUpdate = true;
      this.hasChanged = false;
    }
  }

  /** Tekstury nie należą do żadnego materiału, więc scena musi je zwolnić sama. */
  dispose(): void {
    [this.people, this.dyes, this.poseTexture].forEach((texture) => texture.dispose());
  }

  private offset(person: number): number {
    return person * TEXELS_PER_PERSON * 4;
  }

  private addShadow(figures: readonly Figure[], shared: CrowdUniforms, shadow: CrowdShadow | undefined): void {
    // Odłożone narzędzia nie mają ubrania i nie rzucają cienia.
    const dressed = [...figures.keys()].filter((person) => figures[person].outfit);
    if (shadow?.kind === 'sun') {
      const casting = dressed.filter((person) => shadow.casts(person));
      this.addMesh(buildPiece('cien', 'distant'), casting, createSunShadowMaterial(shared, shadow.direction, shadow.color));
    } else if (shadow?.kind === 'contact') {
      this.addMesh(lyingSquare(), dressed, createContactShadeMaterial(shared, shadow.color, shadow.strength));
    }
  }

  private addMesh(shape: BufferGeometry, wearers: readonly number[], material: Material): void {
    const geometry = new InstancedBufferGeometry();
    geometry.instanceCount = wearers.length;
    geometry.setIndex(shape.index);
    Object.entries(shape.attributes).forEach(([name, attribute]) => geometry.setAttribute(name, attribute));
    geometry.setAttribute('person', new InstancedBufferAttribute(new Float32Array(wearers), 1));
    const mesh = new Mesh(geometry, material);
    // Biblioteka nie zna położenia ludzi, więc nie umie sprawdzić, czy są w polu widzenia.
    mesh.frustumCulled = false;
    this.object.add(mesh);
  }
}

/** Kto nosi daną część. Klucz to nazwa części i jej szczegółowość. */
function groupByPiece(figures: readonly Figure[]): Map<string, number[]> {
  const groups = new Map<string, number[]>();
  figures.forEach(({ pieces, detail }, person) => {
    for (const piece of pieces) {
      const key = `${piece}/${detail}`;
      groups.set(key, [...(groups.get(key) ?? []), person]);
    }
  });
  return groups;
}

function dyeTexture(figures: readonly Figure[], rows: number): DataTexture {
  const bytes = new Uint8Array(rows * PEOPLE_PER_ROW * DYES_PER_PERSON * 4).fill(255);
  figures.forEach(({ outfit = {} }, person) => {
    for (const [dye, fabric] of Object.entries(outfit) as [Dye, string | Fabric][]) {
      const [color, second, pattern] = typeof fabric === 'string' ? ([fabric, fabric, 'gladki'] as const) : fabric;
      const at = (person * DYES_PER_PERSON + DYES.indexOf(dye)) * 4;
      bytes.set([...bytesOf(color), PATTERNS.indexOf(pattern)], at);
      bytes.set([...bytesOf(second), 255], at + DYES.length * 4);
    }
    // Barwa „own” jest biała, więc zostawia kolor bryły, i nie ma wzoru.
    bytes[(person * DYES_PER_PERSON + DYES.indexOf('own')) * 4 + 3] = 0;
  });
  const texture = new DataTexture(bytes, PEOPLE_PER_ROW * DYES_PER_PERSON, rows);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function bytesOf(color: string): number[] {
  return [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
}

function lyingSquare(): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}
