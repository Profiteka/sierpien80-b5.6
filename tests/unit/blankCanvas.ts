/**
 * Płótno, na którym nic nie widać. Node.js nie ma przeglądarki, a testy brył potrzebują tylko kształtów,
 * więc każde polecenie malowania po prostu nic nie robi.
 */
export function installBlankCanvas(): void {
  const createElement = () => {
    const canvas = { width: 0, height: 0, getContext: () => brush };
    const brush: object = new Proxy({}, { get: (_, name) => (name === 'canvas' ? canvas : () => brush), set: () => true });
    return canvas;
  };
  Object.assign(globalThis, { document: { createElement } });
}
