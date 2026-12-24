import type { ErrorLog } from './errorLog.ts';
import type { Monitor } from './monitor.ts';
import './pageOverlay.css';

const REFRESH_MS = 1000;
const COPY_LABEL = 'Kopiuj raport';

/** Nakładka diagnostyczna na ekranie startowym. Po wyjściu z VR pokazuje pomiary ostatniej sceny. */
export class PageOverlay {
  monitor: Monitor | null = null;

  private readonly errors: ErrorLog;
  private readonly vrSupported: boolean;
  private readonly report = document.createElement('pre');

  constructor(errors: ErrorLog, vrSupported: boolean) {
    this.errors = errors;
    this.vrSupported = vrSupported;

    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = COPY_LABEL;
    copy.addEventListener('click', async () => {
      await navigator.clipboard.writeText(this.text());
      copy.textContent = 'Skopiowano';
      setTimeout(() => (copy.textContent = COPY_LABEL), 2000);
    });
    const box = document.createElement('aside');
    box.className = 'diagnostics';
    box.append(this.report, copy);
    document.body.append(box);

    const refresh = () => (this.report.textContent = this.text());
    refresh();
    setInterval(refresh, REFRESH_MS);
  }

  private text(): string {
    return [
      `Kompilacja: ${__BUILD_ID__}`,
      `VR w tej przeglądarce: ${this.vrSupported ? 'tak' : 'nie'}`,
      ...(this.monitor?.lines() ?? []),
      ...this.errors.latest.map(({ text, count }) => `Błąd ×${count}: ${text}`),
    ].join('\n');
  }
}
