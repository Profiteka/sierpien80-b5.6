import scena1 from '../../content/scena1.json' with { type: 'json' };
import scena2 from '../../content/scena2.json' with { type: 'json' };

/** Kwestia mówiona: lektor, postać albo megafon. */
export interface VoiceLine {
  id: string;
  rola: string;
  tekst: string;
  /** Identyfikatory z karty faktów albo słowo „fikcja”. */
  podstawa: string[];
  plik: string;
  czas_s: number;
}

export interface Stage {
  id: string;
  nazwa: string;
  kwestie: string[];
}

export interface EndBoardSection {
  naglowek: string;
  /** „lista” to punkty pod nagłówkiem, „w_wierszu” to tekst w jednym ciągu z nagłówkiem. */
  uklad: string;
  punkty: { tekst: string; podstawa: string[] }[];
}

/** Treść jednej sceny. Dane są w content/*.json, bo mają się przenieść do Unity i Unreal. */
export interface SceneContent {
  id: string;
  numer: number;
  tytul: string;
  tytul_podstawa: string[];
  czas_min: number;
  postawa: string;
  pora_dnia: string;
  etapy: Stage[];
  kwestie: VoiceLine[];
  plansza: { sekcje: EndBoardSection[]; przyciski: string[] };
}

export type SceneNumber = 1 | 2;

const SCENES: Record<SceneNumber, SceneContent> = { 1: scena1, 2: scena2 };

export const SCENE_NUMBERS: readonly SceneNumber[] = [1, 2];

export function getScene(number: SceneNumber): SceneContent {
  return SCENES[number];
}
