import { type Browser, chromium } from 'playwright-core';

/** Przeglądarka bez okna i bez karty graficznej: Chrome z tego komputera albo plik podany w `CHROMIUM_PATH`. */
export function launchBrowser(): Promise<Browser> {
  const { CHROMIUM_PATH } = process.env;
  return chromium.launch({
    executablePath: CHROMIUM_PATH,
    channel: CHROMIUM_PATH ? undefined : 'chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
}
