import type { ErrorLog } from './errorLog.ts';
import type { Monitor } from './monitor.ts';
import './pageOverlay.css';

const REFRESH_MS = 1000;
const COPY_LABEL = 'Kopiuj raport';

/** Nakładka diagnostyczna na ekranie startowym. Po wyjściu z VR pokazuje pomiary zagranych scen. Da się ją zwinąć. */
export class PageOverlay {
  private monitor: Monitor | null = null;
  private loadedAfterS: number | null = null;
  private readonly errors: ErrorLog;
  private readonly vrSupported: boolean;
  private readonly report = document.createElement('pre');

  /** @param isOpen czy okienko jest od razu rozwinięte */
  constructor(errors: ErrorLog, vrSupported: boolean, isOpen: boolean) {
    this.errors = errors;
    this.vrSupported = vrSupported;

    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = COPY_LABEL;
    copy.addEventListener('click', async () => {
      await navigator.clipboard.writeText(`${this.text()}\nPrzeglądarka: ${navigator.userAgent}`);
      copy.textContent = 'Skopiowano';
      setTimeout(() => (copy.textContent = COPY_LABEL), 2000);
    });
    const title = document.createElement('summary');
    title.textContent = 'Pomiary';
    const box = document.createElement('details');
    box.className = 'diagnostics';
    box.open = isOpen;
    box.append(title, this.report, copy);
    document.body.append(box);

    const refresh = () => (this.report.textContent = this.text());
    refresh();
    setInterval(refresh, REFRESH_MS);
  }

  /** Wywołaj, gdy aplikacja jest gotowa do wejścia do VR. */
  showLoaded(monitor: Monitor): void {
    this.monitor = monitor;
    this.loadedAfterS = performance.now() / 1000;
  }

  private text(): string {
    return [
      `Kompilacja: ${__BUILD_ID__}`,
      `Ładowanie: ${this.loadedAfterS?.toLocaleString('pl-PL', { maximumFractionDigits: 1 }) ?? '–'} s`,
      ...(this.monitor
        ? [...this.monitor.results(), ...this.monitor.lines(), ...this.monitor.details()]
        : [`VR w tej przeglądarce: ${this.vrSupported ? 'tak' : 'nie'}`]),
      ...this.errors.latest.map(({ text, count }) => `Błąd ×${count}: ${text}`),
    ].join('\n');
  }
}
