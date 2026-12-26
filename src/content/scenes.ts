import scena1 from '../../content/scena1.json' with { type: 'json' };
import scena2 from '../../content/scena2.json' with { type: 'json' };
import type { Fragment, Repeat } from '../audio/splicing.ts';

/** Kwestia mówiona: lektor, postać albo megafon. */
export interface VoiceLine {
  id: string;
  rola: string;
  tekst: string;
  /** Identyfikatory z karty faktów albo słowo „fikcja”. */
  podstawa: string[];
  plik: string;
  czas_s: number;
  /** Początki drugiego i dalszych napisów, odczytane z przerw w nagraniu. */
  napisy_od_s?: number[];
}

/** Krok przebiegu etapu: kwestia do powiedzenia albo zdarzenie, które odgrywa scena. Bez nich to sama przerwa. */
export interface ScriptStep {
  kwestia?: string;
  zdarzenie?: string;
  /** Przerwa przed krokiem, liczona od końca poprzedniej kwestii. */
  po_s?: number;
  /** Zdarzenie w scenie, bez którego krok nie ruszy. */
  czekaj_na?: string;
  /** Kwestia pada poza kolejnością, jako odpowiedź osoby, którą gracz zapytał. */
  gdy_zapyta?: string;
}

export interface Stage {
  id: string;
  nazwa: string;
  /** Miejsce gracza z pola „przestrzen”, gdy scena ma ich więcej. */
  miejsce?: string;
  przebieg: ScriptStep[];
  /** Zdarzenie, po którym zaczyna się następny etap. */
  dalej_gdy?: string;
  /** Po tym czasie scena idzie dalej sama. */
  limit_s?: number;
  /** Kwestia, którą lektor powtarza, gdy gracz nie robi postępu. */
  polecenie?: string;
}

export interface EndBoardSection {
  naglowek: string;
  /** „lista” to punkty pod nagłówkiem, „w_wierszu” to tekst w jednym ciągu z nagłówkiem. */
  uklad: string;
  punkty: { tekst: string; podstawa: string[] }[];
}

/** Nagranie tła. „wzmocnienie” mnoży jego głośność, a „od_s” i „do_s” wybierają fragment. */
export interface BackgroundRecording extends Fragment {
  plik: string;
  wzmocnienie: number;
  powtorz?: Repeat;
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
  /** Czas bez postępu do podpowiedzi wizualnej i do powtórki polecenia. */
  podpowiedz_po_s: number;
  powtorka_po_s: number;
  etapy: Stage[];
  kwestie: VoiceLine[];
  dzwieki?: { nagrania: Record<string, BackgroundRecording> };
  plansza: { sekcje: EndBoardSection[]; przyciski: string[] };
}

export type SceneNumber = 1 | 2;

const SCENES: Record<SceneNumber, SceneContent> = { 1: scena1, 2: scena2 };

export const SCENE_NUMBERS: readonly SceneNumber[] = [1, 2];

export function getScene(number: SceneNumber): SceneContent {
  return SCENES[number];
}
