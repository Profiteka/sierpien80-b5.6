export interface LoggedError {
  text: string;
  count: number;
}

const MAX_ENTRIES = 20;

/** Zbiera błędy JavaScript: wyjątki, odrzucone obietnice i wpisy `console.error`. */
export class ErrorLog {
  private readonly entries: LoggedError[] = [];

  constructor() {
    window.addEventListener('error', (event) => this.add(describe(event.error ?? event.message)));
    window.addEventListener('unhandledrejection', (event) => this.add(describe(event.reason)));
    const writeToConsole = console.error.bind(console);
    console.error = (...details: unknown[]) => {
      writeToConsole(...details);
      this.add(details.map(describe).join(' '));
    };
  }

  /** Błędy od najnowszego. Powtórzenia tego samego błędu są policzone, a nie wypisane. */
  get latest(): readonly LoggedError[] {
    return this.entries;
  }

  private add(text: string): void {
    const known = this.entries.findIndex((entry) => entry.text === text);
    const [entry] = known >= 0 ? this.entries.splice(known, 1) : [{ text, count: 0 }];
    entry.count++;
    this.entries.unshift(entry);
    this.entries.length = Math.min(this.entries.length, MAX_ENTRIES);
  }
}

function describe(detail: unknown): string {
  return detail instanceof Error ? `${detail.name}: ${detail.message}` : String(detail);
}
