const DECODE_SAMPLE_RATE = 48_000;

/** Pobrane i rozkodowane nagrania. Każdy plik wczytuje się raz, także gdy proszą o niego dwa miejsca. */
export class Recordings {
  private readonly ready = new Map<string, AudioBuffer>();
  private readonly loading = new Map<string, Promise<void>>();

  /** Nagranie albo `undefined`, gdy jeszcze się wczytuje lub pliku brakuje. */
  get(file: string): AudioBuffer | undefined {
    return this.ready.get(file);
  }

  /** Kończy się też wtedy, gdy pliku nie udało się wczytać. Aplikacja działa dalej bez niego. */
  load(file: string): Promise<void> {
    let load = this.loading.get(file);
    if (!load) {
      load = this.fetchAndDecode(file);
      this.loading.set(file, load);
    }
    return load;
  }

  private async fetchAndDecode(file: string): Promise<void> {
    try {
      const response = await fetch(file);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      // Kontekst offline dekoduje dźwięk, zanim gracz kliknie i pozwoli grać.
      const decoder = new OfflineAudioContext(1, 1, DECODE_SAMPLE_RATE);
      this.ready.set(file, await decoder.decodeAudioData(await response.arrayBuffer()));
    } catch (error) {
      console.warn(`Nie wczytano nagrania ${file}.`, error);
    }
  }
}
