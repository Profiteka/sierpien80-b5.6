import texts from '../../content/interfejs.json' with { type: 'json' };

/** Napisy ekranu startowego, podpowiedzi i przycisków. */
export const interfaceTexts = texts;

/** Wstawia wartości w miejsca oznaczone klamrami, na przykład `{numer}`. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));
}
