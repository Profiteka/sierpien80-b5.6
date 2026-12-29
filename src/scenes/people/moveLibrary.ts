import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RepeatWrapping, RGBAFormat } from 'three';
import { AT_THE_GATE } from './gateMoves.ts';
import { EVERYDAY, type Move } from './moves.ts';
import { CARRYING, PUT_DOWN, SHIPYARD_WORK, SIGNALS } from './shipyardMoves.ts';
import { BONES, FLOATS_PER_POSE, writePose } from './skeleton.ts';
import { WALKS } from './walks.ts';

export const MOVES = { ...EVERYDAY, ...WALKS, ...SHIPYARD_WORK, ...CARRYING, ...PUT_DOWN, ...SIGNALS, ...AT_THE_GATE } as const;
export type MoveName = keyof typeof MOVES;
/** Ruchy, w których postać pokazuje rzecz trzymaną w dłoniach. */
export const SHOWING_PROP: ReadonlySet<MoveName> = new Set((Object.keys(MOVES) as MoveName[]).filter((name) => MOVES[name].pose(0).propScale > 0));

/** Na tyle póz dzielimy pętlę. Pozy pośrednie wylicza karta graficzna. */
export const FRAMES = 64;
/** Wierszy tekstury na jeden ruch: po trzy na kość. */
const ROWS_PER_MOVE = BONES.length * 3;

/**
 * Ruchy zapisane w teksturze: pozioma oś to czas pętli, a wiersze to kości. Dzięki temu setki postaci
 * poruszają się bez pracy procesora.
 */
export class MoveLibrary {
  readonly texture: DataTexture;

  private readonly rows: ReadonlyMap<MoveName, number>;

  constructor(names: Iterable<MoveName>) {
    const used = [...new Set(names)];
    this.rows = new Map(used.map((name, row) => [name, row]));
    this.texture = bake(used.map((name) => MOVES[name]));
  }

  /** Zapis ruchu i jego chwili w jednej liczbie, tak jak czyta go program cieniujący. */
  at(name: MoveName, phase: number): number {
    const row = this.rows.get(name);
    if (row === undefined) {
      throw new Error(`Ruchu „${name}” nie ma w bibliotece tej sceny`);
    }
    return row + Math.min(0.9999, phase);
  }
}

function bake(moves: readonly Move[]): DataTexture {
  const texels = new Uint16Array(FRAMES * ROWS_PER_MOVE * moves.length * 4);
  const pose = new Float32Array(FLOATS_PER_POSE);
  moves.forEach((move, index) => {
    for (let frame = 0; frame < FRAMES; frame++) {
      writePose(move.pose(frame / FRAMES), pose);
      for (let i = 0; i < pose.length; i++) {
        const row = index * ROWS_PER_MOVE + (i >> 2);
        texels[(row * FRAMES + frame) * 4 + (i & 3)] = DataUtils.toHalfFloat(pose[i]);
      }
    }
  });
  const texture = new DataTexture(texels, FRAMES, ROWS_PER_MOVE * moves.length, RGBAFormat, HalfFloatType);
  // W poziomie pętla się zamyka i łączy sąsiednie pozy. Wiersze czytamy dokładnie ze środka.
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
