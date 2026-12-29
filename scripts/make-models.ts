/**
 * Zapisuje modele obu scen i ludzi w plikach GLB, gotowych do importu w innym silniku. Aplikacja ich nie pobiera,
 * bo te same bryły składa z kodu. Po zmianie brył trzeba uruchomić ten skrypt, a pilnuje tego test `models.test.ts`.
 *
 * Uruchomienie: npm run make:models
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launchBrowser } from './browser.ts';
import { MODELS } from './models/catalog.ts';

const OUTPUT_DIR = new URL('../public/assets/models/', import.meta.url);

const server = await createServer({
  configFile: false,
  root: fileURLToPath(new URL('..', import.meta.url)),
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
  resolve: { dedupe: ['three'] },
});
await server.listen();
const browser = await launchBrowser();
const page = await browser.newPage();
page.on('pageerror', (error) => console.error(error.message));
page.on('console', (message) => {
  if (message.type() === 'warning' || message.type() === 'error') {
    console.warn(message.text());
  }
});
await page.goto(`${server.resolvedUrls!.local[0]}scripts/models/page.html`);
await page.waitForFunction(() => 'makeModel' in window);

let total = 0;
for (const file of Object.keys(MODELS)) {
  const glb = Buffer.from(await page.evaluate((name) => window.makeModel(name), file), 'base64');
  const target = fileURLToPath(new URL(file, OUTPUT_DIR));
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, glb);
  total += glb.length;
  console.log(`${file}: ${(glb.length / 1024).toFixed(0)} kB`);
}
console.log(`Razem: ${(total / 1024 ** 2).toFixed(1)} MB`);
await browser.close();
await server.close();
