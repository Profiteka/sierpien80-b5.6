/** Tytuł aplikacji i oznaczenie wersji. Oznaczenie pokazuje tylko ekran startowy. */
export const APP_TITLE = 'Sierpień 80 – demo';
export const VERSION_LABEL = 'Wersja B';

/** Wersja próbna pokazuje pod planszą końcową wynik pomiarów płynności. W wersji do oceny: `false`. */
export const IS_TEST_VERSION = true;

/**
 * Częstotliwości odświeżania w kolejności prób. Aplikacja wybiera pierwszą,
 * którą obsługują gogle. Uzasadnienie: docs/DECYZJE.md, D-05.
 */
export const FRAME_RATES_HZ: readonly number[] = [90, 80, 72];

/** Osłabienie ostrości na brzegach obrazu: 0 to brak, 1 to największe. */
export const FOVEATION = 0.5;

/** Zasięg rysowania w metrach. Daleka granica obejmuje bramę i wodę widziane z kabiny żurawia. */
export const VIEW_RANGE_M = { near: 0.1, far: 1000 } as const;

/** Kolor wszystkiego, co w scenie pokazuje graczowi, gdzie patrzeć i co zrobić. */
export const HINT_COLOR = '#ffc83d';

/** Czas wygaszenia i rozjaśnienia obrazu przy zmianie sceny. */
export const FADE_OUT_S = 0.5;
export const FADE_IN_S = 0.8;
/** Krótsze wygaszenie przy zmianie etapu tej samej sceny. */
export const BLINK_OUT_S = 0.25;
export const BLINK_IN_S = 0.35;

/**
 * Wielkość pisma w VR jako kąt widzenia w stopniach (wysokość firetu).
 * W teście K0 w goglach bez wysiłku dało się czytać od 1,25 stopnia w górę i to jest dolna granica.
 */
export const TEXT_DEG = {
  title: 2.1,
  heading: 1.5,
  subtitle: 1.5,
  sign: 1.35,
  button: 1.3,
  body: 1.25,
} as const;
