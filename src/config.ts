/** Tytuł aplikacji i oznaczenie wersji. Oznaczenie pokazuje tylko ekran startowy. */
export const APP_TITLE = 'Sierpień 80 – demo';
export const VERSION_LABEL = 'Wersja B';

/**
 * Częstotliwości odświeżania w kolejności prób. Aplikacja wybiera pierwszą,
 * którą obsługują gogle. Uzasadnienie: docs/DECYZJE.md, D-05.
 */
export const FRAME_RATES_HZ: readonly number[] = [90, 80, 72];

/** Osłabienie ostrości na brzegach obrazu: 0 to brak, 1 to największe. */
export const FOVEATION = 0.5;

/** Zasięg rysowania w metrach. Daleka granica obejmuje bramę i wodę widziane z kabiny żurawia. */
export const VIEW_RANGE_M = { near: 0.1, far: 1000 } as const;

/** Czas wygaszenia i rozjaśnienia obrazu przy zmianie sceny. */
export const FADE_OUT_S = 0.5;
export const FADE_IN_S = 0.8;

/**
 * Wielkość pisma w VR jako kąt widzenia w stopniach (wysokość firetu).
 * Dolna granica wygodnego czytania to 1 stopień.
 */
export const TEXT_DEG = {
  title: 2.1,
  heading: 1.5,
  body: 1.25,
  subtitle: 1.5,
} as const;
